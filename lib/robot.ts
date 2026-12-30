/** Lo que entrega /api/v1/asignaciones/robot. */
export type Modo = "DESACTIVADO" | "SUPERVISION" | "SIMULACION" | "APROBACION" | "AUTOMATICO";
export type Cuentas = Record<"analizados" | "correctas" | "incorrectas" | "por_robot" | "por_otros" | "a_revision" | "sin_evidencia" | "fallas" | "pendientes" | "en_curso" | "simuladas", number> & { minutos: number | null };
export type Robot = {
  modo: Modo; pausa: boolean; detenido: boolean; observando: boolean; requisitos: { que: string; listo: boolean }[]; autorizacion: string; falta: string | null; vuelta: string | null; leido: string | null; lecturas: number; tope: number;
  cuentas: Cuentas; periodos: (Cuentas & { modo: Modo; desde: string; hasta: string })[]; historial: { id: number; tipo: string; texto: string; quien: string; en: string }[]; cambios: { clave: string; antes: string | null; despues: string; motivo: string; quien: string; en: string }[];
};
export const MODOS: Record<Modo, [string, string]> = {
  DESACTIVADO: ["Desactivado", "No compara ni corrige nada."],
  SUPERVISION: ["Solo supervisión", "Compara cada prospecto con a quién le tocaba. No cambia nada en 21Online."],
  SIMULACION: ["Simulación", "Además anota qué habría corregido. No cambia nada en 21Online."],
  APROBACION: ["Corregir con aprobación", "Corrige en 21Online solo lo que una persona le ordena, caso por caso."],
  AUTOMATICO: ["Corregir lo inequívoco", "Corrige solo lo comprobado que nadie ha tocado. Lo dudoso lo manda a revisión."],
};
export const escribe = (m: Modo) => m === "APROBACION" || m === "AUTOMATICO";
export const nombreModo = (m: string) => (Object.hasOwn(MODOS, m) ? MODOS[m as Modo][0] : m);
/** En una frase, qué está pasando ahora. Lo que impide trabajar va antes que el modo. */
export const situacion = (r: Pick<Robot, "modo" | "pausa" | "detenido" | "falta">): [string, "normal" | "aviso" | "alerta" | "bien"] =>
  r.detenido ? ["Paro de emergencia", "alerta"] : r.pausa ? ["En pausa", "aviso"] : r.modo === "DESACTIVADO" ? ["Desactivado", "normal"] : escribe(r.modo) && r.falta ? ["No puede trabajar", "alerta"] : [nombreModo(r.modo), "bien"];
