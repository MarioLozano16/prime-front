import type { Page, Route } from "@playwright/test";
import type { Actividad, AgenteEstado, AgenteLead, CitaVista, Consulta, Fila, Inteligencia, Mensaje, Propiedad, Pruebas, Reporte, Resumen, Rol } from "../lib/tipos";

/** API interceptada. Los datos de aquí son solo para las pruebas; la app no trae ninguno. */
export const T0 = "2026-12-22T17:00:00Z"; // martes 22, 11:00 en Cuernavaca
export const fila = (x: Partial<Fila> = {}): Fila => ({
  id: 1, clienteId: 1, cliente: "Laura Prueba", telefono: "7770000001", canal: "WHATSAPP", tipo: "COMPRADOR", colega: false, etapa: "NUEVO", etapaEn: "2026-12-22T16:50:00Z", detenido: false,
  reparto: "AVISADO", nivel: "GUARDIA", asesorId: 7, asesor: "Beto Asesor", propiedad: "QA-1 · Casa en Sumiya", zona: "Sumiya", presupuesto: 3500000, formaPago: null, plazo: null,
  llegoEn: "2026-12-22T16:50:00Z", relojEn: "2026-12-22T16:57:00Z", quedan: 7, atendidoEn: null, baja: false, botPausado: false, version: 3, prueba: false, temperatura: null,
  ultimoTexto: "Hola, busco casa", ultimoEn: "2026-12-22T16:51:00Z", ultimoAutor: "CLIENTE", sinResponder: 1, propiedadId: 1, origen: null, origenUrl: null, de21: false, ...x,
});
const men = (id: number, autor: string, texto: string, estado: string | null = null, error: string | null = null) => ({ id, autor, quien: autor === "PERSONA" ? "Gerencia" : null, canal: "WHATSAPP", texto, en: "2026-12-22T16:51:00Z", estado, error });

const turno = (x: Partial<AgenteLead["turnos"][number]> = {}): AgenteLead["turnos"][number] => ({
  id: 1, estado: "HECHO", modelo: "modelo-qa", costoUsd: 0.0123, tokensEntrada: 900, tokensSalida: 80, error: null, creadoEn: "2026-12-22T16:51:00Z", terminadoEn: "2026-12-22T16:51:09Z",
  acciones: [{ id: 1, herramienta: "buscar_propiedades", argumentos: { zona: "Sumiya", presupuesto: 3500000 }, resultado: "1 propiedad: QA-1", ok: true, en: "2026-12-22T16:51:03Z" }, { id: 2, herramienta: "solicitar_visita", argumentos: {}, resultado: "Ese día no hay visitas", ok: false, en: "2026-12-22T16:51:06Z" }], ...x,
});
export { turno };
export const accion = (x: Partial<Actividad> = {}): Actividad => ({ id: 90, en: "2026-12-22T16:35:00Z", herramienta: "solicitar_visita", titulo: "Solicitud de visita registrada", ok: true, resultado: "Quedó por confirmar para las 17:30.", criterio: "La visita pide confirmar cliente, asesor y acceso.", modelo: "gpt-6-luna", duracionMs: 1100, tokensEntrada: 1240, tokensSalida: 180, costoUsd: 0.0004, leadId: 1, cliente: "Laura Prueba", motivoModelo: "Tarea habitual de registro de datos.", ...x });
const cuenta = (total: number, anterior: number, serie: number[]) => ({ total, anterior, serie });
const DIAS = [6, 10, 8, 13, 15, 9, 12, 17, 15, 19, 13, 15, 20, 14], ANTES = [8, 9, 7, 9, 12, 11, 7, 11, 10, 14, 10, 12, 14, 16];
const resumen = (): Resumen => ({ desde: "2026-12-09", hasta: "2026-12-22", zona: "America/Mexico_City", nuevos: cuenta(186, 150, DIAS), contactados: cuenta(148, 128, ANTES), visitas: cuenta(32, 28, [1, 2, 2, 3, 3, 1, 2, 3, 2, 4, 2, 2, 3, 2]), cierres: cuenta(6, 0, [0, 0, 1, 1, 0, 0, 0, 1, 0, 1, 0, 0, 1, 1]), dias: DIAS.map((n, i) => ({ fecha: `2026-12-${String(9 + i).padStart(2, "0")}`, actual: n, anterior: ANTES[i] })) });

export type Pedido = { metodo: string; ruta: string; busca: string; cuerpo: Record<string, unknown> | null; csrf: string | null; tipo: string; crudo: string };
type Respuesta = { estado?: number; cuerpo?: unknown };
export type Mundo = { inteligencia: Inteligencia; consulta: Consulta; resumen: Resumen; propiedades: Propiedad[]; citas: CitaVista[]; hilos: Record<number, Mensaje[]>; saludo: string; bot: boolean; rol: Rol | null; asesorId: number | null; debeCambiar: boolean; primerAdmin: boolean; demo: boolean; esDemo: boolean; leads: Fila[]; agente: AgenteLead; estado: AgenteEstado; pruebas: Pruebas; reportes: Reporte[]; simulados: { autor: string; texto: string }[]; puedeEscribir: boolean; porQueNo: string | null; pedidos: Pedido[]; extra: Record<string, (p: Pedido) => Respuesta> };

export async function montar(page: Page, x: Partial<Mundo> = {}) {
  const w: Mundo = { rol: "ADMIN", asesorId: null, debeCambiar: false, primerAdmin: false, demo: false, esDemo: false, leads: [fila()], simulados: [], resumen: resumen(), hilos: {}, saludo: "-", bot: true,
    propiedades: [{ id: 1, clave: "QA-1", titulo: "Casa en Sumiya", operacion: "VENTA", tipo: "Casa", zona: "Sumiya", precio: 3500000, moneda: "MXN", estado: "ACTIVA", caracteristicas: "Con alberca", fichaUrl: "https://example.com/1", captadorId: 7, actualizadaEn: T0, recamaras: 3, banos: 2.5, superficieM2: 240, fotoUrl: null }],
    citas: [{ cita: { id: 5, leadId: 1, propiedadId: null, asesorId: 7, inicio: "2026-12-22T16:00:00Z", lugar: "Sumiya 12", estado: "CONFIRMADA", reporte: null, okCliente: true, okAsesor: true, okAcceso: true }, cliente: "Laura Prueba", asesor: "Beto Asesor", propiedad: "QA-1 · Casa en Sumiya" }],
    inteligencia: { agente: { estado: "DESCONECTADO", detalle: "WhatsApp todavía no está conectado", modelo: "gpt-6-luna", conversaciones: 12, enVisita: 3, sinAsesor: 1 },
      consumo: { desde: "2026-12-01", hasta: "2026-12-22", moneda: "USD", total: 8.4, hoy: 0.5, topeDia: 2, limite: "OK", topeMes: 20, limiteMes: "OK", porModelo: [{ modelo: "gpt-6-luna", costo: 4, tokensEntrada: 20000000, tokensSalida: 4000000, llamadas: 900 }, { modelo: "gpt-6.2-sol", costo: 4.4, tokensEntrada: 1000000, tokensSalida: 240000, llamadas: 60 }] },
      actividad: [accion(), accion({ id: 89, titulo: "Búsqueda de propiedades", herramienta: "buscar_propiedades", modelo: "gpt-6.2-sol", motivoModelo: "Compara zona, presupuesto e inventario.", en: "2026-12-22T16:32:00Z" }), accion({ id: 88, titulo: "Consulta de ubicación", herramienta: "consultar_propiedad", ok: false, en: "2026-12-22T16:28:00Z" })] },
    consulta: { texto: "Le recomiendo empezar por estos pendientes de hoy.", origen: "SISTEMA", modelo: null, propuesta: null, registros: [{ tipo: "LEAD", id: 1, leadId: 1, titulo: "1 prospecto sin asesor", detalle: "Laura Prueba" }, { tipo: "CITA", id: 5, leadId: 1, titulo: "Laura Prueba · 10:00", detalle: "Sumiya · Por confirmar" }] },
    agente: { resumen: "Busca casa en Sumiya. Le urge mudarse.", temperatura: "CALIENTE", turnos: [turno()], seguimientos: [{ id: 1, paraEl: "2026-12-23T16:00:00Z", nota: "Preguntar por su crédito", estado: "PENDIENTE", autor: "IA" }] },
    estado: { listo: true, faltan: [], modelo: "modelo-qa", gastoHoy: 0.5, topeDia: 5, turnosHoy: 12, respaldosHoy: 1, fallosHoy: 0, ultimoError: null },
    pruebas: { preparado: true, conversaciones: [] },
    reportes: [{ id: 1, tipo: "NOCHE", desde: "2026-12-21T06:00:00Z", hasta: "2026-12-22T02:00:00Z", cifras: { llegaron: 8, sin_atender: 2 }, texto: "Fue un día tranquilo.", conIa: true, en: "2026-12-22T02:00:00Z" }], puedeEscribir: true, porQueNo: null, pedidos: [], extra: {}, ...x };
  await page.clock.install({ time: new Date(T0) });
  const yo = () => ({ id: 1, nombre: "Persona QA", correo: "qa@example.com", rol: w.rol, asesorId: w.asesorId, debeCambiar: w.debeCambiar, demo: w.esDemo });
  const detalle = (l: Fila) => ({
    lead: l, puedeEscribir: w.puedeEscribir, porQueNo: w.porQueNo,
    mensajes: w.hilos[l.id] ?? [men(1, "CLIENTE", "Hola <img src=x onerror=alert(1)> busco casa"), men(2, "BOT", "Con gusto le ayudamos", "LEIDA"), men(3, "BOT", "Mensaje sin canal", "SIN_CANAL"), men(4, "PERSONA", "Mensaje fallido", "FALLIDA", "Número inválido"), ...w.simulados.map((m, i) => men(10 + i, m.autor, m.texto, m.autor === "BOT" ? "SIMULADA" : null))],
    historia: [{ id: 1, leadId: l.id, asesorId: 7, tipo: "ASIGNADO", detalle: "GUARDIA · Beto Asesor", autor: "sistema", en: "2026-12-22T16:51:00Z" }, { id: 2, leadId: l.id, asesorId: 7, tipo: "NOTA", detalle: "Prefiere llamadas por la tarde", autor: "Gerencia", en: "2026-12-22T16:55:00Z" }],
    citas: w.citas.filter((c) => c.cita.leadId === l.id).map((c) => c.cita),
  });
  const asesores = [{ id: 7, nombre: "Beto Asesor", telefono: "7770000007", correo: null, estado: "ACTIVO", recibe: true, recibidosHoy: 2, abiertos: 3, faltas: [{ id: 9, asesorId: 7, leadId: 1, fecha: "2026-12-22", en: "2026-12-22T15:30:00Z", cuenta: true, motivo: "No aceptó a tiempo" }] }, { id: 8, nombre: "Ceci Asesora", telefono: null, correo: null, estado: "PAUSA", recibe: true, recibidosHoy: 0, abiertos: 0, faltas: [] }];
  const get: Record<string, () => unknown> = {
    ...Object.fromEntries(w.leads.map((l) => [`/leads/${l.id}/relaciones`, () => ({ en21: true, asesora_prospecto: "Beto Asesor", medio: "WhatsApp", entro: T0, movimiento: T0, es_cliente: true, cliente_desde: "2026-03-01T17:00:00Z", asesoras_cliente: ["Caro Clienta"], captadora: "Dora Captadora", propiedad_estado: "ACTIVA", contesto: null, otras: [] })])),
    "/leads": () => w.leads, "/asesores": () => asesores,
    "/tablero": () => ({ llegaron: w.leads.length, atendidos: 0, esperan: w.leads.length, minutos: null, abierto: true, whatsapp: false, bot: w.bot,
      etapas: ["NUEVO", "CONTACTADO", "CALIFICADO", "VISITA", "PROPUESTA", "NEGOCIACION", "GANADO", "PERDIDO", "OTRO"].map((e) => ({ etapa: e, total: w.leads.filter((l) => l.etapa === e).length, detenidos: 0 })),
      alertas: w.leads.length ? [{ id: 3, leadId: 1, asesorId: 7, tipo: "AVISO_NO_SALE", texto: "El aviso a Beto Asesor no ha salido", urgente: true, en: "2026-12-22T16:58:00Z" }] : [] }),
    "/coincidencias/pendientes": () => ({ porRevisar: 9, clientes: 4, propiedades: 3, calculadoEn: T0 }),
    "/integraciones/frescura": () => [{ tipo: "Property", bien: T0, vieja: false }],
    "/calidad/resumen": () => ({ alta: 2, media: 5, baja: 4, en_revision: 1, categorias: [], revision: { en: T0, quien: "Salvia", nuevas: 11, cerradas: 0, sin_revisar: null } }),
    "/guardias/cobertura": () => ({ dias: [{ fecha: "2026-12-22", cerrado: false, inicio: "09:00:00", fin: "17:45:00", turnos: 1, personas: 1, huecos: [], avisos: [] }], proximos: [7, 15, 30].map((dias) => ({ dias, abiertos: dias, completos: 1, incompletos: 0, vacios: dias - 1 })), ultima: "2026-12-22" }),
    "/guardias": () => [{ id: 1, asesorId: 7, fecha: "2026-12-22", inicio: "09:00:00", fin: "17:45:00" }],
    "/propiedades": () => w.propiedades,
    "/citas": () => w.citas, "/resumen": () => w.resumen, "/inteligencia": () => w.inteligencia, "/inteligencia/actividad": () => w.inteligencia.actividad,
    "/agente/estado": () => w.estado, "/pruebas": () => w.pruebas, "/reportes": () => w.reportes, "/reportes/envios": () => w.reportes.map((r) => ({ reporteId: r.id, telefono: "••0001", tipo: "TEXTO", estado: "FALLIDA", error: "Meta respondió 400", en: T0 })),
    "/ajustes": () => [{ clave: "ia_tope_dia_usd", valor: "5", nota: "Gasto máximo de IA al día, en dólares" }, { clave: "bot_activo", valor: w.bot ? "si" : "no", nota: "El bot contesta a los clientes: si o no" }, { clave: "saludo", valor: w.saludo, nota: "Saludo" }, { clave: "guardia_minutos", valor: "10", nota: "Minutos de la guardia" }],
    "/integraciones/estado": () => ({ piezas: [{ nombre: "Base de datos", estado: "CONECTADO", detalle: "Ocupa 40 MB", bien: T0, falla: null, registros: null, duracionMs: 3, reintentos: null, accion: null }, { nombre: "21Online: prospectos", estado: "ATENCION", detalle: "En la última lectura faltaron 15: siguen vigentes hasta comprobarlo", bien: T0, falla: null, registros: 40, duracionMs: 4200, reintentos: null, accion: "Esperar la siguiente lectura; si se repite, revisar en 21Online", lectura: { completa: T0, recibidos: 40, nuevos: 1, cambiados: 2, iguales: 37, retirados: 0, rechazados: 0, pendientes: 15 } }, { nombre: "WhatsApp propio de Salvia", estado: "APAGADO", detalle: "Apagado a propósito", bien: null, falla: null, registros: null, duracionMs: null, reintentos: null, accion: null }],
      sucesos: [{ tipo: "Prospectos", que: "SOSPECHA", detalle: "Faltaron 15 de 40 en una lectura", en: T0 }], consumo21: { mes: "2026-12-01", hoy: 500, van: 1100, tope: 100000, restante: 98900, porciento: 1, alCierre: null, nivel: "BIEN", politica: "NORMAL", promedio: 480, reinicio: "2027-01-01", pausa: null, recursos: [{ recurso: "Lead", lecturas: 900, fallidas: 1, reintentos: 0 }, { recurso: "PASE", lecturas: 40, fallidas: 0, reintentos: 0 }], dias: [] }, ia: { hoy: 0.1, topeDia: 5, mes: 1.2, topeMes: 20, alCierre: 1.7, usos: [{ uso: "reporte", llamadas: 3, costo: 0.02 }] } }),
    "/integraciones": () => ({ whatsapp: { listo: false, faltan: ["WHATSAPP_ACCESS_TOKEN", "META_APP_SECRET"], soloNumeros: 0 }, redes: { listo: false, responde: false, faltan: ["META_PAGINA_TOKEN"] }, openai: { listo: false, faltan: ["OPENAI_API_KEY"] }, c21: { listo: false, faltan: ["C21_API_KEY"], ultima: { fuente: "EXCEL", cuando: new Date().toISOString(), resultado: "" }, espejo: [{ tipo: "Property", total: 131, leido: T0, falla: null }, { tipo: "Lead", total: 0, leido: null, falla: "Falta el permiso en 21Online" }], aplicado: {} } }),
    "/prompts": () => [{ id: 1, clave: "AGENTE", version: 1, contenido: "Lees un mensaje.", publicado: true, autor: "sistema", en: T0 }],
    "/usuarios": () => [{ id: 1, correo: "qa@example.com", nombre: "Persona QA", rol: "ADMIN", asesorId: null, activo: true, debeCambiar: false, bloqueadoHasta: null }],
    "/auditoria": () => [{ id: 1, quien: "Persona QA", accion: "PRIMER_ADMIN", objeto: "usuario", detalle: "", en: T0 }],
  };
  const dar = (r: Route, estado: number, cuerpo?: unknown) => r.fulfill({ status: estado, contentType: "application/json", body: cuerpo === undefined ? "" : JSON.stringify(cuerpo) });

  await page.route("**/api/v1/**", async (r) => {
    const q = r.request(), ruta = new URL(q.url()).pathname.replace("/api/v1", ""), metodo = q.method();
    const p: Pedido = { metodo, ruta, busca: new URL(q.url()).search, tipo: q.headers()["content-type"] ?? "", crudo: q.postDataBuffer()?.toString("latin1") ?? "", cuerpo: q.headers()["content-type"]?.startsWith("multipart/") ? null : q.postDataJSON(), csrf: q.headers()["x-xsrf-token"] ?? null };
    w.pedidos.push(p);
    const propio = w.extra[`${metodo} ${ruta}`];
    if (propio) { const x = propio(p); return dar(r, x.estado ?? 200, x.cuerpo); }
    if (ruta === "/auth/inicio") {
      await page.context().addCookies([{ name: "XSRF-TOKEN", value: "ficha-csrf", url: new URL(q.url()).origin }]);
      return dar(r, 200, { primerAdmin: w.primerAdmin, demo: w.demo });
    }
    if (ruta === "/auth/refrescar") return dar(r, 401);
    if (ruta === "/auth/entrar" || ruta === "/auth/primer-admin") { w.rol ??= "ADMIN"; return dar(r, 200, yo()); }
    if (ruta === "/auth/demo") { w.rol = p.cuerpo?.rol as Rol; w.esDemo = true; w.asesorId = w.rol === "ASESOR" ? 7 : null; return dar(r, 200, yo()); }
    if (!w.rol) return dar(r, 401);
    if (ruta === "/auth/yo") return dar(r, 200, yo());
    if (ruta === "/auth/clave") { w.debeCambiar = false; return dar(r, 200, yo()); }
    if (ruta === "/en-vivo/pase") return dar(r, 200, { pase: "p" });
    if (ruta === "/inteligencia/consultas") return w.esDemo && !p.cuerpo?.tema ? dar(r, 400, { error: "En la demostración la IA está bloqueada para no gastar créditos." }) : dar(r, 200, w.consulta);
    if (metodo !== "GET") return dar(r, 200);
    if (/^\/leads\/\d+\/coincidencias$/.test(ruta)) return dar(r, 200, { busca: null, preguntar: [], preferencia: null, vigencia: null, total: 0, porRevisar: 0, cumplen: [], casi: [] });
    if (/^\/propiedades\/\d+\/coincidencias$/.test(ruta)) return dar(r, 200, { total: 0, porRevisar: 0, antiguas: 0, cumplen: [], casi: [] });
    if (/^\/propiedades\/\d+\/detalle$/.test(ruta)) return dar(r, 200, { precios: [], registroDesde: T0, de21: false, leida: null, parecidas: [] });
    if (/^\/leads\/\d+\/agente$/.test(ruta)) return dar(r, 200, w.agente);
    const l = /^\/leads\/(\d+)$/.exec(ruta);
    if (l) { const f = w.leads.find((y) => y.id === Number(l[1])); return f ? dar(r, 200, detalle(f)) : dar(r, 400, { error: "Ese cliente no existe" }); }
    return get[ruta] ? dar(r, 200, get[ruta]()) : dar(r, 404);
  });
  const sockets: { send: (m: string) => void }[] = [];
  await page.routeWebSocket(/\/ws\?pase=/, (s) => { sockets.push(s); });
  const ordenes = (ruta: string) => w.pedidos.filter((p) => p.metodo !== "GET" && p.ruta === ruta);
  return { w, sockets, ordenes };
}
