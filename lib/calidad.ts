/** Lo que entrega /api/v1/calidad: datos que conviene revisar. Salvia solo los señala; se corrigen en 21Online. */
export type Incidencia = {
  id: number; regla: string; categoria: string; prioridad: string; registro: string; titulo: string; evidencia: string; ficha: number | null; estado: string; desde: string; revisada_por: string | null; revisada_en: string | null; resuelta_en: string | null;
  que: string; explicacion: string; accion: string;
  /** De dónde viene. Falta en lo que se cerró antes de clasificarse. */
  causa?: string | null; comprobada_en?: string | null; fuente?: string; origen?: string; certeza?: string; etiqueta?: string; quien?: string; porque?: string; legitimo?: string; donde?: string;
};
export type Lista = { asesoras?: { llave: string; nombre: string; total: number }[]; total: number; hoja: number; filas: Incidencia[]; reglas: { regla: string; categoria: string; total: number; que: string }[] };
export type Resumen = { registros?: number; tipos?: Record<string, number>; origenes?: Record<string, number>; alta: number; media: number; baja: number; en_revision: number; categorias: { categoria: string; total: number }[]; revision: { en: string; quien: string; nuevas: number; cerradas: number; sin_revisar: string | null } | null };
/** Lo que dice 21Online junto a lo que guarda Salvia. igual vacío: ese dato solo existe en un lado. */
export type Comparacion = { leido: string | null; filas: { dato: string; alla: string | null; aqui: string | null; igual: boolean | null }[] };
export type Cambio = { antes: string; despues: string; nota: string | null; quien: string; en: string };

export const CATEGORIAS: Record<string, string> = { PROPIEDAD: "Propiedades", CLIENTE: "Clientes", PROSPECTO: "Prospectos", ASESOR: "Equipo" };
export const PRIORIDADES: Record<string, [string, "alerta" | "aviso" | "normal"]> = { ALTA: ["Alta", "alerta"], MEDIA: ["Media", "aviso"], BAJA: ["Baja", "normal"] };
export const SEGUIMIENTO: Record<string, string> = { POR_REVISAR: "Por revisar", EN_REVISION: "En revisión", RESUELTA: "Resuelta", NO_ES_PROBLEMA: "No es problema" };
type Tono = "alerta" | "aviso" | "normal" | "bien";
export const ETIQUETAS: Record<string, [string, Tono]> = { REVISAR_21ONLINE: ["Revisar en 21Online", "aviso"], CORREGIR_SALVIA: ["Corregir en Salvia", "aviso"], LIMITACION_API: ["Limitación de la API", "normal"], REVISAR_SINCRONIZACION: ["Revisar sincronización", "aviso"], DECISION_DIRECCION: ["Decisión de Dirección", "aviso"], CASO_VALIDO: ["Caso válido", "bien"], INFORMACION_INSUFICIENTE: ["Información insuficiente", "normal"], PENDIENTE_SOPORTE: ["Pendiente de soporte", "normal"] };
export const ORIGENES: Record<string, string> = { INCONSISTENCIA_PRESENTE_EN_C21: "Así está en 21Online", LIMITACION_API_C21: "La API no lo informa", ERROR_SINCRONIZACION_SALVIA: "Sincronización de Salvia", ERROR_REGLA_COMERCIAL: "Regla de Salvia", CASO_COMERCIAL_VALIDO: "Caso comercial válido", CONFIGURACION_INTERNA_PENDIENTE: "Falta configurar en Salvia", INFORMACION_INSUFICIENTE: "No alcanza la información", REQUIERE_CONFIRMACION_PROVEEDOR: "Lo debe confirmar 21Online" };
export const CERTEZAS: Record<string, string> = { ALTA: "Comprobado", MEDIA: "Muy probable" };
export const QUIENES: Record<string, string> = { OFICINA: "Oficina", DIRECCION: "Dirección", SISTEMAS: "Sistemas", SOPORTE: "Soporte de 21Online", NADIE: "Nadie: no hay que hacer nada" };
export const FUENTES: Record<string, string> = { "21ONLINE": "21Online", SALVIA: "Salvia" };
/** Cada caso cae en uno solo: juntos suman el total. */
export const TIPOS: [string, string, string][] = [["CONFIRMADO", "Errores confirmados", "Hay que corregirlos"], ["ADVERTENCIA", "Advertencias", "Parecen error; conviene confirmar"], ["CONFIGURACION", "Falta configurar", "Se capturan en Salvia"], ["DESCONOCIDO", "No se sabe", "Falta información para decidir"], ["LIMITACION", "Límites de la API", "21Online no informa el dato"], ["VALIDO", "Casos válidos", "No hay nada que corregir"]];
export type Filtro = { categoria: string; prioridad: string; regla: string; estado: string; pagina: number; etiqueta?: string; origen?: string; certeza?: string; quien?: string; fuente?: string; asesora?: string; desde?: string; hasta?: string };
export const SIN_FILTRO: Filtro = { categoria: "", prioridad: "", regla: "", estado: "ABIERTAS", pagina: 0 };
export const pedir = (f: Filtro) => "/calidad?" + new URLSearchParams(Object.entries(f).filter(([, v]) => v !== "" && v !== undefined).map(([k, v]) => [k, String(v)]));
