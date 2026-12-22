import { plano } from "./formato";
import type { Fila } from "./tipos";

export function filtrar(ls: Fila[], f: { q: string; etapa: string; asesor: string; reparto: string }) {
  const q = plano(f.q), n = f.q.replace(/\D/g, ""), esNumero = n.length >= 3 && /^[\d\s()+-]+$/.test(f.q.trim());
  return ls.filter((l) =>
    (!f.etapa || l.etapa === f.etapa) && (!f.reparto || l.reparto === f.reparto) &&
    (!f.asesor || (f.asesor === "ninguno" ? l.asesorId === null : String(l.asesorId) === f.asesor)) &&
    (!q || plano(l.cliente).includes(q) || plano(l.propiedad ?? "").includes(q) || (esNumero && !!l.telefono?.includes(n))));
}
