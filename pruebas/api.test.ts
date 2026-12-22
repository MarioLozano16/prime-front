import { beforeEach, describe, expect, it, vi } from "vitest";

/** Servidor de mentira con las reglas del real: CSRF, sesión corta y refresco de un solo uso. */
type Srv = { csrf: string; sesion: boolean; refrescoVale: boolean; refrescos: number; pedidos: string[] };
let s: Srv, galletas: Record<string, string>;
const json = (estado: number, x?: unknown) => new Response(x === undefined ? null : JSON.stringify(x), { status: estado });
const spring = (estado: number, error: string) => json(estado, { timestamp: "x", status: estado, error, path: "/x" });

async function servidor(url: string, o: RequestInit = {}) {
  const ruta = url.replace("/api/v1", ""), metodo = o.method ?? "GET";
  s.pedidos.push(`${metodo} ${ruta}`);
  await Promise.resolve();
  if (ruta === "/auth/inicio") { galletas["XSRF-TOKEN"] = s.csrf; return json(200, { primerAdmin: false }); }
  if (metodo !== "GET" && (o.headers as Record<string, string>)["X-XSRF-TOKEN"] !== s.csrf) return spring(403, "Forbidden");
  if (ruta === "/auth/entrar") return json(401, { error: "Correo o contraseña incorrectos." });
  if (ruta === "/auth/refrescar") {
    s.refrescos++;
    if (!s.refrescoVale) return json(401);
    s.sesion = true;
    return json(204);
  }
  if (!s.sesion) return json(401);
  if (ruta === "/malo") return json(400, { error: "Ese teléfono no es válido" });
  if (ruta === "/roto") return spring(500, "Internal Server Error");
  if (ruta === "/ajeno") return spring(403, "Forbidden");
  return json(200, { ruta });
}

let m: typeof import("../lib/api");
beforeEach(async () => {
  s = { csrf: "a+b/=", sesion: true, refrescoVale: true, refrescos: 0, pedidos: [] };
  galletas = {};
  vi.stubGlobal("document", { get cookie() { return Object.entries(galletas).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("; "); } });
  vi.stubGlobal("fetch", vi.fn(servidor));
  vi.stubGlobal("navigator", {});
  vi.resetModules();
  m = await import("../lib/api");
});

describe("CSRF", () => {
  it("pide la galleta antes de la primera orden y la manda en el encabezado", async () => {
    await m.api("/x", "POST", {});
    expect(s.pedidos).toEqual(["GET /auth/inicio", "POST /x"]);
  });
  it("si caducó, pide otra y reintenta una sola vez", async () => {
    galletas["XSRF-TOKEN"] = "vieja";
    await m.api("/x", "PUT", {});
    expect(s.pedidos).toEqual(["PUT /x", "GET /auth/inicio", "PUT /x"]);
  });
  it("un 403 por permisos no se repite sin fin y se explica en español", async () => {
    await expect(m.api("/ajeno", "POST")).rejects.toThrow("No tienes permiso para hacer esto.");
    expect(s.pedidos.filter((p) => p === "POST /ajeno")).toHaveLength(2);
  });
});

describe("sesión", () => {
  it("muchas peticiones vencidas a la vez hacen un solo refresco", async () => {
    s.sesion = false;
    const r = await Promise.all(["/a", "/b", "/c", "/d"].map((x) => m.api(x)));
    expect(r).toHaveLength(4);
    expect(s.refrescos).toBe(1);
  });
  it("dos pestañas comparten el cerrojo: la segunda ve la sesión nueva y no refresca", async () => {
    let cola: Promise<unknown> = Promise.resolve();
    vi.stubGlobal("navigator", { locks: { request: (_: string, f: () => Promise<unknown>) => (cola = cola.then(f)) } });
    vi.resetModules(); // otro módulo = otra pestaña: no comparte memoria, solo el cerrojo
    const otra = await import("../lib/api");
    s.sesion = false;
    expect(await Promise.all([m.refrescar(), otra.refrescar()])).toEqual([true, true]);
    expect(s.refrescos).toBe(1);
  });
  it("si el refresco ya no vale, avisa que se perdió la sesión", async () => {
    s.sesion = s.refrescoVale = false;
    const perdida = vi.fn();
    m.siSePierdeLaSesion(perdida);
    await expect(m.api("/a")).rejects.toMatchObject({ estado: 401 });
    expect(perdida).toHaveBeenCalledOnce();
  });
  it("un corte de red al refrescar NO saca al usuario", async () => {
    const perdida = vi.fn();
    m.siSePierdeLaSesion(perdida);
    vi.stubGlobal("fetch", vi.fn(async (u: string) => { if (u.endsWith("/auth/yo")) throw new TypeError("red"); return json(401); }));
    await expect(m.api("/a")).rejects.toMatchObject({ estado: 0 });
    expect(perdida).not.toHaveBeenCalled();
  });
  it("una contraseña equivocada no intenta refrescar", async () => {
    await expect(m.api("/auth/entrar", "POST", {})).rejects.toThrow("Correo o contraseña incorrectos.");
    expect(s.refrescos).toBe(0);
  });
});

describe("errores", () => {
  it("muestra tal cual el texto de la API", async () => { await expect(m.api("/malo")).rejects.toThrow("Ese teléfono no es válido"); });
  it("no muestra los errores genéricos en inglés", async () => { await expect(m.api("/roto")).rejects.toThrow("El servidor no responde"); });
});
