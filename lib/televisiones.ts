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
