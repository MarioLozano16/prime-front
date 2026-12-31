/** Lo que entrega /api/v1/asignaciones/robot. */
export type Modo = "DESACTIVADO" | "SUPERVISION" | "SIMULACION" | "APROBACION" | "AUTOMATICO";
export type Cuentas = Record<"analizados" | "correctas" | "incorrectas" | "por_robot" | "por_otros" | "a_revision" | "sin_evidencia" | "fallas" | "pendientes" | "en_curso" | "simuladas", number> & { minutos: number | null };
export type Robot = {
  modo: Modo; pausa: boolean; detenido: boolean; observando: boolean; requisitos: { que: string; listo: boolean }[]; autorizacion: string; falta: string | null; vuelta: string | null; leido: string | null; lecturas: number; tope: number;
  cuentas: Cuentas; periodos: (Cuentas & { modo: Modo; desde: string; hasta: string })[]; operaciones: { autorizadas: string[]; cuentas: { tipo: string; estado: string; total: number }[]; ultimas: { id: number; tipo: string; estado: string; detalle: string; quien: string; en: string }[] }; historial: { id: number; tipo: string; texto: string; quien: string; en: string }[]; servicio?: Servicio; cambios: { clave: string; antes: string | null; despues: string; motivo: string; quien: string; en: string }[];
};
/** El servidor con el navegador que trabaja en 21Online. */
export type Servicio = { falta: string | null; configurado: boolean; conectado: boolean; ultimaConexion: string | null; navegador?: boolean; enFila?: number; enLaHora?: number; porHora?: number; bien?: number; mal?: number; desde?: string; ultimaBuena?: string | null; servidor?: { cpuPct: number; memoriaPct: number; discoPct: number | null; encendidoHoras: number } };
export const MODOS: Record<Modo, [string, string]> = {
  DESACTIVADO: ["Desactivado", "No compara ni corrige nada."],
  SUPERVISION: ["Solo supervisión", "Compara cada prospecto con a quién le tocaba. No cambia nada en 21Online."],
  SIMULACION: ["Simulación", "Además anota qué habría corregido. No cambia nada en 21Online."],
  APROBACION: ["Corregir con aprobación", "Corrige en 21Online solo lo que una persona le ordena, caso por caso."],
  AUTOMATICO: ["Corregir lo inequívoco", "Corrige solo lo comprobado que nadie ha tocado. Lo dudoso lo manda a revisión."],
};
/** Lo que haría además de reasignar. Cada una se autoriza por su nombre en el permiso escrito. */
export const OPERACIONES: Record<string, string> = { LEER_GUARDIAS: "Leer las guardias y la agenda de 21Online", TURNO: "Capturar guardias", TRANSFERIR: "Transferir conversaciones de Omnicanal", ETAPA: "Cambiar la etapa", CITA_CREAR: "Agendar citas", CITA_MOVER: "Mover citas", CITA_CANCELAR: "Cancelar citas" };
export const ESTADOS_OP: Record<string, [string, "normal" | "aviso" | "alerta" | "bien"]> = { SIMULADA: ["Simulada", "normal"], PENDIENTE: ["Pendiente", "aviso"], EJECUTANDO: ["En curso", "aviso"], VERIFICANDO: ["Comprobando", "aviso"], CONFIRMADA: ["Confirmada", "bien"], CANCELADA: ["No se hizo", "normal"], ERROR: ["Sin confirmar", "alerta"] };
export const escribe = (m: Modo) => m === "APROBACION" || m === "AUTOMATICO";
export const nombreModo = (m: string) => (Object.hasOwn(MODOS, m) ? MODOS[m as Modo][0] : m);
/** En una frase, qué está pasando ahora. Lo que impide trabajar va antes que el modo. */
export const situacion = (r: Pick<Robot, "modo" | "pausa" | "detenido" | "falta">): [string, "normal" | "aviso" | "alerta" | "bien"] =>
  r.detenido ? ["Paro de emergencia", "alerta"] : r.pausa ? ["En pausa", "aviso"] : r.modo === "DESACTIVADO" ? ["Desactivado", "normal"] : escribe(r.modo) && r.falta ? ["No puede trabajar", "alerta"] : [nombreModo(r.modo), "bien"];
