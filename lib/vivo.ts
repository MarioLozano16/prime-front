import { api } from "./api";

/** Avisa a las pantallas abiertas que vuelvan a pedir sus datos: por el aviso en vivo, por tiempo o tras guardar algo. */
const oyentes = new Set<() => void>();
export const escuchar = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };
let ultimo = 0;
const enVuelo = new Map<string, Promise<unknown>>();
/** Junta las lecturas iguales de un mismo aviso. Un aviso nuevo empieza de cero: nunca se sirve algo pedido antes de guardar. */
export function leer<T>(ruta: string): Promise<T> {
  const ya = enVuelo.get(ruta);
  if (ya) return ya as Promise<T>;
  const p = api<T>(ruta).finally(() => { if (enVuelo.get(ruta) === p) enVuelo.delete(ruta); });
  enVuelo.set(ruta, p);
  return p;
}
export function avisar() { ultimo = Date.now(); enVuelo.clear(); oyentes.forEach((f) => f()); }

let conectado = false;
const curiosos = new Set<() => void>();
const poner = (x: boolean) => { if (x !== conectado) { conectado = x; curiosos.forEach((f) => f()); } };
export const verEstado = (f: () => void) => { curiosos.add(f); return () => { curiosos.delete(f); }; };
export const estaConectado = () => conectado;

export const SIN_AVISO = 15_000, CON_AVISO = 60_000;
export const espera = (intento: number) => Math.min(60_000, 1000 * 2 ** intento);

/** Enciende el aviso en vivo y su respaldo por tiempo. Devuelve cómo apagarlo. */
export function encender(url = process.env.NEXT_PUBLIC_WS_URL) {
  let vivo = true, ws: WebSocket | null = null, intento = 0, latido = 0;
  let reconexion: ReturnType<typeof setTimeout> | undefined, junta: ReturnType<typeof setTimeout> | undefined;
  const visible = () => document.visibilityState === "visible";
  ultimo = Date.now();

  const luego = () => {
    poner(false); ws = null;
    if (vivo) reconexion = setTimeout(conectar, espera(intento++) * (0.8 + Math.random() * 0.4));
  };
  async function conectar() {
    try {
      const { pase } = await api<{ pase: string }>("/en-vivo/pase", "POST");
      if (!vivo) return;
      const s = new WebSocket(`${url!.replace(/\/+$/, "")}/ws?pase=${encodeURIComponent(pase)}`);
      ws = s;
      s.onopen = () => { intento = 0; latido = Date.now(); poner(true); if (visible()) avisar(); };
      s.onmessage = (m) => {
        latido = Date.now();
        if (m.data === "cambio" && visible()) { clearTimeout(junta); junta = setTimeout(avisar, 400); }
      };
      s.onclose = () => { if (ws === s) luego(); };
    } catch { luego(); }
  }
  const reloj = setInterval(() => {
    if (conectado && Date.now() - latido > 80_000) ws?.close(); // dejó de latir: se vuelve a conectar
    if (visible() && Date.now() - ultimo >= (conectado ? CON_AVISO : SIN_AVISO)) avisar();
  }, 1000);
  const volver = () => { if (visible()) avisar(); };
  document.addEventListener("visibilitychange", volver);
  if (url) conectar();

  return () => {
    vivo = false; poner(false);
    clearInterval(reloj); clearTimeout(reconexion); clearTimeout(junta);
    document.removeEventListener("visibilitychange", volver);
    ws?.close();
  };
}
