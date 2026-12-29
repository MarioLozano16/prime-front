/** Lo que entrega /api/v1/calidad: datos que conviene revisar. Salvia solo los señala; se corrigen en 21Online. */
export type Incidencia = {
  id: number; regla: string; categoria: string; prioridad: string; registro: string; titulo: string; evidencia: string; ficha: number | null; estado: string; desde: string; revisada_por: string | null; revisada_en: string | null; resuelta_en: string | null;
  que: string; explicacion: string; accion: string;
};
export type Lista = { total: number; hoja: number; filas: Incidencia[]; reglas: { regla: string; categoria: string; total: number; que: string }[] };
export type Resumen = { alta: number; media: number; baja: number; en_revision: number; categorias: { categoria: string; total: number }[]; revision: { en: string; quien: string; nuevas: number; cerradas: number; sin_revisar: string | null } | null };
export type Cambio = { antes: string; despues: string; nota: string | null; quien: string; en: string };

export const CATEGORIAS: Record<string, string> = { PROPIEDAD: "Propiedades", CLIENTE: "Clientes", PROSPECTO: "Prospectos", ASESOR: "Equipo" };
export const PRIORIDADES: Record<string, [string, "alerta" | "aviso" | "normal"]> = { ALTA: ["Alta", "alerta"], MEDIA: ["Media", "aviso"], BAJA: ["Baja", "normal"] };
export const SEGUIMIENTO: Record<string, string> = { POR_REVISAR: "Por revisar", EN_REVISION: "En revisión", RESUELTA: "Resuelta", NO_ES_PROBLEMA: "No es problema" };
export type Filtro = { categoria: string; prioridad: string; regla: string; estado: string; pagina: number };
export const SIN_FILTRO: Filtro = { categoria: "", prioridad: "", regla: "", estado: "ABIERTAS", pagina: 0 };
export const pedir = (f: Filtro) => "/calidad?" + new URLSearchParams(Object.entries(f).filter(([, v]) => v !== "").map(([k, v]) => [k, String(v)]));
