/* ==========================================================================
   Rhoma Estudio Creativo — app.js (Vanilla ES6+)
   - Fallback limpio del imagotipo si aún no existe assets/img/imagotipo.png
   - Menú móvil accesible y estado de scroll del header
   - Resaltado de sección activa en navegación
   - Preselección de rubro desde planes / Cupo Fundadores
   - Validación del formulario, carga dinámica de Cloudflare Turnstile y envío
     real a /api/contacto (con enlace alternativo a WhatsApp en caso de fallo)
   ========================================================================== */

(() => {
  'use strict';

  // Configuración centralizada
  const CONFIG = {
    whatsappNumber: '5493757465632',
    turnstilePlaceholderKey: 'REEMPLAZAR_CON_TURNSTILE_SITE_KEY',
    formEndpoint: '/api/contacto'
  };

  /* 1. Fallback del imagotipo sin inline JS (compatible con CSP estricta) */
  const brandLogo = document.getElementById('brand-logo');
  const brandFallback = document.getElementById('brand-fallback');

  function showBrandFallback() {
    if (brandLogo) brandLogo.hidden = true;
    if (brandFallback) brandFallback.hidden = false;
  }

  if (brandLogo && brandFallback) {
    brandLogo.addEventListener('error', showBrandFallback);
    if (brandLogo.complete && brandLogo.naturalWidth === 0) {
      showBrandFallback();
    }
  }

  /* 2. Año actual en el footer */
  const yearEl = document.getElementById('current-year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  /* 3. Estado del header al hacer scroll */
  const header = document.getElementById('site-header');
  function updateHeaderState() {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 12);
  }
  window.addEventListener('scroll', updateHeaderState, { passive: true });
  updateHeaderState();

  /* 4. Menú móvil accesible */
  const menuToggle = document.getElementById('menu-toggle');
  const mobileMenu = document.getElementById('mobile-menu');

  function setMenuOpen(isOpen) {
    if (!menuToggle || !mobileMenu) return;
    menuToggle.setAttribute('aria-expanded', String(isOpen));
    menuToggle.setAttribute('aria-label', isOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación');
    mobileMenu.hidden = !isOpen;
  }

  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener('click', () => {
      const expanded = menuToggle.getAttribute('aria-expanded') === 'true';
      setMenuOpen(!expanded);
    });

    mobileMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setMenuOpen(false));
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    });
  }

  /* 5. Indicador de sección activa en la barra de navegación */
  const navLinks = Array.from(document.querySelectorAll('.nav__link'));
  const observedSections = navLinks
    .map((link) => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);

  if ('IntersectionObserver' in window && observedSections.length > 0) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = `#${entry.target.id}`;
          navLinks.forEach((link) => {
            link.classList.toggle('is-active', link.getAttribute('href') === id);
          });
        });
      },
      { rootMargin: '-35% 0px -55% 0px', threshold: 0 }
    );

    observedSections.forEach((section) => navObserver.observe(section));
  }

  /* 6. Aparición sutil de bloques (.reveal) */
  const revealItems = document.querySelectorAll('.reveal');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    revealItems.forEach((item) => item.classList.add('is-visible'));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    revealItems.forEach((item) => revealObserver.observe(item));
  }

  /* 7. Preselección automática del rubro al hacer clic en planes / Cupo Fundadores */
  const rubroSelect = document.getElementById('rubro');
  const consultaInput = document.getElementById('consulta');
  const nombreInput = document.getElementById('nombre');
  const telefonoInput = document.getElementById('telefono');
  const emailInput = document.getElementById('email');

  document.querySelectorAll('[data-select-rubro]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const targetRubro = trigger.getAttribute('data-select-rubro');
      const prefillText = trigger.getAttribute('data-prefill-consulta');

      if (rubroSelect && targetRubro) {
        rubroSelect.value = targetRubro;
      }

      if (consultaInput && prefillText && !consultaInput.value.trim()) {
        consultaInput.value = prefillText;
      }

      window.setTimeout(() => {
        if (nombreInput) {
          nombreInput.focus({ preventScroll: true });
        }
      }, 450);
    });
  });

  /* 8. Cloudflare Turnstile + envío real al Worker /api/contacto */
  const form = document.getElementById('contact-form');
  const submitBtn = document.getElementById('form-submit');
  const statusEl = document.getElementById('form-status');
  const turnstileEl = document.getElementById('cf-turnstile');
  const turnstilePlaceholder = document.getElementById('turnstile-placeholder');
  const honeypotInput = document.getElementById('website');

  function getConfiguredSiteKey() {
    if (!turnstileEl) return '';
    const siteKey = (turnstileEl.getAttribute('data-sitekey') || '').trim();
    if (!siteKey || siteKey === CONFIG.turnstilePlaceholderKey) return '';
    return siteKey;
  }

  // Carga automática del script de Turnstile solo cuando existe una Site Key real
  const activeSiteKey = getConfiguredSiteKey();
  if (activeSiteKey) {
    if (turnstilePlaceholder) {
      turnstilePlaceholder.hidden = true;
    }
    const existingScript = document.querySelector('script[src^="https://challenges.cloudflare.com/turnstile/"]');
    if (!existingScript) {
      const script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
  }

  function showFormStatus(type, message, fallbackWaText) {
    if (!statusEl) return;
    statusEl.className = `form__status form__status--${type}`;
    statusEl.textContent = message;

    if (fallbackWaText) {
      const link = document.createElement('a');
      link.href = `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(fallbackWaText)}`;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.className = 'text-link';
      link.textContent = ' Enviar por WhatsApp';
      statusEl.appendChild(link);
    }

    statusEl.hidden = false;
  }

  function setSubmitting(isSubmitting) {
    if (!submitBtn) return;
    submitBtn.disabled = isSubmitting;
    submitBtn.textContent = isSubmitting ? 'Enviando consulta...' : 'Enviar consulta';
  }

  function isValidEmail(value) {
    return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
  }

  function countDigits(value) {
    return String(value || '').replace(/\D/g, '').length;
  }

  if (form) {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();

      const nombre = nombreInput ? nombreInput.value.trim() : '';
      const telefono = telefonoInput ? telefonoInput.value.trim() : '';
      const email = emailInput ? emailInput.value.trim() : '';
      const rubro = rubroSelect ? rubroSelect.value.trim() : '';
      const consulta = consultaInput ? consultaInput.value.trim() : '';
      const website = honeypotInput ? honeypotInput.value : '';

      if (nombre.length < 2) {
        showFormStatus('error', 'Por favor, completá tu Nombre.');
        if (nombreInput) nombreInput.focus();
        return;
      }

      const phoneDigits = countDigits(telefono);
      if (!telefono && !email) {
        showFormStatus(
          'error',
          'Completá al menos tu WhatsApp o Teléfono, o tu Correo electrónico, para poder responderte.'
        );
        if (telefonoInput) telefonoInput.focus();
        return;
      }

      if (telefono && (phoneDigits < 6 || phoneDigits > 16)) {
        showFormStatus('error', 'Ingresá un número de WhatsApp o Teléfono válido (mínimo 6 dígitos).');
        if (telefonoInput) telefonoInput.focus();
        return;
      }

      if (email && !isValidEmail(email)) {
        showFormStatus('error', 'Ingresá un correo electrónico con formato válido (ej: nombre@empresa.com).');
        if (emailInput) emailInput.focus();
        return;
      }

      if (!rubro || consulta.length < 10) {
        showFormStatus(
          'error',
          'Elegí un Rubro y escribí una Consulta (mínimo 10 caracteres).'
        );
        if (!rubro && rubroSelect) rubroSelect.focus();
        else if (consultaInput) consultaInput.focus();
        return;
      }

      const formData = new FormData(form);
      const turnstileToken = String(formData.get('cf-turnstile-response') || '').trim();

      if (activeSiteKey && !turnstileToken) {
        showFormStatus('error', 'Completá la verificación de seguridad de Cloudflare Turnstile para continuar.');
        return;
      }

      const fallbackWaLines = [`Hola Rhoma, soy ${nombre}.`];
      if (telefono) fallbackWaLines.push(`WhatsApp / Teléfono: ${telefono}`);
      if (email) fallbackWaLines.push(`Email: ${email}`);
      fallbackWaLines.push(`Rubro / Plan de interés: ${rubro}.`);
      fallbackWaLines.push(`Consulta: ${consulta}`);
      const fallbackWaText = fallbackWaLines.join('\n');

      setSubmitting(true);

      try {
        const response = await fetch(CONFIG.formEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            nombre,
            telefono,
            email,
            rubro,
            consulta,
            website,
            turnstileToken
          })
        });

        let payload = null;
        try {
          payload = await response.json();
        } catch {
          payload = null;
        }

        if (!response.ok || !payload || !payload.ok) {
          const errorMsg = (payload && payload.error)
            ? payload.error
            : 'No pudimos enviar tu consulta por correo en este momento.';
          showFormStatus('error', `${errorMsg}`, fallbackWaText);
          if (window.turnstile) {
            window.turnstile.reset();
          }
          return;
        }

        form.reset();
        if (window.turnstile) {
          window.turnstile.reset();
        }
        showFormStatus(
          'success',
          payload.message || `¡Gracias, ${nombre}! Recibimos tu consulta y te respondemos en menos de 24 h hábiles.`
        );
      } catch {
        showFormStatus(
          'error',
          'No pudimos conectar con el servidor de correo. Podés enviarla directo:',
          fallbackWaText
        );
      } finally {
        setSubmitting(false);
      }
    });
  }
})();
