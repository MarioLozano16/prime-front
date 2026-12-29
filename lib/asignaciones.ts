/** Lo que entrega /api/v1/asignaciones: la comparación entre lo que repartió 21Online y las reglas de JL Prime. */
export type Caso = {
  id: number; estado: string; entro_en: string; detectado_en: string; verificado_en: string | null; resuelto_en: string | null; canal: string | null; regla: string | null; certeza: string | null; motivo: string | null; detalle: string | null;
  acerto: boolean | null; revisada_por: string | null; cliente: string; telefono: string | null; inicial: string | null; actual: string | null; toca: string | null; captador: string | null; propiedad: string | null; propiedad_de: string | null;
};
export type Panorama = {
  encendida: boolean; detenido: boolean; desde: string | null; noAsigna: string | null; sinGuardia: string[]; casos: Caso[];
  resumen: { total: number; correctas: number; equivocadas: number; sin_determinar: number; por_corregir: number; por_revisar: number; corregidas: number; minutos_en_detectar: number | null; minutos_en_corregir: number | null };
};
export type Detalle = Caso & {
  decision: { quien: string; pasos: string[]; descartados: { quien: string; porque: string }[]; faltan: string[]; version: string } | null;
  propiedades: { clave: string; que: string; evidencia: string; quien: string; en: string }[]; historia: { tipo: string; texto: string; quien: string; en: string }[];
};
export type Medio = { medio: string; total: number; con_propiedad: number; con_captador: number; con_su_captador: number; sin_asesor: number };
export type Persona = { id: number; nombre: string; activo: boolean; participa: boolean | null; ausente_desde: string | null; ausente_hasta: string | null; motivo: string | null; quien: string | null; en: string | null };
export type Control = { valores: { clave: string; valor: string; nota: string }[]; detenido: boolean; paroFijo: boolean; ejecucionServidor: boolean; leidoEsteMes: number; cambios: { clave: string; antes: string | null; despues: string; motivo: string; quien: string; en: string }[] };

type Tono = "normal" | "aviso" | "alerta" | "bien";
export const ESTADOS: Record<string, [string, Tono]> = {
  INFORMACION_INSUFICIENTE: ["Falta información", "normal"], ASIGNACION_CORRECTA: ["Correcta", "bien"], EJECUCION_NO_DISPONIBLE: ["Por corregir en 21Online", "alerta"], PENDIENTE_EJECUCION: ["En espera de asignarse", "aviso"], ASIGNANDO: ["Asignando", "aviso"], VERIFICANDO: ["Falta que 21Online confirme", "aviso"],
  RESPONSABLE_CONFIRMADO: ["Corregida y confirmada", "bien"], CAMBIO_MANUAL: ["Cambiada por una persona", "normal"], REQUIERE_REVISION: ["La decide la oficina", "aviso"], ERROR_DEFINITIVO: ["No se pudo confirmar", "alerta"], CANCELADO: ["Cancelada", "normal"],
};
export const estado = (k: string): [string, Tono] => (Object.hasOwn(ESTADOS, k) ? ESTADOS[k] : [k, "normal"]);
export const EVIDENCIAS: Record<string, string> = { SOLICITADA: "La pidió el cliente", VINCULADA_21: "La ligó 21Online", CONFIRMADA: "Confirmada", RECOMENDADA: "Se le recomendó", DESCARTADA: "Descartada", CORREGIDA: "La indicó la oficina" };
export const INTERRUPTORES: Record<string, string> = { sombra: "Comparar asignaciones", prioritario: "Lectura rápida", ejecucion: "Asignar en 21Online", emergencia: "Paro de emergencia" };

export const FILTROS: [string, string, (c: Caso) => boolean][] = [
  ["todos", "Todos", () => true], ["corregir", "Por corregir", (c) => c.estado === "EJECUCION_NO_DISPONIBLE"], ["revisar", "Por revisar", (c) => ["REQUIERE_REVISION", "INFORMACION_INSUFICIENTE", "ERROR_DEFINITIVO"].includes(c.estado) && !c.revisada_por],
  ["bien", "Correctos", (c) => ["ASIGNACION_CORRECTA", "RESPONSABLE_CONFIRMADO"].includes(c.estado)],
];
/** El porcentaje solo se calcula sobre lo que sí se pudo comprobar, y siempre dice sobre cuántos. */
export function acierto(r: { correctas: number; equivocadas: number }) {
  const n = r.correctas + r.equivocadas;
  return n ? { texto: `${Math.round((r.correctas * 100) / n)} %`, nota: `de ${n} que se pudieron comprobar` } : { texto: "Sin dato", nota: "Ninguno se ha podido comprobar" };
}
export const parte = (n: number, de: number) => (de ? `${n} (${((n * 100) / de).toFixed(1)} %)` : "0");
