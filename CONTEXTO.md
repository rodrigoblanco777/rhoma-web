# CONTEXTO DEL PROYECTO — Rhoma Estudio Creativo

Sitio web institucional y comercial de **Rhoma Estudio Creativo** (`www.rhoma.com.ar`), ubicado en **Puerto Iguazú, Misiones, Argentina**.

## 1. Identidad Visual (Reglas Obligatorias)

- **Color Primario (Azul Marino):** `#1E3F5A`
  - Uso: encabezados, navegación, bloques institucionales, botones secundarios/primarios oscuros, footer.
- **Color Acento (Naranja Creativo):** `#E76829`
  - Uso: llamadas a la acción principales (CTAs), acentos gráficos, etiquetas destacadas y sección *Rhoma Estudio Creativo (Papelería & Merch)*.
- **Fondos:** `#FFFFFF` (blanco puro) y `#F8FAFC` (gris pizarra muy claro para alternancia de secciones).
- **Tipografías (Google Fonts):**
  - Títulos: `Montserrat` — **Bold 700**
  - Cuerpo y UI: `Inter` — **Regular 400 / Medium 500**
- **Estilo de diseño:**
  - Minimalista, plano, B2B.
  - **Prohibido:** degradados pesados, efectos 3D, sombreados exagerados o recarga visual.
  - Priorizar jerarquía tipográfica, bordes sutiles de `1px`, contraste accesible (WCAG AA) y amplio espacio en blanco.

## 2. Stack Tecnológico

- **HTML5** semántico, accesible y orientado a SEO local (Puerto Iguazú, Misiones).
- **CSS3** vanilla (mobile-first, variables CSS `:root`, Grid y Flexbox, sin frameworks externos).
- **JavaScript** vanilla ES6+ (liviano, sin dependencias).
- **Despliegue y backend:** Cloudflare Workers con Static Assets (`wrangler.jsonc`), archivo `_headers` de seguridad y Worker API en `worker/index.js` (`/api/contacto` y `/api/health`).
- **Anti-spam en formularios:** Cloudflare Turnstile (Site Key `0x4AAAAAAHEhAMNq-oiSGjyW`) + campo honeypot invisible.
- **Envío de correo del formulario:** **Resend** (vía secret `RESEND_API_KEY`), elegido para no modificar los registros MX de **Google Workspace** en `rhoma.com.ar`. Remitente: `contacto@rhoma.com.ar` · Destinatario: `rodrigo.blanco@rhoma.com.ar`.

## 3. Estructura de Archivos

```text
rhoma-web/
├── CONTEXTO.md          # Reglas obligatorias y guía de marca
├── _headers             # Cabeceras HTTP de seguridad y caché (Cloudflare)
├── .assetsignore        # Excluye archivos internos de la publicación estática
├── wrangler.jsonc       # Configuración de Cloudflare Workers + Static Assets + API
├── robots.txt           # Reglas para buscadores
├── sitemap.xml          # Mapa del sitio para SEO
├── index.html           # Landing one-page institucional y comercial
├── worker/
│   └── index.js         # API POST /api/contacto (Turnstile + envío de correo)
├── css/
│   └── estilos.css      # Sistema de diseño minimalista plano B2B
├── js/
│   └── app.js           # Navegación móvil, rubro, Turnstile dinámico y envío a API
└── assets/
    └── img/
        ├── imagotipo.png
        ├── favicon.png
        ├── favicon-32x32.png
        ├── apple-touch-icon.png
        ├── cci-1.png            (captura 1: Inicio & PWA)
        ├── cci-2.png            (captura 2: Credencial QR)
        └── cci-3.png            (captura 3: Portal & Bolsa de Empleo)
```

## 4. Checklist de Producción

- [x] Dominio `www.rhoma.com.ar` activo y conectado a Cloudflare.
- [x] Colocar el archivo oficial `assets/img/imagotipo.png`.
- [x] Generar favicons (`favicon.png`, `favicon-32x32.png`, `apple-touch-icon.png`).
- [x] Agregar las 3 capturas reales de la app de la CCI en `assets/img/` (`cci-1.png`, `cci-2.png`, `cci-3.png`).
- [x] Configurar el número real de WhatsApp (`5493757465632`) en `index.html` y `js/app.js`.
- [x] Crear `.assetsignore`, `robots.txt` y `sitemap.xml`.
- [x] Crear backend `worker/index.js` (`/api/contacto` y `/api/health`) con flujo exclusivo **Resend** y configurarlo en `wrangler.jsonc`.
- [x] Cargar Site Key real de **Cloudflare Turnstile** (`0x4AAAAAAHEhAMNq-oiSGjyW`) en `index.html`.
- [x] Definir el envío de correo con **Resend** (`contacto@rhoma.com.ar` → `rodrigo.blanco@rhoma.com.ar`) para preservar los registros MX de Google Workspace en `rhoma.com.ar`.
- [x] **Formulario comercial completo:** solicita `Nombre`, `WhatsApp o Teléfono` y/o `Correo electrónico` (al menos uno obligatorio), `Rubro` y `Consulta`. El Worker genera enlace directo `https://wa.me/...` si hay teléfono y envía `reply_to` a Resend si hay email válido.
- [x] **Capturas CCI anonimizadas:** se ocultó el CUIT visible en `cci-2.png` y los datos de prueba en `cci-3.png` manteniendo los nombres originales.
- [x] **Secrets activos en Cloudflare Workers (`rhoma-web`):** `TURNSTILE_SECRET_KEY` y `RESEND_API_KEY` cargados y probados en vivo (correo llegando correctamente).
