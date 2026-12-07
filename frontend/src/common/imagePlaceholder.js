/**
 * SVG placeholder usado cuando una imagen de producto no carga.
 * Muestra un ícono de caja/producto sobre un fondo degradado.
 */
export const PRODUCT_PLACEHOLDER = `data:image/svg+xml;utf8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" fill="none">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#6366f1"/>
      <stop offset="100%" stop-color="#8b5cf6"/>
    </linearGradient>
  </defs>
  <rect width="300" height="300" fill="url(#bg)" rx="16"/>
  <!-- Caja de producto -->
  <rect x="90" y="105" width="120" height="105" rx="8" fill="rgba(255,255,255,0.15)" stroke="rgba(255,255,255,0.4)" stroke-width="2.5"/>
  <!-- Tapa de la caja -->
  <path d="M85 105 L150 80 L215 105" stroke="rgba(255,255,255,0.55)" stroke-width="2.5" fill="rgba(255,255,255,0.1)" stroke-linejoin="round"/>
  <!-- Línea central de la tapa -->
  <line x1="150" y1="80" x2="150" y2="105" stroke="rgba(255,255,255,0.4)" stroke-width="2"/>
  <!-- Línea central de la caja -->
  <line x1="150" y1="105" x2="150" y2="210" stroke="rgba(255,255,255,0.25)" stroke-width="1.5" stroke-dasharray="4 3"/>
  <!-- Etiqueta de precio -->
  <rect x="118" y="145" width="64" height="26" rx="6" fill="rgba(255,255,255,0.2)"/>
  <text x="150" y="163" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="white" text-anchor="middle">ShopHub</text>
  <!-- Texto inferior -->
  <text x="150" y="240" font-family="system-ui,sans-serif" font-size="12" fill="rgba(255,255,255,0.65)" text-anchor="middle">Sin imagen</text>
</svg>
`)}`;

/**
 * Handler para usar en onError de cualquier <img> de producto.
 * @param {React.SyntheticEvent} e
 */
export const handleImageError = (e) => {
  if (e.target.src !== PRODUCT_PLACEHOLDER) {
    e.target.src = PRODUCT_PLACEHOLDER;
  }
};
