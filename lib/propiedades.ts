import { plano } from "./formato";
import type { Propiedad } from "./tipos";

export const SIN_FILTRO = {
  q: "", op: "", zona: "", estado: "", capta: "",
  municipio: "", tipo: "", moneda: "MXN", min: "", max: "", recamaras: "", banos: "", autos: "", terreno: "", construccion: "", alberca: "", jardin: "", dias: "", dudosas: false,
};
export type FiltroCasas = typeof SIN_FILTRO;

/** «Colonia, Municipio». El sitio de la oficina agrega el estado al final: no es el municipio. */
export const municipio = (zona: string) => zona.replace(/,\s*(morelos|m[eé]xico)\s*$/i, "").split(",").at(-1)!.trim();
/** Cuántos de los filtros plegados están puestos; la moneda sola no filtra. */
export const extras = (f: FiltroCasas) => [f.municipio, f.tipo, f.min, f.max, f.recamaras, f.banos, f.autos, f.terreno, f.construccion, f.alberca, f.jardin, f.dias].filter(Boolean).length;

/** Lo que la ficha no dice no cuenta como cumplido ni como incumplido: va aparte, en «dudosas». Un precio en otra moneda no se compara: va en «otraMoneda». */
export function filtrarCasas(todas: Propiedad[], f: FiltroCasas, ahora = Date.now()) {
  const t = plano(f.q.trim()), xs: Propiedad[] = [], dudosas: Propiedad[] = []; let otraMoneda = 0;
  for (const p of todas) {
    if (f.estado && p.estado !== f.estado || f.op && p.operacion !== f.op || f.zona && p.zona !== f.zona || f.municipio && municipio(p.zona) !== f.municipio || f.tipo && p.tipo !== f.tipo) continue;
    if (f.capta && String(p.captadorId ?? "ninguno") !== f.capta || t && !plano([p.clave, p.titulo, p.zona, p.tipo].join(" ")).includes(t)) continue;
    if (f.dias && ahora - Date.parse(p.actualizadaEn) > Number(f.dias) * 86_400_000) continue;
    const pide: [string, number | null | undefined][] = [[f.recamaras, p.recamaras], [f.banos, p.banos], [f.autos, p.estacionamientos], [f.terreno, p.terreno], [f.construccion, p.construccion]], rasgos: [string, boolean | null | undefined][] = [[f.alberca, p.alberca], [f.jardin, p.jardin]];
    if (pide.some(([min, hay]) => min && hay != null && hay < Number(min)) || rasgos.some(([q, hay]) => q && hay != null && hay !== (q === "si"))) continue;
    if (f.min || f.max) {
      if (p.moneda !== f.moneda) { otraMoneda++; continue; }
      if (f.min && p.precio < Number(f.min) || f.max && p.precio > Number(f.max)) continue;
    }
    (pide.some(([min, hay]) => min && hay == null) || rasgos.some(([q, hay]) => q && hay == null) ? dudosas : xs).push(p);
  }
  return { xs: f.dudosas ? [...xs, ...dudosas] : xs, dudosas: dudosas.length, otraMoneda };
}
