import { expect, test } from "@playwright/test";
import { montar, T0 } from "./servidor";

const PERMISOS = [{ clave: "inventario.publicadas", grupo: "Inventario", nombre: "Propiedades publicadas", nota: null }, { clave: "inventario.precios", grupo: "Inventario", nombre: "Precios", nota: null }, { clave: "documentos.generales", grupo: "Documentación", nombre: "Manuales generales", nota: null }];
const ROLES = [{ rol: "ADMINISTRADOR", nombre: "Administrador", permisos: ["*"], limiteDia: 200, limiteMes: 3000, presupuestoMesUsd: 5, propio: false }, { rol: "PROPIO_1", nombre: "Becarios", permisos: ["documentos.generales"], limiteDia: null, limiteMes: null, presupuestoMesUsd: null, propio: true }, { rol: "ASESOR", nombre: "Asesor", permisos: ["inventario.publicadas", "inventario.precios"], limiteDia: 40, limiteMes: 600, presupuestoMesUsd: 0.75, propio: false }];
const acceso = (x = {}) => ({ id: 4, nombre: "Rosa", apellidos: "Prueba", telefono: "+527770000004", correo: null, puesto: "Asesora", departamento: null, oficina: null, usuarioId: null, asesorId: 7, rol: "ASESOR", permisos: {}, estado: "ACTIVO", inicia: null, vence: null, desdeHora: null, hastaHora: null, dias: [1, 2, 3, 4, 5], limiteDia: null, limiteMes: null, presupuestoMesUsd: null, prueba: true, notas: "", ...x });
const mensaje = (id: number, autor: string, texto: string, x = {}) => ({ id, autor, texto, via: autor === "PERSONA" ? null : "REGLAS", modelo: null, entrada: 0, salida: 0, costo: 0, ms: 12, trazas: autor === "PERSONA" ? [] : [{ herramienta: "obtener_enlace_publico", argumentos: { clave: "900101" }, ok: true, resultado: "un enlace", ms: 3 }], en: T0, envio: null, error: null, ...x });
const RESUMEN = { estado: "APAGADO", estadoPedido: "APAGADO", encendido: false, envia: false, enviosPermitidos: false, pruebasFijas: true, faltan: ["INTERNAL_ASSISTANT_ENABLED", "INTERNAL_ASSISTANT_PHONE_NUMBER_ID"], accesos: [{ estado: "ACTIVO", total: 1 }], instruccion: 1, documentos: 0, mensajesHoy: 0, personasHoy: 0, sinIaHoy: 0, desconocidosHoy: 2, bloqueadosHoy: 0, fallasHoy: 0, retenidos: 0, enviosFallidos: 0, enviadosHoy: 0, inventario: T0, gastoHoy: 0, topeDia: 0.5, gastoMes: 0.2, topeMes: 5, mensajesMes: 12, rechazadosMes: 3, ultimaActividad: T0, compartido: true, numero: "+52 ••• ••• 0000", meta: "LISTO", openai: null, herramientasActivas: 36, herramientas: 37, solicitudes: 1, prospectos: T0 };
const SOLICITUD = { id: 7, persona: "Rosa Prueba", tipo: "SALIDA", detalle: "Necesito salir a comer", paraEl: null, venceEn: null, estado: "PENDIENTE", nota: null, quien: null, resueltaEn: null, creadaEn: T0 };
const DOC = { id: 2, titulo: "Manual de citas", categoria: "PROCEDIMIENTO", contenido: "# Uno\nTexto", permiso: "documentos.generales", estado: "BORRADOR", version: 1, desde: null, hasta: null, fuente: "", prioridad: 0, autor: "Persona QA", aprobo: null, en: T0 };

async function panel(page: Parameters<typeof montar>[0], x: Parameters<typeof montar>[1] = {}) {
  const m = await montar(page, x), si = (r: string, cuerpo: unknown) => { m.w.extra[`GET /asistente${r}`] = () => ({ cuerpo }); };
  si("", RESUMEN); si("/accesos", [{ acceso: acceso(), impide: null, efectivos: ["inventario.publicadas", "inventario.precios"], mensajesMes: 12, costoMes: 0.03, ultimo: T0, autorizo: "Persona QA", autorizadoEn: T0 }]); si("/permisos", { permisos: PERMISOS, roles: ROLES }); si("/config", [{ clave: "modelo", valor: "AUTO", nota: "Modelo de IA" }, { clave: "presupuesto_dia_usd", valor: "0.50", nota: "Gasto máximo al día" }]);
  si("/instrucciones", [{ id: 9, clave: "INTERNO", version: 2, contenido: "Borrador nuevo", publicado: false, autor: "QA", en: T0 }, { id: 8, clave: "INTERNO", version: 1, contenido: "Eres Salvia.", publicado: true, autor: "sistema", en: T0 }]); si("/herramientas", [{ nombre: "buscar_propiedades", que: "Busca en el inventario.", permisos: ["Propiedades publicadas"], activa: true }]);
  si("/conocimiento", [DOC]); si("/conversaciones", [{ id: 4, nombre: "Rosa Prueba", mensajes: 3, ultimo: T0 }]); si("/conversaciones/4", [mensaje(1, "PERSONA", "Dame el enlace"), mensaje(2, "ASISTENTE", "Aquí <img src=x onerror=alert(1)>", { envio: "LEIDO" })]); si("/simulador", []); si("/solicitudes", [SOLICITUD]); si("/simulador/herramientas", ["Busca en el inventario."]); si("/accesos/4/historial", [{ quien: "Persona QA", accion: "ASISTENTE_CAMBIO", detalle: "Rol Marketing → Asesor", en: T0 }]);
  si("/estadisticas", { desde: "2026-11-23", mensajes: 12, personas: 1, porReglas: 8, porIa: 4, sinIa: 0, msPromedio: 1500, porDia: [{ dia: "2026-12-22", total: 12 }], herramientas: [{ nombre: "buscar_propiedades", total: 5, fallas: 1 }], bloqueos: [{ motivo: "DESCONOCIDO", total: 2 }] }); si("/costos", { gastoHoy: 0, topeDia: 0.5, gastoMes: 0.2, topeMes: 5, porPersona: [{ nombre: "Rosa Prueba", mensajes: 12, entrada: 1000, salida: 100, costo: 0.2 }], porModelo: [] }); si("/auditoria", [{ id: 1, quien: "Persona QA", accion: "ASISTENTE_ALTA", objeto: "Rosa", detalle: "Rol Asesor", en: T0 }]);
  return m;
}

test("asistente interno: apagado, dice qué falta y pide confirmar antes de cambiar", async ({ page }) => {
  const { ordenes } = await panel(page);
  await page.goto("/inteligencia/asistente");
  await expect(page.getByText("INTERNAL_ASSISTANT_PHONE_NUMBER_ID")).toBeVisible();
  await page.getByRole("button", { name: "Modo de pruebas" }).click();
  expect(ordenes("/asistente/estado")).toHaveLength(0);
  await page.getByRole("dialog").getByRole("button", { name: "Sí, continuar" }).click();
  await expect.poll(() => ordenes("/asistente/estado")[0]?.cuerpo).toEqual({ estado: "PRUEBAS" });
  await page.getByRole("button", { name: "Permitir envíos" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Sí, continuar" }).click();
  await expect.poll(() => ordenes("/asistente/envios")[0]?.cuerpo).toEqual({ envia: true });
});

test("asistente interno: solo lo ve Dirección", async ({ page }) => {
  const { w } = await panel(page, { rol: "OFICINA" });
  await page.goto("/inteligencia/asistente");
  await expect(page.getByText("No tiene permiso para ver esta página.")).toBeVisible();
  expect(w.pedidos.some((p) => p.ruta.startsWith("/asistente"))).toBe(false);
});

test("asistente interno: dar acceso con una excepción al rol, y suspender", async ({ page }) => {
  const { ordenes } = await panel(page);
  await page.goto("/inteligencia/asistente?ver=accesos");
  await page.getByRole("button", { name: "Suspender a Rosa Prueba" }).click();
  await expect.poll(() => ordenes("/asistente/accesos/4/estado")[0]?.cuerpo).toEqual({ estado: "SUSPENDIDO" });
  await page.getByRole("button", { name: "Dar acceso" }).click();
  const d = page.getByRole("dialog");
  await d.getByLabel("Nombre").fill("Luis"); await d.getByLabel("WhatsApp").fill("777 000 0005"); await d.getByLabel("Sáb").uncheck(); await d.getByLabel("Dom").uncheck();
  await d.getByText(/Permisos de esta persona \(2 de 3\)/).click();
  await d.getByLabel("Precios").selectOption("no");
  await expect(d.getByText(/Permisos de esta persona \(1 de 3\)/)).toBeVisible();
  await d.getByRole("button", { name: "Guardar" }).click();
  await expect.poll(() => ordenes("/asistente/accesos")[0]?.cuerpo).toMatchObject({ nombre: "Luis", telefono: "777 000 0005", rol: "ASESOR", permisos: { "inventario.precios": false }, estado: "PENDIENTE", dias: [1, 2, 3, 4, 5], prueba: false, limiteDia: null });
});

test("asistente interno: el simulador usa ejemplos y enseña qué hizo", async ({ page }) => {
  const { w, ordenes } = await panel(page);
  w.extra["POST /asistente/simulador"] = () => { w.extra["GET /asistente/simulador"] = () => ({ cuerpo: [mensaje(1, "PERSONA", "hola"), mensaje(2, "ASISTENTE", "🔗 *Casa* https://ejemplo.invalid/900101")] }); return { cuerpo: { permisos: ["inventario.publicadas"], enviado: false } }; };
  await page.goto("/inteligencia/asistente?ver=simulador");
  await expect(page.getByText("Datos de ejemplo · Nada sale por WhatsApp")).toBeVisible();
  await page.getByLabel("Mensaje de prueba").fill("Dame el enlace de la 900101");
  await page.getByRole("button", { name: "Enviar", exact: true }).click();
  await expect(page.getByRole("link", { name: "https://ejemplo.invalid/900101" })).toBeVisible();
  await expect(page.getByText("obtener_enlace_publico")).toBeVisible();
  expect(ordenes("/asistente/simulador")[0].cuerpo).toMatchObject({ rol: "ASESOR", reales: false });
});

test("asistente interno: un documento se aprueba antes de publicarse y las instrucciones se confirman", async ({ page }) => {
  const { ordenes } = await panel(page);
  await page.goto("/inteligencia/asistente?ver=conocimiento");
  await expect(page.getByRole("button", { name: "Publicar", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Aprobar" }).click();
  await expect.poll(() => ordenes("/asistente/conocimiento/2/estado")[0]?.cuerpo).toEqual({ estado: "APROBADO" });
  await page.goto("/inteligencia/asistente?ver=instrucciones");
  await page.getByLabel("Versión").selectOption("9");
  await page.getByRole("button", { name: "Publicar", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Sí, publicar" }).click();
  await expect.poll(() => ordenes("/prompts/9/publicar").length).toBe(1);
});

test("asistente interno: una solicitud se atiende o se rechaza con motivo; no promete cambiar 21Online", async ({ page }) => {
  const { ordenes } = await panel(page);
  await page.goto("/inteligencia/asistente?ver=solicitudes");
  await page.getByRole("button", { name: "Rechazar la 7" }).click();
  const d = page.getByRole("dialog"); await d.getByLabel("Por qué no procede").fill("Ya hay guardia"); await d.getByRole("button", { name: "Guardar" }).click();
  await expect.poll(() => ordenes("/asistente/solicitudes/7")[0]?.cuerpo).toEqual({ atendida: false, nota: "Ya hay guardia" });
  await page.getByRole("button", { name: "Marcar atendida la 7" }).click();
  await expect(d.getByText("Salvia no hace el cambio")).toBeVisible();
});

test("asistente interno: historial de una persona, comparar y crear roles", async ({ page }) => {
  const { w, ordenes } = await panel(page); w.extra["POST /asistente/roles"] = () => ({ cuerpo: { rol: "PROPIO_1" } });
  await page.goto("/inteligencia/asistente?ver=accesos");
  await page.getByRole("button", { name: "Historial de Rosa Prueba" }).click();
  await expect(page.getByText("Rol Marketing → Asesor")).toBeVisible();
  await page.goto("/inteligencia/asistente?ver=roles");
  await page.getByLabel("Comparar con").selectOption("PROPIO_1");
  await expect(page.getByText("Propiedades publicadas, Precios")).toBeVisible();
  await page.getByRole("button", { name: "Crear rol" }).click();
  const d = page.getByRole("dialog"); await d.getByLabel("Nombre del rol").fill("Becarios"); await d.getByLabel("Empieza como").selectOption("ASESOR"); await d.getByRole("button", { name: "Crear" }).click();
  await expect.poll(() => ordenes("/asistente/roles")[0]?.cuerpo).toEqual({ nombre: "Becarios", como: "ASESOR" });
  await expect(page.getByRole("button", { name: "Quitar este rol" })).toBeVisible();
});

test("asistente interno: un archivo llena el formulario y no se guarda solo", async ({ page }) => {
  const { w, ordenes } = await panel(page); w.extra["POST /asistente/conocimiento/archivo"] = () => ({ cuerpo: { titulo: "Guía", fuente: "Guía.docx", contenido: "# Citas\nTexto leído" } });
  await page.goto("/inteligencia/asistente?ver=conocimiento");
  await page.getByRole("button", { name: "Agregar documento" }).click();
  const d = page.getByRole("dialog"); await d.getByLabel("Llenar desde un archivo").setInputFiles({ name: "Guía.docx", mimeType: "application/octet-stream", buffer: Buffer.from("x") }); await d.getByRole("button", { name: "Leer archivo" }).click();
  await expect(d.getByLabel("Contenido")).toHaveValue("# Citas\nTexto leído"); expect(ordenes("/asistente/conocimiento")).toHaveLength(0);
  await d.getByLabel("Prioridad").fill("3"); await d.getByRole("button", { name: "Guardar borrador" }).click();
  await expect.poll(() => ordenes("/asistente/conocimiento")[0]?.cuerpo).toMatchObject({ titulo: "Guía", fuente: "Guía.docx", contenido: "# Citas\nTexto leído", prioridad: 3 });
});

test("asistente interno: todas las pestañas abren sin errores y caben en el teléfono", async ({ page }) => {
  const errores: string[] = []; page.on("pageerror", (e) => errores.push(e.message));
  await panel(page); await page.setViewportSize({ width: 360, height: 740 });
  for (const [id, texto] of [["resumen", "Preparación"], ["solicitudes", "Necesito salir a comer"], ["accesos", "Rosa Prueba"], ["roles", "Guardar rol"], ["configuracion", "Gasto máximo al día"], ["instrucciones", "Eres Salvia."], ["herramientas", "buscar propiedades"], ["conocimiento", "Manual de citas"], ["conversaciones", "Son conversaciones del equipo"], ["simulador", "Quién pregunta"], ["estadisticas", "No atendidos"], ["costos", "Por modelo"], ["auditoria", "Rol Asesor"]]) {
    await page.goto(`/inteligencia/asistente?ver=${id}`);
    await expect(page.getByText(texto).first(), id).toBeVisible();
    if (id === "conversaciones") { await page.getByRole("combobox", { name: /^Persona/ }).selectOption("4"); await expect(page.getByText("onerror=alert(1)")).toBeVisible(); }
    expect(await page.evaluate(() => document.documentElement.scrollWidth), id).toBeLessThanOrEqual(360);
  }
  expect(errores).toEqual([]);
});
