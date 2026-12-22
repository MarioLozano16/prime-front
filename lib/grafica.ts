type Punto = [number, number];
/** Curva suave que no se pasa de los puntos: si la serie cambia de sentido, ahí queda plana. */
export function curva(p: Punto[]) {
  if (!p.length) return "";
  let s = `M${p[0].join(" ")}`;
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i], l = p[Math.max(i - 2, 0)], r = p[Math.min(i + 1, p.length - 1)], v = (b[0] - a[0]) * 0.39;
    const y1 = (a[1] - l[1]) * (b[1] - a[1]) > 0 ? (b[1] - l[1]) * 0.17 : 0, y2 = (b[1] - a[1]) * (r[1] - b[1]) > 0 ? (r[1] - a[1]) * 0.17 : 0;
    s += ` C ${[a[0] + v, a[1] + y1, b[0] - v, b[1] - y2, ...b].map((x) => +x.toFixed(2)).join(" ")}`;
  }
  return s;
}
/** Marcas del eje en números redondos y enteros: aquí se cuentan personas. */
export function marcas(max: number) {
  const base = Math.max(4, max) / 4, d = 10 ** Math.floor(Math.log10(base));
  const paso = Math.max(1, [1, 2, 2.5, 5, 10].map((m) => m * d).find((x) => x >= base && Number.isInteger(x)) ?? Math.ceil(base));
  return [0, 1, 2, 3, 4].map((i) => i * paso);
}
/** Cambio contra el periodo anterior. Sin nada antes no hay porcentaje que decir. */
export const cambio = (total: number, anterior: number) => (anterior > 0 ? Math.round(((total - anterior) / anterior) * 1000) / 10 : null);
