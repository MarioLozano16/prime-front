export type Televisor = {
  id: string; nombre: string; ubicacion: string; estado: "ACTIVA" | "SUSPENDIDA" | "REVOCADA"; conectada: boolean; autorizada_por: string; autorizada_en: string; revocada_en: string | null; vista_en: string | null; datos_en: string | null;
  navegador: string; pantalla: string | null; sonido: boolean | null; completa: boolean | null; version: string | null; orden: "ACTUALIZAR" | "RECARGAR" | null; orden_en: string | null; orden_hecha_en: string | null;
};
export type Televisiones = { alDia: boolean; televisiones: Televisor[] };
export type Solicitud = { navegador: string; creada_en: string; vence_en: string };
export type Paso = { accion: string; detalle: string; quien: string; en: string };

/** Sin conexión no quiere decir apagada: el navegador no lo puede saber. */
export function comoEsta(t: Televisor, alDia: boolean): [string, "bien" | "aviso" | "alerta" | "normal"] {
  if (t.estado === "REVOCADA") return ["Desvinculada", "normal"];
  if (t.estado === "SUSPENDIDA") return ["Suspendida", "aviso"];
  if (!t.vista_en) return ["Esperando a la televisión", "aviso"];
  if (!t.conectada) return ["Sin conexión", "alerta"];
  return alDia ? ["En línea", "bien"] : ["Información atrasada", "aviso"];
}
export const mide = (p: string | null) => { const [w, h] = (p ?? "").split("x").map(Number); return w && h ? `${w} × ${h}, ${w < h ? "vertical" : "horizontal"}` : "Sin dato"; };
/** Lo que se escribe a mano: mayúsculas y con su guion. */
export const codigo = (t: string) => { const x = t.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8); return x.length > 4 ? `${x.slice(0, 4)}-${x.slice(4)}` : x; };
export const PASOS: Record<string, string> = {
  TV_AUTORIZADA: "Se autorizó", TV_CONECTADA: "Se conectó por primera vez", TV_CAMBIO: "Cambió de nombre o ubicación", TV_SUSPENDIDA: "Se suspendió", TV_REACTIVADA: "Se reactivó", TV_DESVINCULADA: "Se desvinculó",
  TV_RECARGA: "Se pidió recargarla", TV_ACTUALIZA: "Se pidió actualizar los datos", TV_LLAVE_REUSADA: "Se desvinculó sola: alguien usó una llave vieja", TV_CADUCADA: "Caducó por 90 días sin usarse",
};

/** Cómo se ve la televisión. Es decoración: no cambia guardias, horarios ni días cerrados. */
export type Ajuste = { activa: boolean; desde: string | null; hasta: string | null; prioridad: number; titulo: string | null; mensaje: string | null };
export type Evento = { nombre: string; tema: string; mensaje: string | null; desde: string; hasta: string; prioridad: number; activo: boolean };
export type Ajustes = { modo: "AUTO" | "MANUAL" | "NORMAL"; tema: string | null; hasta: string | null; titulo: string | null; mensaje: string | null; intensidad: "SIN" | "SUTIL" | "MEDIA" | "ALTA"; animaciones: boolean; mensajes: string[]; oculta: string[]; fiestas: Record<string, Ajuste>; eventos: Evento[] };
export type Fiesta = { clave: string; nombre: string; movil: boolean; fabrica: Ajuste; esteAnio: [string, string] | null };
export type Ambiente = { dia: string; version: number; quien: string | null; en: string | null; ajustes: Ajustes; hoy: { tema: string; titulo: string | null; mensaje: string | null; hasta: string | null }; temas: Record<string, string>; partes: string[]; fiestas: Fiesta[] };
export type Dia = { dia: string; tema: string; titulo: string | null; mensaje: string | null };
export const PARTES: Record<string, string> = { vivo: "Prospectos en tiempo real", guardias: "Guardia", cierres: "Cerrado ganado", captaciones: "Captaciones", perdidos: "Perdidos y otros", mensajes: "Mensajes y próximos eventos" };
/** «01-04» o «2027-01-04» → «4 de enero». */
export const diaMes = (t: string) => new Date(`2024-${t.slice(-5)}T12:00:00Z`).toLocaleDateString("es-MX", { day: "numeric", month: "long", timeZone: "UTC" });
/** «2027-03-28» → «domingo, 28 de marzo de 2027». */
export const aFecha = (t: string) => new Date(`${t}T12:00:00Z`).toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
/** La muestra va después del «#»: esa parte no viaja a ningún servidor. */
export const previa = (a: Ajustes, x: { tema: string; dia?: string; titulo?: string | null; mensaje?: string | null }) => `/tv#${Object.entries({ previa: x.tema, dia: x.dia, titulo: x.titulo, mensaje: x.mensaje, intensidad: a.intensidad, animaciones: a.animaciones ? "si" : "no", oculta: a.oculta.join(","), mensajes: a.mensajes.join("|") }).filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v!)}`).join("&")}`;
