import { enEtapa } from "./embudo";
import { plano } from "./formato";
import type { Fila } from "./tipos";

export type Filtro = { q: string; etapa: string; asesor: string; reparto: string; tipo: string };
export const SIN_FILTRO: Filtro = { q: "", etapa: "", asesor: "", reparto: "", tipo: "" };
export function filtrar(ls: Fila[], f: Filtro) {
  const q = plano(f.q), n = f.q.replace(/\D/g, ""), esNumero = n.length >= 3 && /^[\d\s()+-]+$/.test(f.q.trim());
  return ls.filter((l) =>
    enEtapa(l, f.etapa) && (!f.reparto || l.reparto === f.reparto) && (!f.tipo || l.tipo === f.tipo) &&
    (!f.asesor || (f.asesor === "ninguno" ? l.asesorId === null : String(l.asesorId) === f.asesor)) &&
    (!q || plano([l.cliente, l.propiedad ?? "", l.zona ?? ""].join(" ")).includes(q) || (esNumero && !!l.telefono?.includes(n))));
}
