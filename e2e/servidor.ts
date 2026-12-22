import type { Page, Route } from "@playwright/test";
import type { Fila, Rol } from "../lib/tipos";

/** API interceptada. Los datos de aquí son solo para las pruebas; la app no trae ninguno. */
export const T0 = "2026-12-22T17:00:00Z"; // martes 22, 11:00 en Cuernavaca
export const fila = (x: Partial<Fila> = {}): Fila => ({
  id: 1, clienteId: 1, cliente: "Laura Prueba", telefono: "7770000001", canal: "WHATSAPP", tipo: "COMPRADOR", colega: false, etapa: "NUEVO", etapaEn: "2026-12-22T16:50:00Z", detenido: false,
  reparto: "AVISADO", nivel: "GUARDIA", asesorId: 7, asesor: "Beto Asesor", propiedad: "QA-1 · Casa en Sumiya", zona: "Sumiya", presupuesto: 3500000, formaPago: null, plazo: null,
  llegoEn: "2026-12-22T16:50:00Z", relojEn: "2026-12-22T16:57:00Z", quedan: 7, atendidoEn: null, baja: false, botPausado: false, version: 3, ...x,
});
const men = (id: number, autor: string, texto: string, estado: string | null = null, error: string | null = null) => ({ id, autor, quien: autor === "PERSONA" ? "Gerencia" : null, canal: "WHATSAPP", texto, en: "2026-12-22T16:51:00Z", estado, error });

export type Pedido = { metodo: string; ruta: string; cuerpo: Record<string, unknown> | null; csrf: string | null };
type Respuesta = { estado?: number; cuerpo?: unknown };
export type Mundo = { rol: Rol | null; asesorId: number | null; debeCambiar: boolean; primerAdmin: boolean; leads: Fila[]; puedeEscribir: boolean; porQueNo: string | null; pedidos: Pedido[]; extra: Record<string, (p: Pedido) => Respuesta> };

export async function montar(page: Page, x: Partial<Mundo> = {}) {
  const w: Mundo = { rol: "ADMIN", asesorId: null, debeCambiar: false, primerAdmin: false, leads: [fila()], puedeEscribir: true, porQueNo: null, pedidos: [], extra: {}, ...x };
  await page.clock.install({ time: new Date(T0) });
  const yo = () => ({ id: 1, nombre: "Persona QA", correo: "qa@example.com", rol: w.rol, asesorId: w.asesorId, debeCambiar: w.debeCambiar });
  const detalle = (l: Fila) => ({
    lead: l, puedeEscribir: w.puedeEscribir, porQueNo: w.porQueNo,
    mensajes: [men(1, "CLIENTE", "Hola <img src=x onerror=alert(1)> busco casa"), men(2, "BOT", "Con gusto le ayudamos", "LEIDA"), men(3, "BOT", "Mensaje sin canal", "SIN_CANAL"), men(4, "PERSONA", "Mensaje fallido", "FALLIDA", "Número inválido")],
    historia: [{ id: 1, leadId: l.id, asesorId: 7, tipo: "ASIGNADO", detalle: "GUARDIA · Beto Asesor", autor: "sistema", en: "2026-12-22T16:51:00Z" }, { id: 2, leadId: l.id, asesorId: 7, tipo: "NOTA", detalle: "Prefiere llamadas por la tarde", autor: "Gerencia", en: "2026-12-22T16:55:00Z" }],
    citas: [cita],
  });
  const cita = { id: 5, leadId: 1, propiedadId: null, asesorId: 7, inicio: "2026-12-22T16:00:00Z", lugar: "Sumiya 12", estado: "CONFIRMADA", reporte: null, okCliente: true, okAsesor: true, okAcceso: true };
  const asesores = [{ id: 7, nombre: "Beto Asesor", telefono: "7770000007", correo: null, estado: "ACTIVO", recibe: true, recibidosHoy: 2, abiertos: 3, faltas: [{ id: 9, asesorId: 7, leadId: 1, fecha: "2026-12-22", en: "2026-12-22T15:30:00Z", cuenta: true, motivo: "No aceptó a tiempo" }] }, { id: 8, nombre: "Ceci Asesora", telefono: null, correo: null, estado: "PAUSA", recibe: true, recibidosHoy: 0, abiertos: 0, faltas: [] }];
  const get: Record<string, () => unknown> = {
    "/leads": () => w.leads, "/asesores": () => asesores,
    "/tablero": () => ({ llegaron: w.leads.length, atendidos: 0, esperan: w.leads.length, minutos: null, abierto: true, whatsapp: false, bot: true,
      etapas: ["NUEVO", "CONTACTADO", "CALIFICADO", "VISITA", "PROPUESTA", "NEGOCIACION", "GANADO", "PERDIDO", "OTRO"].map((e) => ({ etapa: e, total: w.leads.filter((l) => l.etapa === e).length, detenidos: 0 })),
      alertas: w.leads.length ? [{ id: 3, leadId: 1, asesorId: 7, tipo: "AVISO_NO_SALE", texto: "El aviso a Beto Asesor no ha salido", urgente: true, en: "2026-12-22T16:58:00Z" }] : [] }),
    "/guardias": () => [{ id: 1, asesorId: 7, fecha: "2026-12-22", inicio: "09:00:00", fin: "17:45:00" }],
    "/propiedades": () => [{ id: 1, clave: "QA-1", titulo: "Casa en Sumiya", operacion: "VENTA", tipo: "Casa", zona: "Sumiya", precio: 3500000, moneda: "MXN", estado: "ACTIVA", caracteristicas: "3 recámaras", fichaUrl: "https://example.com/1", captadorId: 7, actualizadaEn: T0 }],
    "/citas": () => [{ cita, cliente: "Laura Prueba", asesor: "Beto Asesor", propiedad: "QA-1 · Casa en Sumiya" }],
    "/ajustes": () => [{ clave: "bot_activo", valor: "no", nota: "El bot contesta a los clientes: si o no" }, { clave: "guardia_minutos", valor: "10", nota: "Minutos de la guardia" }],
    "/integraciones": () => ({ whatsapp: { listo: false, faltan: ["WHATSAPP_ACCESS_TOKEN", "META_APP_SECRET"], soloNumeros: 0 }, openai: { listo: false } }),
    "/prompts": () => [{ id: 1, clave: "GENERAL", version: 1, contenido: "Lees un mensaje.", publicado: true, autor: "sistema", en: T0 }],
    "/usuarios": () => [{ id: 1, correo: "qa@example.com", nombre: "Persona QA", rol: "ADMIN", asesorId: null, activo: true, debeCambiar: false, bloqueadoHasta: null }],
    "/auditoria": () => [{ id: 1, quien: "Persona QA", accion: "PRIMER_ADMIN", objeto: "usuario", detalle: "", en: T0 }],
  };
  const dar = (r: Route, estado: number, cuerpo?: unknown) => r.fulfill({ status: estado, contentType: "application/json", body: cuerpo === undefined ? "" : JSON.stringify(cuerpo) });

  await page.route("**/api/v1/**", async (r) => {
    const q = r.request(), ruta = new URL(q.url()).pathname.replace("/api/v1", ""), metodo = q.method();
    const p: Pedido = { metodo, ruta, cuerpo: q.postDataJSON(), csrf: q.headers()["x-xsrf-token"] ?? null };
    w.pedidos.push(p);
    const propio = w.extra[`${metodo} ${ruta}`];
    if (propio) { const x = propio(p); return dar(r, x.estado ?? 200, x.cuerpo); }
    if (ruta === "/auth/inicio") {
      await page.context().addCookies([{ name: "XSRF-TOKEN", value: "ficha-csrf", url: new URL(q.url()).origin }]);
      return dar(r, 200, { primerAdmin: w.primerAdmin });
    }
    if (ruta === "/auth/refrescar") return dar(r, 401);
    if (ruta === "/auth/entrar" || ruta === "/auth/primer-admin") { w.rol ??= "ADMIN"; return dar(r, 200, yo()); }
    if (!w.rol) return dar(r, 401);
    if (ruta === "/auth/yo") return dar(r, 200, yo());
    if (ruta === "/auth/clave") { w.debeCambiar = false; return dar(r, 200, yo()); }
    if (ruta === "/en-vivo/pase") return dar(r, 200, { pase: "p" });
    if (metodo !== "GET") return dar(r, 200);
    const l = /^\/leads\/(\d+)$/.exec(ruta);
    if (l) { const f = w.leads.find((y) => y.id === Number(l[1])); return f ? dar(r, 200, detalle(f)) : dar(r, 400, { error: "Ese cliente no existe" }); }
    return get[ruta] ? dar(r, 200, get[ruta]()) : dar(r, 404);
  });
  const sockets: { send: (m: string) => void }[] = [];
  await page.routeWebSocket(/\/ws\?pase=/, (s) => { sockets.push(s); });
  const ordenes = (ruta: string) => w.pedidos.filter((p) => p.metodo !== "GET" && p.ruta === ruta);
  return { w, sockets, ordenes };
}
