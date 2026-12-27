/* ==========================================================================
   Rhoma Estudio Creativo — app.js (Vanilla ES6+)
   - Fallback limpio del imagotipo si aún no existe assets/img/imagotipo.png
   - Menú móvil accesible y estado de scroll del header
   - Resaltado de sección activa en navegación
   - Preselección de rubro desde planes / Cupo Fundadores
   - Validación del formulario + integración lista para Cloudflare Turnstile
   ========================================================================== */

(() => {
  'use strict';

  // Configuración centralizada (reemplazar con el número real de WhatsApp)
  const CONFIG = {
    whatsappNumber: '5493757465632',
    turnstilePlaceholderKey: 'REEMPLAZAR_CON_TURNSTILE_SITE_KEY',
    // Si más adelante agregás un Cloudflare Worker / Pages Function, indicá la URL acá:
    formEndpoint: ''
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

  /* 8. Gestión de Cloudflare Turnstile y formulario de contacto */
  const form = document.getElementById('contact-form');
  const statusEl = document.getElementById('form-status');
  const turnstileEl = document.getElementById('cf-turnstile');
  const turnstilePlaceholder = document.getElementById('turnstile-placeholder');

  function isTurnstileConfigured() {
    if (!turnstileEl) return false;
    const siteKey = turnstileEl.getAttribute('data-sitekey') || '';
    return Boolean(siteKey && siteKey !== CONFIG.turnstilePlaceholderKey && window.turnstile);
  }

  // Ocultar el aviso de marcador cuando Turnstile real está cargado
  window.addEventListener('load', () => {
    if (isTurnstileConfigured() && turnstilePlaceholder) {
      turnstilePlaceholder.hidden = true;
    }
  });

  function showFormStatus(type, message) {
    if (!statusEl) return;
    statusEl.className = `form__status form__status--${type}`;
    statusEl.textContent = message;
    statusEl.hidden = false;
  }

  function buildWhatsAppUrl(text) {
    return `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(text)}`;
  }

  if (form) {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();

      const nombre = nombreInput ? nombreInput.value.trim() : '';
      const rubro = rubroSelect ? rubroSelect.value.trim() : '';
      const consulta = consultaInput ? consultaInput.value.trim() : '';

      if (!nombre || !rubro || !consulta) {
        showFormStatus('error', 'Por favor, completá Nombre, Rubro y Consulta antes de enviar.');
        if (!nombre && nombreInput) nombreInput.focus();
        else if (!rubro && rubroSelect) rubroSelect.focus();
        else if (!consulta && consultaInput) consultaInput.focus();
        return;
      }

      const formData = new FormData(form);
      const turnstileToken = formData.get('cf-turnstile-response');

      if (isTurnstileConfigured() && !turnstileToken) {
        showFormStatus('error', 'Completá la verificación de seguridad de Cloudflare Turnstile para continuar.');
        return;
      }

      // Si hay un endpoint backend configurado (Cloudflare Worker / Pages Function)
      if (CONFIG.formEndpoint) {
        try {
          const response = await fetch(CONFIG.formEndpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              nombre,
              rubro,
              consulta,
              turnstileToken: turnstileToken || ''
            })
          });

          if (!response.ok) {
            throw new Error('No se pudo procesar la solicitud');
          }

          form.reset();
          if (window.turnstile) {
            window.turnstile.reset();
          }
          showFormStatus('success', '¡Gracias! Recibimos tu consulta y te vamos a contactar en menos de 24 h hábiles.');
        } catch (err) {
          showFormStatus('error', 'Ocurrió un inconveniente al enviar el formulario. Podés escribirnos directo por WhatsApp.');
        }
        return;
      }

      // Modo listo para previsualización / sin backend aún: valida y abre WhatsApp con el mensaje armado
      const mensajeWhatsApp = [
        `Hola Rhoma, soy ${nombre}.`,
        `Rubro / Plan de interés: ${rubro}.`,
        `Consulta: ${consulta}`
      ].join('\n');

      showFormStatus(
        'success',
        'Consulta validada. Se preparó tu mensaje para enviar por WhatsApp (en producción podés conectar el endpoint de Cloudflare Worker para envío por email).'
      );

      const waUrl = buildWhatsAppUrl(mensajeWhatsApp);
      const waLink = document.createElement('a');
      waLink.href = waUrl;
      waLink.target = '_blank';
      waLink.rel = 'noopener noreferrer';
      waLink.textContent = ' Abrir WhatsApp con mi consulta';
      waLink.className = 'text-link';
      if (statusEl) {
        statusEl.appendChild(waLink);
      }

      form.reset();
    });
  }
})();
