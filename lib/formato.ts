import type { AgenteEstado } from "./tipos";

const ZONA = "America/Mexico_City";
const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("es-MX", { timeZone: ZONA, ...o });
const HORA = f({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const FECHA = f({ day: "numeric", month: "short" });
const DIA_LARGO = f({ weekday: "long", day: "numeric", month: "long" });
const ISO = new Intl.DateTimeFormat("en-CA", { timeZone: ZONA, year: "numeric", month: "2-digit", day: "2-digit" });

/** Día de Cuernavaca como AAAA-MM-DD, sin importar la zona del aparato. */
export const dia = (t: string | Date) => ISO.format(new Date(t));
export const hoy = () => dia(new Date());
export const hora = (t: string) => HORA.format(new Date(t));
export const cuando = (t: string, ahora = new Date()) => (dia(t) === dia(ahora) ? "" : FECHA.format(new Date(t)) + ", ") + hora(t);

/** Hoy, la hora; antes, el día. */
export const momento = (t: string, ahora = new Date()) => (dia(t) === dia(ahora) ? hora(t) : FECHA.format(new Date(t)).replace(".", ""));
/** Aritmética de días de calendario (AAAA-MM-DD); no pasa por la zona horaria. */
export function masDias(d: string, n: number) {
  const x = new Date(d + "T00:00:00Z");
  x.setUTCDate(x.getUTCDate() + n);
  return x.toISOString().slice(0, 10);
}
export const lunes = (d: string) => masDias(d, -((new Date(d + "T00:00:00Z").getUTCDay() + 6) % 7));
/** Mediodía UTC cae siempre en el mismo día en Cuernavaca. */
export const diaLargo = (d: string) => DIA_LARGO.format(new Date(d + "T12:00:00Z"));
export const diaCorto = (d: string) => FECHA.format(new Date(d + "T12:00:00Z"));

const MES = new Intl.DateTimeFormat("es-MX", { timeZone: "UTC", month: "long", year: "numeric" });
const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
export const mes = (d: string) => mayuscula(MES.format(new Date(d + "T12:00:00Z")).replace(" de ", " "));
export const titular = (d: string) => mayuscula(diaLargo(d)).replace(",", "");
/** «9 – 22 dic 2026», o «24 nov – 22 dic 2026» si cambia el mes. */
export function rango(a: string, b: string) {
  const corto = (d: string) => diaCorto(d).replace(".", ""), igual = a.slice(0, 7) === b.slice(0, 7);
  return a === b ? `${corto(a)} ${a.slice(0, 4)}` : `${igual ? Number(a.slice(8)) : corto(a) + (a.slice(0, 4) === b.slice(0, 4) ? "" : " " + a.slice(0, 4))} – ${corto(b)} ${b.slice(0, 4)}`;
}
export const iniciales = (n: string) => n.trim().split(/\s+/).slice(0, 2).map((x) => x.charAt(0)).join("").toUpperCase();
export function hace(t: string, ahora = Date.now()) {
  const m = Math.floor((ahora - Date.parse(t)) / 60000);
  if (m < 1) return "ahora";
  if (m < 60) return `hace ${m} min`;
  if (m < 1440) return `hace ${Math.floor(m / 60)} h`;
  const d = Math.floor(m / 1440);
  return `hace ${d} ${d === 1 ? "día" : "días"}`;
}
/** Lo que queda del turno. El servidor solo cuenta minutos con la oficina abierta. */
export function queda(l: { quedan: number | null; relojEn: string | null }, ahora = Date.now()) {
  if (l.quedan === null) return null;
  if (l.relojEn && Date.parse(l.relojEn) > ahora) return `Empieza a las ${hora(l.relojEn)}`;
  return l.quedan === 0 ? "Se acabó el tiempo" : l.quedan === 1 ? "Queda 1 minuto" : `Quedan ${l.quedan} minutos`;
}

export const dinero = (n: number) => new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 }).format(n);
export function telefono(t: string | null) {
  return !t ? "Sin teléfono" : t.length === 10 ? `${t.slice(0, 3)} ${t.slice(3, 6)} ${t.slice(6)}` : t;
}
export const plano = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

export const ETAPAS: Record<string, string> = { NUEVO: "Nuevo", CONTACTADO: "Contactado", CALIFICADO: "Calificado", VISITA: "Visita", PROPUESTA: "Propuesta", NEGOCIACION: "Negociación", GANADO: "Ganado", PERDIDO: "Perdido", OTRO: "Otro" };
export const TIPOS: Record<string, string> = { SIN_TIPO: "Sin definir", COMPRADOR: "Comprador", VENDEDOR: "Vendedor", ARRENDATARIO: "Busca renta", ARRENDADOR: "Da en renta", INVERSIONISTA: "Inversionista" };
export const OPERACION: Record<string, string> = { SIN_TIPO: "Sin definir", COMPRADOR: "Compra", VENDEDOR: "Vende", ARRENDATARIO: "Renta", ARRENDADOR: "Da en renta", INVERSIONISTA: "Inversión" };
export const interes = (l: { tipo: string; zona: string | null }) => [nombre(OPERACION, l.tipo), l.zona ?? "zona por definir"].join(" · ");
export const REPARTO: Record<string, string> = { PENDIENTE: "Buscando asesor", AVISADO: "Falta que acepte", ACEPTADO: "Falta que escriba", MANUAL: "Lo asigna la oficina", ATENDIDO: "Sin reparto pendiente" };
export const NIVELES: Record<string, string> = { SU_ASESOR: "Su asesor de siempre", CAPTADOR: "Captador de la propiedad", GUARDIA: "Guardia", MENOS_CLIENTES: "Quien tiene menos clientes", MANUAL: "Asignado a mano", DIRECCION: "Lo ve dirección" };
export const CANALES: Record<string, string> = { WHATSAPP: "WhatsApp", FACEBOOK: "Facebook", INSTAGRAM: "Instagram", FORMULARIO: "Formulario de Meta", LLAMADA: "Llamada", PORTAL: "Portal", OFICINA: "Oficina", MANUAL: "Manual", OTRO: "Otro" };
export const ROLES: Record<string, string> = { ADMIN: "Administrador", DIRECCION: "Dirección General", OFICINA: "Gerencia", ASESOR: "Asesor", CONSULTA: "Solo consulta", MARKETING: "Marketing" };
export const CITAS: Record<string, string> = { PROPUESTA: "Por confirmar", CONFIRMADA: "Confirmada", REALIZADA: "Realizada", NO_LLEGO: "No llegó", CANCELADA: "Cancelada" };
export const PROPIEDADES: Record<string, string> = { BORRADOR: "Borrador", ACTIVA: "Activa", EN_CONTRATO: "En contrato", PENDIENTE: "Pendiente", CERRADA: "Cerrada", CANCELADA: "Cancelada" };
export const ESTADOS_ASESOR: Record<string, string> = { ACTIVO: "Activo", PAUSA: "En pausa hoy", APAGADO: "Apagado" };
export const nombre = (m: Record<string, string>, k: string | null) => (k ? m[k] ?? k : "");

export const TEMPERATURAS: Record<string, string> = { CALIENTE: "Caliente", TIBIO: "Tibio", FRIO: "Frío" };
export const TURNOS: Record<string, string> = { PENDIENTE: "Pensando…", HECHO: "Contestó la IA", RESPALDO: "Contestaron las reglas fijas", OMITIDO: "No contestó" };
export const REPORTES: Record<string, string> = { MANANA: "Reporte de la noche (9:00)", NOCHE: "Reporte del día (20:30)", MANUAL: "Reporte pedido a mano" };
const HERRAMIENTAS: Record<string, string> = {
  buscar_propiedades: "Buscó propiedades", consultar_propiedad: "Revisó una propiedad", consultar_cliente: "Revisó los datos del cliente", crear_lead: "Registró al cliente",
  actualizar_lead: "Actualizó la ficha", consultar_historial: "Leyó el historial", calificar_lead: "Calificó al cliente", consultar_asesores_disponibles: "Revisó qué asesores están disponibles",
  ejecutar_reparto: "Pidió el reparto", consultar_asignacion: "Revisó con quién está el cliente", solicitar_reasignacion: "Pidió cambiar de asesor", registrar_seguimiento: "Programó un seguimiento",
  consultar_horarios_visita: "Revisó horarios de visita", solicitar_visita: "Pidió una visita", transferir_a_humano: "Pasó la conversación a una persona", notificar_direccion: "Avisó a dirección", generar_resumen: "Escribió el resumen", registrar_baja: "Registró que ya no quiere mensajes",
};
/** costoUsd → «Costo usd». Para claves que manda el servidor y aquí no tienen nombre propio. */
export const legible = (k: string) => {
  const t = k.replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
  return t.charAt(0).toUpperCase() + t.slice(1);
};
export const herramienta = (k: string) => (Object.hasOwn(HERRAMIENTAS, k) ? HERRAMIENTAS[k] : legible(k));
export const usd = (n: number) => `US$${n.toFixed(n > 0 && n < 0.1 ? 4 : 2)}`;

/** Una línea honesta sobre el agente: si no puede contestar, dice quién contesta. */
export function estadoAgente(e: AgenteEstado): { texto: string; bien: boolean } {
  if (!e.listo) return { texto: "Sin conectar: contestan las reglas fijas", bien: false };
  if (e.gastoHoy >= e.topeDia) return { texto: `Llegó al tope de hoy (${usd(e.topeDia)}): contestan las reglas fijas`, bien: false };
  return { texto: `Configurado · ${usd(e.gastoHoy)} de ${usd(e.topeDia)} hoy`, bien: true };
}

export const AGENTE: Record<string, { texto: string; clase: string }> = {
  ACTIVO: { texto: "Activo", clase: "" }, PAUSA: { texto: "En pausa", clase: "idle" }, DESCONECTADO: { texto: "Desconectado", clase: "malo" }, SIN_CREDENCIALES: { texto: "Sin credenciales", clase: "malo" },
};
/** Qué pasó con un mensaje nuestro. Lo que no salió debe verse como NO enviado. */
export function envio(estado: string | null): { texto: string; fallo: boolean } | null {
  switch (estado) {
    case null: return null;
    case "PENDIENTE": case "ENVIANDO": return { texto: "Por enviar", fallo: false };
    case "ENVIADA": return { texto: "Enviado", fallo: false };
    case "ENTREGADA": return { texto: "Entregado", fallo: false };
    case "LEIDA": return { texto: "Leído", fallo: false };
    case "SIMULADA": return { texto: "Simulado, no se envió", fallo: false };
    case "SIN_CANAL": return { texto: "No enviado: WhatsApp no está conectado", fallo: true };
    case "CANCELADA": return { texto: "No enviado: se canceló", fallo: true };
    case "FALLIDA": return { texto: "No enviado: falló", fallo: true };
    default: return { texto: estado, fallo: true };
  }
}
