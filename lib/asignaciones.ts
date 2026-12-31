/** Lo que entrega /api/v1/asignaciones: la comparación entre lo que repartió 21Online y las reglas de JL Prime. */
export type Caso = {
  id: number; estado: string; entro_en: string; detectado_en: string; verificado_en: string | null; resuelto_en: string | null; canal: string | null; regla: string | null; certeza: string | null; motivo: string | null; detalle: string | null;
  /** acerto: podía recibirlo. justo: además era a quien le tocaba. */
  acerto: boolean | null; justo?: boolean | null; acerto_original?: boolean | null; clase: string | null; porque: string | null; propiedad_estado: string | null; revisada_por: string | null; cliente: string; telefono: string | null; inicial: string | null; actual: string | null; toca: string | null; captador: string | null; propiedad: string | null; propiedad_de: string | null; categoria?: string | null; motivos?: string | null; revision?: string | null;
};
export type Panorama = {
  encendida: boolean; detenido: boolean; desde: string | null; noAsigna: string | null; sinGuardia: string[]; casos: Caso[]; clases?: { clase: string; total: number }[]; vinculos?: { estado: string; como: string | null; total: number }[];
  resumen: { total: number; correctas: number; equivocadas: number; sin_determinar: number; por_corregir: number; por_revisar: number; corregidas: number; recomendadas?: number; confirmadas?: number; cambiadas?: number; canceladas?: number; sin_turno?: number; minutos_en_detectar: number | null; minutos_en_corregir: number | null };
};
export type Detalle = Caso & {
  propiedad_21: string | null; anterior: string | null; anterior_como: string | null; guardia: string[]; guardia_dia: string;
  decision: { quien: string; pasos: string[]; descartados: { quien: string; porque: string }[]; faltan: string[]; version: string } | null;
  propiedades: { clave: string; que: string; evidencia: string; quien: string; en: string }[]; historia: { tipo: string; texto: string; quien: string; en: string }[]; lead_key?: string; revisiones?: { que: string; nota: string | null; quien: string; en: string }[];
};
export type Medio = { medio: string; total: number; con_propiedad: number; con_captador: number; con_su_captador: number; sin_asesor: number };
export type Anuncio = { id: string; nombre: string | null; campana: string | null; personas: number; ultimo: string; propiedad: string | null; captador: string | null; revisado: boolean; nombra?: string | null; parece?: string | null; plataforma?: string | null; desde?: string | null; hasta?: string | null; varias?: string | null; retiradas?: string | null; sin_uso?: boolean; vencido?: boolean };
export type Demanda = { clave: string; titulo: string; estado: string; personas: number; por_anuncio: number; anuncios: number; prospectos: number };
/** Lo que se guarda de un anuncio. Con varias claves (o ninguna) no se atribuye a ninguna propiedad. */
export function promueve(clave: string, plataforma: string, desde: string, hasta: string) {
  const xs = [...new Set(clave.split(/[\s,;]+/).filter(Boolean))];
  return { ...(xs.length > 1 ? { claves: xs } : { clave: xs[0] ?? "" }), ...(plataforma && { plataforma }), ...(desde && { desde }), ...(hasta && { hasta }) };
}
export type Entradas = { falta: string | null; solicitudes: { id: number; estado: string; detalle: string | null; creada_en: string; enviada_en: string | null; cerrada_en: string | null; telefono: string; propiedad: string }[] };
export type Persona = { id: number; nombre: string; activo: boolean; participa: boolean | null; ausente_desde: string | null; ausente_hasta: string | null; motivo: string | null; quien: string | null; en: string | null };
export type Control = { valores: { clave: string; valor: string; nota: string }[]; detenido: boolean; paroFijo: boolean; ejecucionServidor: boolean; leidoEsteMes: number; cambios: { clave: string; antes: string | null; despues: string; motivo: string; quien: string; en: string }[] };

type Tono = "normal" | "aviso" | "alerta" | "bien";
export const ESTADOS: Record<string, [string, Tono]> = {
  INFORMACION_INSUFICIENTE: ["Falta información", "normal"], ASIGNACION_CORRECTA: ["Correcta", "bien"], EJECUCION_NO_DISPONIBLE: ["Por corregir en 21Online", "alerta"], PENDIENTE_EJECUCION: ["En espera de asignarse", "aviso"], ASIGNANDO: ["Asignando", "aviso"], VERIFICANDO: ["Falta que 21Online confirme", "aviso"],
  RESPONSABLE_CONFIRMADO: ["Corregida y confirmada", "bien"], CAMBIO_RESPONSABLE_DETECTADO: ["Cambió de asesora en 21Online", "normal"], CAMBIO_MANUAL_CONFIRMADO: ["Ya la atiende una persona", "normal"], REQUIERE_REVISION: ["La decide la oficina", "aviso"], ERROR_DEFINITIVO: ["No se pudo confirmar", "alerta"], CANCELADO: ["Cancelada", "normal"],
};
export const estado = (k: string): [string, Tono] => (Object.hasOwn(ESTADOS, k) ? ESTADOS[k] : [k, "normal"]);
/** Cómo llegó cada prospecto. Seguir la configuración de 21Online no es un error suyo, aunque JL Prime pida otra cosa. */
export const CLASES: Record<string, string> = {
  CORRECTA_CLIENTE: "Bien: ya era su cliente", CORRECTA_CAPTADOR: "Bien: captó la propiedad", CORRECTA_GUARDIA: "Bien: estaba de guardia", CORRECTA_CARGA: "Bien: tenía menos clientes",
  DIFERENCIA_POLITICA: "21Online siguió su configuración, distinta a la regla de JL Prime", POR_ACLARAR: "No se explica con la configuración: hay que revisarlo", INTERVENCION: "Lo tiene que resolver una persona", SIN_INFORMACION: "Falta información",
};
/** Lo que falta por hacer. Que 21Online confirme a la asesora no prueba que ella ya tenga la conversación. */
export const QUE_HACER: Record<string, string> = {
  EJECUCION_NO_DISPONIBLE: "Cambiar a la asesora en 21Online y avisarle", INFORMACION_INSUFICIENTE: "Averiguar qué propiedad pidió y anotarla aquí abajo", REQUIERE_REVISION: "La oficina decide quién lo atiende y lo asigna en 21Online", ERROR_DEFINITIVO: "Buscarlo en 21Online y ver quién lo tiene",
  VERIFICANDO: "Nada por ahora: falta que 21Online lo confirme", PENDIENTE_EJECUCION: "Nada por ahora", ASIGNANDO: "Nada por ahora", RESPONSABLE_CONFIRMADO: "Comprobar en la Bandeja que la asesora ya tenga la conversación",
};
export const PROPIEDAD: Record<string, string> = { VINCULADA_21: "Ligada en 21Online", SOLO_SALVIA: "Solo la identificó Salvia; en 21Online no está ligada", SIN_PROPIEDAD: "Sin propiedad identificada" };
export const ENTRADAS: Record<string, [string, Tono]> = { PENDIENTE: ["En espera", "normal"], ENVIANDO: ["Enviando", "aviso"], VERIFICANDO: ["Buscándola en 21Online", "aviso"], CONFIRMADA: ["Quedó bien", "bien"], DIFERENTE: ["Quedó distinta", "alerta"], YA_EXISTIA: ["Ya estaba en 21Online", "normal"], RECHAZADA: ["La rechazó 21Online", "alerta"], INCIDENCIA: ["Hay que buscarla a mano", "alerta"] };
export const EVIDENCIAS: Record<string, string> = { SOLICITADA: "La pidió el cliente", VINCULADA_21: "La ligó 21Online", CONFIRMADA: "Confirmada", RECOMENDADA: "Se le recomendó", DESCARTADA: "Descartada", CORREGIDA: "La indicó la oficina" };
export const INTERRUPTORES: Record<string, string> = { sombra: "Comparar asignaciones", prioritario: "Lectura rápida", emergencia: "Paro de emergencia", reparto_nuevo: "21Online ya usa el reparto nuevo" };

export const FILTROS: [string, string, (c: Caso) => boolean][] = [
  ["todos", "Todos", () => true], ["corregir", "Por corregir", (c) => c.estado === "EJECUCION_NO_DISPONIBLE"], ["revisar", "Por revisar", (c) => ["REQUIERE_REVISION", "INFORMACION_INSUFICIENTE", "ERROR_DEFINITIVO"].includes(c.estado) && !c.revisada_por],
  ["politica", "Por configuración", (c) => c.clase === "DIFERENCIA_POLITICA"], ["bien", "Correctos", (c) => ["ASIGNACION_CORRECTA", "RESPONSABLE_CONFIRMADO"].includes(c.estado)],
];
/** El porcentaje solo se calcula sobre lo que sí se pudo comprobar, y siempre dice sobre cuántos. */
export function acierto(r: { correctas: number; equivocadas: number }) {
  const n = r.correctas + r.equivocadas;
  return n ? { texto: `${Math.round((r.correctas * 100) / n)} %`, nota: `de ${n} que se pudieron comprobar` } : { texto: "Sin dato", nota: "Ninguno se ha podido comprobar" };
}
export const parte = (n: number, de: number) => (de ? `${n} (${((n * 100) / de).toFixed(1)} %)` : "0");
