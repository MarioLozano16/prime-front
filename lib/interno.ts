/** Lo que entrega /api/v1/asistente: el panel del asistente interno. */
export type EstadoAcceso = "ACTIVO" | "SUSPENDIDO" | "PENDIENTE" | "VENCIDO" | "REVOCADO";
export type Acceso = {
  id: number | null; nombre: string; apellidos: string; telefono: string; correo: string | null; puesto: string | null; departamento: string | null; oficina: string | null; usuarioId: number | null; asesorId: number | null; rol: string;
  permisos: Record<string, boolean>; estado: EstadoAcceso; inicia: string | null; vence: string | null; desdeHora: string | null; hastaHora: string | null; dias: number[]; limiteDia: number | null; limiteMes: number | null; presupuestoMesUsd: number | null; prueba: boolean; notas: string;
};
export type AccesoVista = { acceso: Acceso & { id: number }; impide: string | null; efectivos: string[]; mensajesMes: number; costoMes: number; ultimo: string | null; autorizo: string | null; autorizadoEn: string | null };
export type Permiso = { clave: string; grupo: string; nombre: string; nota: string | null };
export type RolInterno = { rol: string; nombre: string; permisos: string[]; limiteDia: number | null; limiteMes: number | null; presupuestoMesUsd: number | null; propio: boolean };
export type Catalogo = { permisos: Permiso[]; roles: RolInterno[] };
export type Modo = "APAGADO" | "PRUEBAS" | "ACTIVO" | "PAUSA" | "MANTENIMIENTO";
export type ResumenInterno = {
  estado: Modo; estadoPedido: Modo; encendido: boolean; envia: boolean; enviosPermitidos: boolean; pruebasFijas: boolean; faltan: string[]; accesos: { estado: EstadoAcceso; total: number }[]; instruccion: number | null; documentos: number;
  mensajesHoy: number; personasHoy: number; sinIaHoy: number; desconocidosHoy: number; bloqueadosHoy: number; fallasHoy: number; retenidos: number; enviosFallidos: number; enviadosHoy: number; inventario: string | null; gastoHoy: number; topeDia: number; gastoMes: number; topeMes: number;
  mensajesMes: number; rechazadosMes: number; ultimaActividad: string | null; compartido: boolean; numero: string | null; meta: "APAGADO" | "SIN_LLAVE" | "LISTO"; openai: string | null; herramientasActivas: number; herramientas: number; solicitudes: number; prospectos: string | null;
};
export type Solicitud = { id: number; persona: string; tipo: string; detalle: string; paraEl: string | null; venceEn: string | null; estado: "PENDIENTE" | "ATENDIDA" | "RECHAZADA" | "CANCELADA" | "AVISADA" | "NO_ENVIADA" | "VENCIDA"; nota: string | null; quien: string | null; resueltaEn: string | null; creadaEn: string };
export type Traza = { herramienta: string; argumentos?: unknown; ok: boolean; resultado: string; ms?: number };
export type MensajeInterno = { id: number; autor: "PERSONA" | "ASISTENTE"; texto: string; via: string | null; modelo: string | null; entrada: number; salida: number; costo: number; ms: number | null; trazas: Traza[]; en: string; envio: string | null; error: string | null };
export type HerramientaInterna = { nombre: string; que: string; permisos: string[]; activa: boolean };
export type Documento = { id: number; titulo: string; categoria: string; contenido: string; permiso: string; estado: "BORRADOR" | "APROBADO" | "PUBLICADO" | "ARCHIVADO"; version: number; desde: string | null; hasta: string | null; fuente: string; prioridad: number; autor: string; aprobo: string | null; en: string };
export type Estadisticas = { desde: string; mensajes: number; personas: number; porReglas: number; porIa: number; sinIa: number; msPromedio: number | null; porDia: { dia: string; total: number }[]; herramientas: { nombre: string; total: number; fallas: number }[]; bloqueos: { motivo: string; total: number }[] };
export type Costos = { gastoHoy: number; topeDia: number; gastoMes: number; topeMes: number; porPersona: { nombre: string; mensajes: number; entrada: number; salida: number; costo: number }[]; porModelo: { modelo: string; llamadas: number; entrada: number; salida: number; costo: number }[] };

export const ESTADOS_ACCESO: Record<EstadoAcceso, string> = { ACTIVO: "Activo", SUSPENDIDO: "Suspendido", PENDIENTE: "Pendiente", VENCIDO: "Vencido", REVOCADO: "Revocado" };
export const MODOS: Record<Modo, string> = { APAGADO: "Apagado", PRUEBAS: "En pruebas", ACTIVO: "Activo", PAUSA: "En pausa", MANTENIMIENTO: "En mantenimiento" };
export const MOTIVOS: Record<string, string> = { ...ESTADOS_ACCESO, DESCONOCIDO: "Número no autorizado", FUERA_DE_HORARIO: "Fuera de su horario", MODO_PRUEBAS: "No es de prueba", LIMITE: "Llegó a su límite", LIMITE_GENERAL: "Límite general", MUY_RAPIDO: "Demasiado rápido", MANTENIMIENTO: "En mantenimiento", APAGADO: "Asistente apagado", PAUSA: "Asistente en pausa" };
export const SOLICITUDES: Record<string, string> = { INCIDENCIA: "Incidencia", AYUDA: "Ayuda con un cliente", SALIDA: "Salida o comida", AUSENCIA: "Ausencia", HORARIO: "Cambio de horario o descanso", NO_PUEDO_ATENDER: "No puede atender a un prospecto", OPERACION: "Cambio en 21Online", OTRA: "Otra" };
export const VIAS: Record<string, string> = { REGLAS: "Sin IA, con reglas", IA: "Con IA", RESPALDO: "La IA falló: respaldo", SIN_IA: "Sin IA disponible" };
export const CATEGORIAS: Record<string, string> = { MANUAL: "Manual", PROCEDIMIENTO: "Procedimiento", REGLAMENTO: "Reglamento", COMERCIAL: "Comercial", CAPACITACION: "Capacitación", ADMINISTRATIVO: "Administrativo", OTRO: "Otro" };
export const DIAS_SEMANA = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
/** El rol, más lo dado, menos lo negado. El servidor decide; aquí es solo la vista previa. */
export function efectivos(rol: RolInterno | undefined, todos: Permiso[], suyos: Record<string, boolean>) {
  const tiene = (k: string) => !!rol && (rol.permisos.includes("*") || rol.permisos.includes(k));
  return todos.filter((p) => suyos[p.clave] ?? tiene(p.clave)).map((p) => p.clave);
}
export const grupos = (ps: Permiso[]) => [...new Set(ps.map((p) => p.grupo))].map((g) => ({ grupo: g, permisos: ps.filter((p) => p.grupo === g) }));
