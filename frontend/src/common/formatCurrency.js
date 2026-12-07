// Formato único de precios: pesos colombianos (COP), sin decimales.
// Ejemplo: 129900 -> "$ 129.900"
const copFormatter = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

export const formatCOP = (value) => copFormatter.format(Number(value) || 0);
