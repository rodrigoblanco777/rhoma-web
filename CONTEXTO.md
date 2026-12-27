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
- **Seguridad y despliegue:** Cloudflare Pages con archivo `_headers` en la raíz del proyecto.
- **Anti-spam en formularios:** Cloudflare Turnstile (integrado en el formulario de contacto, listo para insertar la `sitekey` real).

## 3. Estructura de Archivos

```text
rhoma-web/
├── CONTEXTO.md          # Reglas obligatorias y guía de marca
├── _headers             # Cabeceras HTTP de seguridad y caché (Cloudflare Pages)
├── index.html           # Landing one-page institucional y comercial
├── css/
│   └── estilos.css      # Sistema de diseño minimalista plano B2B
├── js/
│   └── app.js           # Navegación móvil, preselección de rubro, formulario y Turnstile
└── assets/
    └── img/             # Imagotipo y capturas del caso CCI
        ├── imagotipo.png
        ├── cci-1.png            (captura 1: Inicio & PWA)
        ├── cci-2.png            (captura 2: Credencial QR)
        └── cci-3.png            (captura 3: Portal & Bolsa de Empleo)
```

## 4. Arquitectura de Secciones (One-Page)

1. **Header fijo:** Imagotipo (`assets/img/imagotipo.png`), menú ancla (`Soluciones`, `Caso CCI`, `Papelería & Merch`, `Nosotros`) y botón naranja `Pedir Diagnóstico`.
2. **Hero (Rhoma Digital):** Propuesta de transformación digital con sistemas web, herramientas digitales e IA práctica bajo abono mensual claro y soporte local. CTAs: `Agendar diagnóstico gratuito (15 min)` (WhatsApp) y `Ver caso real: CCI`.
3. **Propuesta de valor:** 3 tarjetas (llave en mano con carga y capacitación, sin inversiones gigantes / abono mensual, respaldo local de más de 15 años).
4. **Soluciones por Rubro:** 3 planes (*Comercios y Servicios — Presencia Activa*, *Hoteles y Gastronomía — Gestión y Reservas*, *Clubes e Instituciones — Sistema Integral*) + franja destacada `Cupo Fundadores Iguazú (primeros 5 negocios)`.
5. **Caso de Éxito CCI:** Cámara de Comercio de Iguazú (PWA instalable, credencial QR, portal de socios y bolsa de empleo) con espacio para 3 capturas de celular.
6. **Rhoma Estudio Creativo (Papelería & Merch):** Bloque con acento naranja para agendas, stickers, tarjetas y merchandising personalizado, con enlace directo a `https://basenegocio.com/catalogo/rhoma-estudiocreativo`.
7. **Trayectoria (Rhoma Textil) + Formulario de Contacto + Footer:** Breve reseña de los 15 años en Puerto Iguazú, formulario (`Nombre`, `Rubro`, `Consulta`) preparado para Cloudflare Turnstile y footer limpio.

## 5. Checklist Antes de Publicar en Producción

- [x] Colocar el archivo oficial `assets/img/imagotipo.png`.
- [x] Agregar las 3 capturas reales de la app de la CCI en `assets/img/` (`cci-1.png`, `cci-2.png`, `cci-3.png`).
- [x] Reemplazar el número placeholder de WhatsApp por el número real (`5493757465632`) en `index.html` y `js/app.js`.
- [ ] Reemplazar `REEMPLAZAR_CON_TURNSTILE_SITE_KEY` en `index.html` por la clave real de Cloudflare Turnstile y descomentar el `<script>` de Turnstile.
- [ ] Configurar el endpoint backend (Cloudflare Worker / Pages Function) para validar el token `cf-turnstile-response` y enviar el formulario.
