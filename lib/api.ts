import type { Rol, Yo } from "./tipos";

const BASE = "/api/v1";
// Aquí un 401 significa «datos incorrectos» o «no hay sesión», no «hay que refrescar».
const SIN_REFRESCO = ["/auth/inicio", "/auth/entrar", "/auth/primer-admin", "/auth/salir", "/auth/demo"];

export class ErrorApi extends Error {
  constructor(public estado: number, mensaje: string) { super(mensaje); }
}

let alPerderSesion = () => {};
export const siSePierdeLaSesion = (f: () => void) => { alPerderSesion = f; };

const galleta = () => {
  const x = document.cookie.split("; ").find((c) => c.startsWith("XSRF-TOKEN="));
  return x ? decodeURIComponent(x.slice("XSRF-TOKEN=".length)) : "";
};

async function mandar(ruta: string, metodo: string, cuerpo?: unknown) {
  const archivo = cuerpo instanceof FormData; // el navegador pone solo el Content-Type con su separador
  try {
    return await fetch(BASE + ruta, {
      method: metodo, credentials: "same-origin", cache: "no-store",
      headers: {
        ...(cuerpo === undefined || archivo ? {} : { "Content-Type": "application/json" }),
        ...(metodo === "GET" ? {} : { "X-XSRF-TOKEN": galleta() }),
      },
      body: cuerpo === undefined ? undefined : archivo ? cuerpo : JSON.stringify(cuerpo),
    });
  } catch {
    throw new ErrorApi(0, "Sin conexión con el servidor. Revise su internet e intente de nuevo.");
  }
}

/** El texto que escribió nuestra API. Los errores genéricos de Spring traen «status» y vienen en inglés: esos no cuentan. */
async function textoPropio(r: Response): Promise<string | null> {
  const x = await r.clone().json().catch(() => null);
  return x && typeof x.error === "string" && x.status === undefined ? x.error : null;
}

async function pedir(ruta: string, metodo: string, cuerpo?: unknown) {
  if (metodo === "GET") return mandar(ruta, metodo);
  if (!galleta()) await mandar("/auth/inicio", "GET");
  const r = await mandar(ruta, metodo, cuerpo);
  if (r.status !== 403 || (await textoPropio(r))) return r;
  await mandar("/auth/inicio", "GET"); // la protección CSRF caducó: se pide otra y se intenta una vez más
  return mandar(ruta, metodo, cuerpo);
}

let enCurso: Promise<boolean> | null = null;
/**
 * Un solo refresco a la vez en todas las pestañas: el servidor cambia el refresco en cada uso
 * y, si ve uno viejo, cierra todas las sesiones. Por eso primero se mira si otra pestaña ya lo hizo.
 */
export function refrescar(): Promise<boolean> {
  const hacer = async () => {
    const yo = await mandar("/auth/yo", "GET");
    if (yo.ok) return true;
    const r = yo.status === 401 ? await pedir("/auth/refrescar", "POST") : yo;
    if (r.ok) return true;
    if (r.status === 401) return false;
    throw new ErrorApi(r.status, porDefecto(r.status));
  };
  enCurso ??= enTurno(hacer).finally(() => { enCurso = null; });
  return enCurso;
}
/** Uno a la vez entre todas las pestañas: quien cambia las cookies de sesión pasa por aquí. */
async function enTurno<T>(f: () => Promise<T>): Promise<T> {
  const cerrojo = typeof navigator !== "undefined" ? navigator.locks : undefined;
  return cerrojo ? await cerrojo.request("jl-refresco", f) : f();
}
/** Entra a la demostración o cambia de rol. Va en turno para que un refresco del rol anterior no lo pise. */
export const entrarDemo = (rol: Rol) => enTurno(() => api<Yo>("/auth/demo", "POST", { rol }));

function porDefecto(estado: number) {
  if (estado === 400) return "Revise los datos: algo no es válido.";
  if (estado === 401) return "Su sesión terminó. Vuelva a entrar.";
  if (estado === 403) return "No tiene permiso para hacer esto.";
  if (estado === 404) return "No existe.";
  return "El servidor no responde. Intente de nuevo en un momento.";
}

export async function api<T = void>(ruta: string, metodo = "GET", cuerpo?: unknown): Promise<T> {
  let r = await pedir(ruta, metodo, cuerpo);
  if (r.status === 401 && !SIN_REFRESCO.includes(ruta)) {
    if (await refrescar()) r = await pedir(ruta, metodo, cuerpo);
    if (r.status === 401) alPerderSesion();
  }
  if (!r.ok) throw new ErrorApi(r.status, (await textoPropio(r)) ?? porDefecto(r.status));
  const t = await r.text();
  return (t ? JSON.parse(t) : undefined) as T;
}
