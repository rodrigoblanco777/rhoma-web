const ALLOWED_ORIGINS = new Set([
  'https://www.rhoma.com.ar',
  'https://rhoma.com.ar'
]);

const DEFAULT_TO_EMAIL = 'rodrigo.blanco@rhoma.com.ar';
const DEFAULT_FROM_EMAIL = 'contacto@rhoma.com.ar';

function isAllowedOrigin(origin) {
  if (!origin) return true;
  if (ALLOWED_ORIGINS.has(origin)) return true;
  try {
    const parsed = new URL(origin);
    return parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  } catch {
    return false;
  }
}

function corsHeaders(request) {
  const origin = request.headers.get('Origin') || '';
  const headers = {
    'Vary': 'Origin',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  };
  if (origin && isAllowedOrigin(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
  }
  return headers;
}

function jsonResponse(payload, status, request) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...corsHeaders(request)
    }
  });
}

function cleanSingleLine(value, maxLen) {
  return String(value || '')
    .replace(/[\r\n\0]+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function cleanMultiline(value, maxLen) {
  return String(value || '')
    .replace(/\r\n/g, '\n')
    .replace(/[\r\0]/g, '\n')
    .trim()
    .slice(0, maxLen);
}

function isValidEmail(value) {
  return Boolean(value) && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
}

function normalizeWhatsAppDigits(rawPhone) {
  let digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';

  // Quitar prefijo internacional 00
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }

  // Argentina: si empieza con 0 (ej. 03757465632 o 0375715465632)
  if (digits.startsWith('0') && (digits.length === 11 || digits.length === 13)) {
    const sinCero = digits.slice(1);
    if (sinCero.length === 12) {
      // Quitar "15" después del código de área (2, 3 o 4 dígitos)
      if (/^1115\d{8}$/.test(sinCero)) {
        return `54911${sinCero.slice(4)}`;
      }
      if (/^[23]\d{2}15\d{7}$/.test(sinCero)) {
        return `549${sinCero.slice(0, 3)}${sinCero.slice(5)}`;
      }
      if (/^[23]\d{3}15\d{6}$/.test(sinCero)) {
        return `549${sinCero.slice(0, 4)}${sinCero.slice(6)}`;
      }
    }
    if (sinCero.length === 10) {
      return `549${sinCero}`;
    }
  }

  // Argentina: 10 dígitos sin código de país (ej. 3757465632 / 1155554444)
  if (digits.length === 10 && !digits.startsWith('54')) {
    return `549${digits}`;
  }

  // Argentina: 54 + 10 dígitos sin el 9 de móvil
  if (digits.length === 12 && digits.startsWith('54') && !digits.startsWith('549')) {
    return `549${digits.slice(2)}`;
  }

  return digits;
}

function buildWhatsAppReplyLink(rawPhone) {
  const digits = normalizeWhatsAppDigits(rawPhone);
  return digits.length >= 6 ? `https://wa.me/${digits}` : '';
}

function buildPlainTextEmail({ nombre, telefono, waLink, email, rubro, consulta, ip, timestamp }) {
  const lines = [
    'Nueva consulta desde www.rhoma.com.ar',
    '----------------------------------------',
    `Nombre: ${nombre}`,
    `WhatsApp / Teléfono: ${telefono || 'No informado'}`
  ];

  if (waLink) {
    lines.push(`Responder por WhatsApp: ${waLink}`);
  }

  lines.push(
    `Email: ${email || 'No informado'}`,
    `Rubro / Plan: ${rubro}`,
    `Fecha (UTC): ${timestamp}`,
    `IP origen: ${ip || 'desconocida'}`,
    '',
    'Consulta:',
    consulta,
    '',
    '----------------------------------------',
    'Enviado desde el formulario web protegido con Cloudflare Turnstile.'
  );

  return lines.join('\n');
}

async function verifyTurnstile({ token, secret, ip }) {
  const formData = new URLSearchParams();
  formData.set('secret', secret);
  formData.set('response', token);
  if (ip) {
    formData.set('remoteip', ip);
  }

  const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: formData.toString()
  });

  if (!response.ok) {
    return { success: false, error: 'turnstile_unreachable' };
  }

  const result = await response.json();
  return { success: Boolean(result && result.success), codes: result?.['error-codes'] || [] };
}

async function sendViaResend({ apiKey, from, to, replyTo, subject, text }) {
  const body = {
    from: `Rhoma Web <${from}>`,
    to: [to],
    subject,
    text
  };
  if (replyTo) {
    body.reply_to = replyTo;
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(`Resend HTTP ${response.status}: ${detail.slice(0, 200)}`);
  }
}

async function handleContactPost(request, env) {
  const origin = request.headers.get('Origin') || '';
  if (origin && !isAllowedOrigin(origin)) {
    return jsonResponse(
      { ok: false, error: 'Origen no autorizado.' },
      403,
      request
    );
  }

  const contentType = request.headers.get('Content-Type') || '';
  if (!contentType.includes('application/json')) {
    return jsonResponse(
      { ok: false, error: 'Formato de solicitud inválido.' },
      415,
      request
    );
  }

  let data;
  try {
    data = await request.json();
  } catch {
    return jsonResponse(
      { ok: false, error: 'No pudimos leer los datos enviados.' },
      400,
      request
    );
  }

  // Campo trampa anti-bot (honeypot): responder éxito silencioso sin enviar correo
  if (data && typeof data.website === 'string' && data.website.trim().length > 0) {
    return jsonResponse({ ok: true }, 200, request);
  }

  const nombre = cleanSingleLine(data?.nombre, 120);
  const telefono = cleanSingleLine(data?.telefono, 40);
  const email = cleanSingleLine(data?.email, 254).toLowerCase();
  const rubro = cleanSingleLine(data?.rubro, 120);
  const consulta = cleanMultiline(data?.consulta, 2500);
  const turnstileToken = cleanSingleLine(data?.turnstileToken, 2048);

  if (nombre.length < 2) {
    return jsonResponse(
      { ok: false, error: 'Ingresá tu nombre (al menos 2 caracteres).' },
      400,
      request
    );
  }

  const phoneDigits = telefono.replace(/\D/g, '');
  if (!telefono && !email) {
    return jsonResponse(
      { ok: false, error: 'Completá al menos tu WhatsApp o Teléfono, o tu Correo electrónico, para poder responderte.' },
      400,
      request
    );
  }

  if (telefono && (phoneDigits.length < 6 || phoneDigits.length > 16)) {
    return jsonResponse(
      { ok: false, error: 'Ingresá un número de WhatsApp o Teléfono válido (entre 6 y 16 dígitos).' },
      400,
      request
    );
  }

  if (email && !isValidEmail(email)) {
    return jsonResponse(
      { ok: false, error: 'Ingresá un correo electrónico con formato válido.' },
      400,
      request
    );
  }

  if (rubro.length < 2) {
    return jsonResponse(
      { ok: false, error: 'Seleccioná el rubro o plan de tu interés.' },
      400,
      request
    );
  }

  if (consulta.length < 10) {
    return jsonResponse(
      { ok: false, error: 'Contanos un poco más en tu consulta (mínimo 10 caracteres).' },
      400,
      request
    );
  }

  // Fail-closed: exigir secrets de Turnstile y Resend en producción
  const turnstileSecret = env.TURNSTILE_SECRET_KEY;
  if (!turnstileSecret) {
    return jsonResponse(
      {
        ok: false,
        code: 'turnstile_not_configured',
        error: 'La verificación de seguridad todavía está terminando de activarse. Mientras tanto podés escribirnos por WhatsApp.'
      },
      503,
      request
    );
  }

  const resendApiKey = env.RESEND_API_KEY;
  if (!resendApiKey) {
    return jsonResponse(
      {
        ok: false,
        code: 'email_not_configured',
        error: 'El servicio de correo (Resend) todavía no está vinculado. Mientras tanto podés escribirnos por WhatsApp.'
      },
      503,
      request
    );
  }

  if (!turnstileToken) {
    return jsonResponse(
      { ok: false, error: 'Completá la verificación de seguridad de Cloudflare Turnstile.' },
      403,
      request
    );
  }

  const ip = request.headers.get('CF-Connecting-IP') || '';
  let verification;
  try {
    verification = await verifyTurnstile({ token: turnstileToken, secret: turnstileSecret, ip });
  } catch {
    return jsonResponse(
      { ok: false, error: 'No pudimos validar la verificación de seguridad. Intentá nuevamente.' },
      502,
      request
    );
  }

  if (!verification.success) {
    return jsonResponse(
      { ok: false, error: 'La verificación anti-spam expiró o no fue válida. Volvé a intentarlo.' },
      403,
      request
    );
  }

  const toEmail = cleanSingleLine(env.CONTACT_TO_EMAIL || DEFAULT_TO_EMAIL, 254);
  const fromEmail = cleanSingleLine(env.CONTACT_FROM_EMAIL || DEFAULT_FROM_EMAIL, 254);
  const waLink = telefono ? buildWhatsAppReplyLink(telefono) : '';
  const validReplyTo = isValidEmail(email) ? email : '';
  const subject = `Nueva consulta web: ${nombre} — ${rubro}`;
  const text = buildPlainTextEmail({
    nombre,
    telefono,
    waLink,
    email,
    rubro,
    consulta,
    ip,
    timestamp: new Date().toISOString()
  });

  try {
    await sendViaResend({
      apiKey: resendApiKey,
      from: fromEmail,
      to: toEmail,
      replyTo: validReplyTo,
      subject,
      text
    });
  } catch (err) {
    console.error('Error enviando correo vía Resend:', err);
    return jsonResponse(
      {
        ok: false,
        error: 'No pudimos enviar el correo en este momento. Intentá nuevamente o escribinos por WhatsApp.'
      },
      502,
      request
    );
  }

  return jsonResponse(
    {
      ok: true,
      message: `¡Gracias, ${nombre}! Recibimos tu consulta y te respondemos en menos de 24 h hábiles.`
    },
    200,
    request
  );
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/health') {
      if (request.method === 'OPTIONS') {
        return new Response(null, { status: 204, headers: corsHeaders(request) });
      }
      return jsonResponse(
        {
          ok: true,
          turnstileConfigured: Boolean(env.TURNSTILE_SECRET_KEY),
          emailProvider: env.RESEND_API_KEY ? 'resend' : 'none'
        },
        200,
        request
      );
    }

    if (url.pathname === '/api/contacto') {
      if (request.method === 'OPTIONS') {
        return new Response(null, { status: 204, headers: corsHeaders(request) });
      }
      if (request.method !== 'POST') {
        return jsonResponse(
          { ok: false, error: 'Método no permitido.' },
          405,
          request
        );
      }
      return handleContactPost(request, env);
    }

    return env.ASSETS.fetch(request);
  }
};
