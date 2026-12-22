import { expect, test } from "@playwright/test";
import { fila, montar, turno } from "./servidor";

test("entrar: muestra el error de la API y luego pasa", async ({ page }) => {
  const { w, ordenes } = await montar(page, { rol: null });
  w.extra["POST /auth/entrar"] = () => ({ estado: 401, cuerpo: { error: "Correo o contraseña incorrectos. Tras 6 intentos se bloquea 15 minutos." } });
  await page.goto("/");
  await page.getByLabel("Correo").fill("qa@example.com");
  await page.getByLabel("Contraseña").fill("una clave");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Tras 6 intentos" })).toBeVisible();
  delete w.extra["POST /auth/entrar"];
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("heading", { name: "Hoy", exact: true })).toBeVisible();
  expect(ordenes("/auth/entrar")[1]).toMatchObject({ csrf: "ficha-csrf", cuerpo: { correo: "qa@example.com", clave: "una clave" } });
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))).toBe("{}");
});

test("primer administrador: pide código y contraseña larga", async ({ page }) => {
  const { ordenes } = await montar(page, { rol: null, primerAdmin: true });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Crear el primer administrador" })).toBeVisible();
  await page.getByLabel("Código temporal").fill("codigo-qa");
  await page.getByLabel("Nombre completo").fill("Persona QA");
  await page.getByLabel("Correo").fill("qa@example.com");
  await page.getByLabel("Contraseña").pressSequentially("corta");
  await page.getByRole("button", { name: "Crear y entrar" }).click();
  expect(ordenes("/auth/primer-admin")).toHaveLength(0);
  await page.getByLabel("Contraseña").fill("doce-caracteres-o-mas");
  await page.getByRole("button", { name: "Crear y entrar" }).click();
  await expect(page.getByRole("heading", { name: "Hoy", exact: true })).toBeVisible();
  expect(ordenes("/auth/primer-admin")[0].cuerpo).toEqual({ codigo: "codigo-qa", nombre: "Persona QA", correo: "qa@example.com", clave: "doce-caracteres-o-mas" });
});

test("con contraseña temporal obliga a cambiarla antes de ver nada", async ({ page }) => {
  const { w } = await montar(page, { debeCambiar: true });
  await page.goto("/clientes");
  await expect(page.getByRole("heading", { name: "Cambia tu contraseña" })).toBeVisible();
  expect(w.pedidos.some((p) => p.ruta === "/leads")).toBe(false);
  await page.getByLabel("Contraseña actual").fill("temporal");
  await page.getByLabel("Contraseña nueva").fill("nueva-clave-larga");
  await page.getByLabel("Repite la nueva").fill("otra-clave-larga");
  await page.getByRole("button", { name: "Cambiar contraseña" }).click();
  await expect(page.getByText("no son iguales")).toBeVisible();
  await page.getByLabel("Repite la nueva").fill("nueva-clave-larga");
  await page.getByRole("button", { name: "Cambiar contraseña" }).click();
  await expect(page.getByRole("heading", { name: "Clientes" })).toBeVisible();
});

test("bandeja: hilo, mensajes no enviados, texto sin HTML y borrador que no se borra", async ({ page }) => {
  const { w, ordenes } = await montar(page);
  await page.goto("/bandeja");
  await page.getByRole("button", { name: /Laura Prueba/ }).click();
  await expect(page.getByText("<img src=x onerror=alert(1)>")).toBeVisible();
  await expect(page.locator('img[src="x"]')).toHaveCount(0);
  await expect(page.getByText("No enviado: WhatsApp no está conectado")).toBeVisible();
  await expect(page.getByText("No enviado: falló. Número inválido")).toBeVisible();
  const caja = page.getByLabel("Escribir a Laura Prueba");
  await caja.fill("Mensaje a medias");
  const antes = w.pedidos.length;
  w.leads = [fila({ quedan: 4, version: 4 })];
  await page.clock.runFor(61_000);
  await expect(page.getByRole("timer")).toHaveText("Quedan 4 minutos");
  expect(w.pedidos.length).toBeGreaterThan(antes);
  await expect(caja).toHaveValue("Mensaje a medias");
  await page.getByRole("button", { name: "Enviar por WhatsApp" }).click();
  await expect(caja).toHaveValue("");
  expect(ordenes("/leads/1/mensajes")[0].cuerpo).toEqual({ texto: "Mensaje a medias" });
});

test("si no se puede escribir, explica por qué", async ({ page }) => {
  await montar(page, { puedeEscribir: false, porQueNo: "WhatsApp todavía no está conectado" });
  await page.goto("/clientes/1");
  await expect(page.getByText("WhatsApp todavía no está conectado")).toBeVisible();
  await expect(page.getByRole("button", { name: "Enviar por WhatsApp" })).toHaveCount(0);
});

test("perdido sin motivo no se guarda; visita no se elige", async ({ page }) => {
  const { w, ordenes } = await montar(page);
  await page.goto("/clientes/1");
  await page.getByRole("button", { name: "Editar", exact: true }).click();
  const etapa = page.getByLabel(/^Etapa/);
  await expect(etapa.locator("option[value=VISITA]")).toBeDisabled();
  await page.getByLabel("Zona").fill("Palmira");
  await etapa.selectOption("PERDIDO");
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(page.getByText("ningún caso se pierde sin motivo")).toBeVisible();
  expect(ordenes("/leads/1")).toHaveLength(0);
  // El reparto movió la versión pero la ficha sigue igual: se guarda con la nueva y sin perder lo escrito.
  w.leads = [fila({ version: 9, quedan: 5 })];
  await page.clock.runFor(61_000);
  await expect(page.getByLabel("Zona")).toHaveValue("Palmira");
  await page.getByLabel(/Motivo de la pérdida/).fill("Compró con otra inmobiliaria");
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(page.getByRole("button", { name: "Editar", exact: true })).toBeVisible();
  expect(ordenes("/leads/1")[0].cuerpo).toMatchObject({ etapa: "PERDIDO", motivo: "Compró con otra inmobiliaria", zona: "Palmira", version: 9 });
});

test("si alguien más cambió la ficha, avisa y manda la versión original", async ({ page }) => {
  const { w, ordenes } = await montar(page);
  w.extra["PUT /leads/1"] = () => ({ estado: 409, cuerpo: { error: "Alguien cambió este cliente mientras lo editabas. Vuelve a abrirlo." } });
  await page.goto("/clientes/1");
  await page.getByRole("button", { name: "Editar", exact: true }).click();
  w.leads = [fila({ version: 4, zona: "Burgos" })];
  await page.clock.runFor(61_000);
  await expect(page.getByText("Alguien cambió esta ficha")).toBeVisible();
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(page.getByText("Vuelve a abrirlo.")).toBeVisible();
  expect(ordenes("/leads/1")[0].cuerpo).toMatchObject({ version: 3 });
});

test("órdenes: asignar pide asesor y motivo", async ({ page }) => {
  const { ordenes } = await montar(page, { rol: "OFICINA" });
  await page.goto("/clientes/1");
  await page.getByRole("button", { name: "Asignar", exact: true }).click();
  const d = page.getByRole("dialog");
  await d.getByRole("button", { name: "Confirmar" }).click();
  expect(ordenes("/leads/1/ordenes")).toHaveLength(0);
  await d.getByLabel("Asesor").selectOption("8");
  await d.getByLabel("Motivo").fill("Ya la conoce");
  await d.getByRole("button", { name: "Confirmar" }).click();
  await expect(d).toHaveCount(0);
  expect(ordenes("/leads/1/ordenes")[0].cuerpo).toEqual({ accion: "asignar", asesorId: 8, motivo: "Ya la conoce" });
});

test("asesor: acepta lo suyo y no ve órdenes ni ajustes de dirección", async ({ page }) => {
  const { w, ordenes } = await montar(page, { rol: "ASESOR", asesorId: 7 });
  w.extra["POST /leads/1/aceptar"] = () => { w.leads = [fila({ reparto: "ACEPTADO", quedan: 10 })]; return {}; };
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Te toca responder" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Resuelta" })).toHaveCount(0);
  await page.goto("/clientes/1");
  for (const n of ["Asignar", "Al reparto", "Ya atendido"]) await expect(page.getByRole("button", { name: n, exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Acepto" }).click();
  await expect(page.getByRole("button", { name: "Acepto" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "No disponible" })).toBeVisible();
  expect(ordenes("/leads/1/aceptar")).toHaveLength(1);
  await page.goto("/ajustes?ver=usuarios");
  await expect(page.getByRole("heading", { name: "Cambiar contraseña" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Usuarios" })).toHaveCount(0);
  expect(w.pedidos.some((p) => ["/usuarios", "/ajustes", "/integraciones", "/prompts", "/auditoria"].includes(p.ruta))).toBe(false);
});

test("consulta: solo lectura", async ({ page }) => {
  await montar(page, { rol: "CONSULTA", puedeEscribir: false, porQueNo: "Tu usuario es solo de consulta" });
  await page.goto("/clientes/1");
  await expect(page.getByText("Tu usuario es solo de consulta")).toBeVisible();
  for (const n of ["Editar", "Pausar bot", "Asignar", "Guardar nota", "Proponer visita", "Escribir reporte"]) await expect(page.getByRole("button", { name: n, exact: true })).toHaveCount(0);
});

test("en vivo: un aviso recarga sin esperar el sondeo", async ({ page }) => {
  const { w, sockets } = await montar(page);
  await page.goto("/reparto");
  await expect(page.getByText("En vivo", { exact: true })).toBeVisible();
  w.leads = [];
  sockets[0].send("cambio");
  await page.clock.runFor(1000);
  await expect(page.getByText("Nadie está esperando.")).toBeVisible();
});

test("ajustes: lo que falta se nombra y encender el bot pide confirmación", async ({ page }) => {
  const { w, ordenes } = await montar(page);
  await page.goto("/ajustes?ver=integraciones");
  await expect(page.getByText("META_APP_SECRET")).toBeVisible();
  await expect(page.getByText("OPENAI_API_KEY")).toBeVisible();
  await expect(page.getByText("Sin conectar")).toHaveCount(2);
  await page.getByRole("button", { name: "Bot y reparto" }).click();
  await page.getByRole("button", { name: "Encender bot" }).click();
  expect(ordenes("/ajustes/bot_activo")).toHaveLength(0);
  await page.getByRole("button", { name: "Sí, encender" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(ordenes("/ajustes/bot_activo")[0].cuerpo).toEqual({ valor: "si" });
  await page.getByRole("button", { name: "Instrucciones de la IA" }).click();
  await expect(page.getByText("Los clientes reales solo reciben la versión publicada.")).toBeVisible();
  w.estado = { ...w.estado, listo: false, faltan: ["OPENAI_API_KEY"], ultimoError: "Sin saldo" };
  await page.getByRole("button", { name: "Bot y reparto" }).click();
  await expect(page.getByText("Mientras tanto, contestan las reglas fijas.")).toBeVisible();
  await expect(page.getByText("Sin saldo")).toBeVisible();
  await page.getByRole("button", { name: "Cambiar Gasto máximo de IA" }).click();
  await page.getByLabel("Valor").fill("3");
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(ordenes("/ajustes/ia_tope_dia_usd")[0].cuerpo).toEqual({ valor: "3" });
});

test("propiedades: el CSV se revisa antes de importar", async ({ page }) => {
  const { ordenes } = await montar(page);
  await page.goto("/propiedades");
  await page.getByRole("button", { name: "Importar CSV" }).click();
  await page.getByLabel("Archivo CSV").setInputFiles({ name: "p.csv", mimeType: "text/csv", buffer: Buffer.from("clave,titulo,operacion,tipo,zona,precio,estado\nQA-1,Casa,VENTA,Casa,Sumiya,100,ACTIVA\nQA-2,Depa,RENTA,Depa,Centro,abc,ACTIVA\n") });
  await expect(page.getByText("precio no válido")).toBeVisible();
  await expect(page.getByText(/Renglón 2.*QA-1/)).toBeVisible();
  await page.getByRole("button", { name: "Importar solo las 1 correctas" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(ordenes("/propiedades/importar")[0].cuerpo).toMatchObject([{ clave: "QA-1", precio: 100 }]);
});

test("sesión perdida a media jornada: vuelve a la entrada", async ({ page }) => {
  const { w } = await montar(page);
  await page.goto("/clientes");
  await expect(page.getByRole("link", { name: /Laura Prueba/ })).toBeVisible();
  w.rol = null;
  await page.clock.runFor(61_000);
  await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible();
  await expect(page.getByText("Laura Prueba")).toHaveCount(0);
});

test("encabezados de seguridad", async ({ request }) => {
  const h = (await request.get("/")).headers();
  expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(h["content-security-policy"]).toContain("connect-src 'self' ws://localhost:3199");
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["referrer-policy"]).toBe("no-referrer");
});

const RUTAS = ["/", "/bandeja?cliente=1", "/clientes", "/clientes/1", "/embudo", "/reparto", "/monitor", "/asesores", "/guardias", "/propiedades", "/agenda", "/reportes", "/pruebas", "/ajustes", "/ajustes?ver=reglas", "/ajustes?ver=prompts", "/ajustes?ver=usuarios", "/ajustes?ver=auditoria"];
for (const [nombre, ancho, alto] of [["movil", 390, 844], ["escritorio", 1440, 900]] as const) {
  test(`${nombre}: ninguna pantalla se desborda ni falla`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: ancho, height: alto });
    const fallos: string[] = [];
    page.on("console", (m) => { if (m.type() === "error") fallos.push(m.text()); });
    page.on("pageerror", (e) => fallos.push(e.message));
    await montar(page, { pruebas: { preparado: true, conversaciones: [{ conversacion: 1, leadId: 1 }] }, leads: [fila({ prueba: true }), fila({ id: 2, temperatura: "TIBIO", cliente: "María Fernanda Hernández de la Garza y Villaseñor", reparto: "MANUAL", nivel: "MANUAL", asesor: null, asesorId: null, quedan: null, propiedad: null }), fila({ id: 3, cliente: "Óscar QA", etapa: "PROPUESTA", detenido: true, prueba: true, temperatura: "CALIENTE", reparto: "ATENDIDO", quedan: null })] });
    for (const r of RUTAS) {
      await page.goto(r);
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      await expect(page.getByText("Cargando…")).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), r).toBeLessThanOrEqual(0);
      const chicos = await page.locator("button:visible, nav a:visible").evaluateAll((xs) => xs.filter((x) => x.getBoundingClientRect().height < 43.5).map((x) => x.textContent));
      expect(chicos, r).toEqual([]);
      if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/${nombre}${r.replace(/\W+/g, "-")}.png`, fullPage: true });
    }
    expect(fallos).toEqual([]);
  });
}

test("móvil: el menú de abajo y «Más» llevan a todo", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await montar(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Más" }).click();
  await page.getByRole("dialog").getByRole("link", { name: "Propiedades" }).click();
  await expect(page.getByRole("heading", { name: "Propiedades", level: 1 })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("ficha: resumen, seguimientos y qué hizo la IA", async ({ page }) => {
  await montar(page, { leads: [fila({ prueba: true, temperatura: "CALIENTE" })] });
  await page.goto("/clientes/1");
  await expect(page.getByText("Busca casa en Sumiya. Le urge mudarse.")).toBeVisible();
  await expect(page.getByText("Prueba", { exact: true })).toBeVisible();
  await expect(page.getByText("Caliente", { exact: true })).toBeVisible();
  await expect(page.getByText("Preguntar por su crédito")).toBeVisible();
  await expect(page.getByText("Buscó propiedades")).toBeHidden();
  await page.getByText("Qué hizo la IA").click();
  await expect(page.getByText("Pidió una visita: no se pudo")).toBeVisible();
  await page.getByText("Buscó propiedades").click();
  await expect(page.getByText("1 propiedad: QA-1")).toBeVisible();
});

test("probar al agente: prepara, conversa, espera la respuesta, acepta y borra", async ({ page }) => {
  const { w, ordenes } = await montar(page, { leads: [], pruebas: { preparado: false, conversaciones: [] } });
  w.agente = { resumen: null, temperatura: null, turnos: [], seguimientos: [] };
  w.extra["POST /pruebas/preparar"] = () => { w.pruebas.preparado = true; return {}; };
  w.extra["POST /pruebas/mensajes"] = (p) => {
    w.leads = [fila({ prueba: true })];
    w.pruebas.conversaciones = [{ conversacion: 2, leadId: 1 }];
    w.simulados = [{ autor: "CLIENTE", texto: String(p.cuerpo?.texto) }];
    w.agente.turnos = [turno({ estado: "PENDIENTE", acciones: [], costoUsd: null, terminadoEn: null })];
    return { cuerpo: { leadId: 1 } };
  };
  w.extra["POST /pruebas/leads/1/aceptar"] = () => { w.leads = [fila({ prueba: true, reparto: "ACEPTADO" })]; return {}; };
  w.extra["DELETE /pruebas"] = () => { w.pruebas = { preparado: false, conversaciones: [] }; return {}; };
  await page.goto("/pruebas");
  await page.getByRole("button", { name: "Preparar pruebas" }).click();
  await page.getByLabel("Conversación", { exact: true }).selectOption("2");
  await page.getByLabel("Mensaje del cliente ficticio").fill("Busco casa en Sumiya");
  await page.getByRole("button", { name: "Enviar" }).click();
  await expect(page.getByText("El agente está pensando…")).toBeVisible();
  await expect(page.getByRole("log").getByText("Busco casa en Sumiya")).toBeVisible();
  expect(ordenes("/pruebas/mensajes")[0].cuerpo).toEqual({ conversacion: 2, texto: "Busco casa en Sumiya" });
  w.simulados.push({ autor: "BOT", texto: "Tengo una opción en Sumiya" });
  w.agente.turnos = [turno()];
  await page.clock.runFor(2_500);
  await expect(page.getByText("Tengo una opción en Sumiya")).toBeVisible();
  await expect(page.getByText("Simulado, no se envió")).toBeVisible();
  await expect(page.getByText("El agente está pensando…")).toHaveCount(0);
  await expect(page.getByText("Buscó propiedades")).toBeVisible();
  // Ya contestó: deja de consultar cada 2 segundos.
  const antes = w.pedidos.length;
  await page.clock.runFor(6_000);
  expect(w.pedidos.length).toBe(antes);
  await page.getByRole("button", { name: "Simular que el asesor acepta" }).click();
  await expect(page.getByText("Falta que escriba")).toBeVisible();
  await page.getByRole("button", { name: "Borrar pruebas" }).click();
  expect(ordenes("/pruebas")).toHaveLength(0);
  await page.getByRole("button", { name: "Sí, borrar" }).click();
  await expect(page.getByRole("button", { name: "Preparar pruebas" })).toBeVisible();
  expect(ordenes("/pruebas")).toHaveLength(1);
});

test("un mensaje que se suma a un turno anterior no deja la espera encendida", async ({ page }) => {
  const { w } = await montar(page, { leads: [fila({ prueba: true })], pruebas: { preparado: true, conversaciones: [{ conversacion: 1, leadId: 1 }] } });
  await page.goto("/pruebas");
  await expect(page.getByText("Contestó la IA")).toBeVisible();
  await page.getByLabel("Mensaje del cliente ficticio").fill("otra cosa");
  await page.getByRole("button", { name: "Enviar" }).click();
  await expect(page.getByText("El agente está pensando…")).toBeVisible();
  await page.clock.runFor(11_000);
  await expect(page.getByText("El agente está pensando…")).toHaveCount(0);
  expect(w.pedidos.filter((p) => p.ruta === "/leads/1/agente").length).toBeGreaterThan(3);
});

test("reportes: muestra cifras y genera uno", async ({ page }) => {
  const { w, ordenes } = await montar(page, { rol: "DIRECCION" });
  w.extra["POST /reportes"] = () => { const r = { ...w.reportes[0], id: 2, tipo: "MANUAL" as const, conIa: false, texto: "Reporte recién hecho." }; w.reportes = [r, ...w.reportes]; return { cuerpo: r }; };
  await page.goto("/reportes");
  await expect(page.getByText("Sin atender")).toBeVisible();
  await page.getByRole("button", { name: "Generar ahora" }).click();
  await expect(page.getByText("Reporte recién hecho.")).toBeVisible();
  await expect(page.getByText("Sin IA")).toBeVisible();
  expect(ordenes("/reportes")).toHaveLength(1);
});

test("gerencia no entra a pruebas ni reportes, pero ve el estado del agente", async ({ page }) => {
  const { w } = await montar(page, { rol: "OFICINA" });
  await page.goto("/");
  await expect(page.getByText("Configurado · US$0.50 de US$5.00 hoy")).toBeVisible();
  await expect(page.getByRole("link", { name: "Reportes" })).toHaveCount(0);
  for (const r of ["/pruebas", "/reportes"]) {
    await page.goto(r);
    await expect(page.getByText("No tienes permiso para ver esta página.")).toBeVisible();
    expect(w.pedidos.some((p) => p.ruta === r)).toBe(false);
  }
});

test("demostración: entra sin contraseña y cambia de rol sin salir, en el teléfono", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { w, ordenes } = await montar(page, { rol: null, demo: true, leads: [fila({ prueba: true })] });
  await page.goto("/reportes");
  await expect(page.getByRole("heading", { name: "Probar sin contraseña" })).toBeVisible();
  await expect(page.getByLabel("Contraseña")).toBeVisible();
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/demo-entrar.png`, fullPage: true });
  await page.getByRole("button", { name: "Dirección General" }).click();
  await expect(page.getByRole("heading", { name: "Reportes", level: 1 })).toBeVisible();
  await expect(page.getByRole("button", { name: "Generar ahora" })).toHaveCount(0);
  await expect(page.getByText("Demostración: datos ficticios").filter({ visible: true })).toBeVisible();
  const rol = page.getByLabel("Cambiar de rol").filter({ visible: true });
  await rol.selectOption("ASESOR");
  await expect(page).toHaveURL(/\/$/); // reportes no es para asesores
  await expect(page.getByRole("heading", { name: "Te toca responder" })).toBeVisible();
  await expect(rol).toHaveValue("ASESOR");
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/demo-hoy.png` });
  await page.goto("/clientes/1");
  await expect(page.getByRole("button", { name: "Acepto" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Enviar (simulado)" })).toBeVisible();
  expect(ordenes("/auth/demo").map((p) => p.cuerpo)).toEqual([{ rol: "DIRECCION" }, { rol: "ASESOR" }]);
  w.rol = null; // se acaba la sesión: la entrada de demostración vuelve a salir
  await page.clock.runFor(61_000);
  await expect(page.getByRole("heading", { name: "Probar sin contraseña" })).toBeVisible();
});

test("demostración: catálogos y ajustes en solo lectura; el cambio de rol conserva la página si se puede", async ({ page }) => {
  await montar(page, { esDemo: true, demo: true });
  for (const [r, botones] of [["/asesores", ["Agregar asesor", "Editar", "Quitar"]], ["/guardias", ["Agregar", "Quitar"]], ["/propiedades", ["Agregar", "Importar CSV", "Editar"]],
    ["/ajustes?ver=reglas", ["Encender bot", "Cambiar"]], ["/ajustes?ver=prompts", ["Crear borrador"]], ["/ajustes?ver=usuarios", ["Agregar usuario", "Editar"]], ["/ajustes", ["Cambiar contraseña"]]] as const) {
    await page.goto(r);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText("Cargando…")).toHaveCount(0);
    for (const b of botones) await expect(page.getByRole("button", { name: b })).toHaveCount(0);
  }
  await page.goto("/propiedades");
  await page.getByLabel("Cambiar de rol").filter({ visible: true }).selectOption("CONSULTA");
  await expect(page.getByLabel("Cambiar de rol").filter({ visible: true })).toHaveValue("CONSULTA");
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/demo-escritorio.png` });
  await expect(page).toHaveURL(/\/propiedades$/);
  await expect(page.getByRole("heading", { name: "Casa en Sumiya" })).toBeVisible();
});

test("sin demostración no aparece nada de ella", async ({ page }) => {
  const { w } = await montar(page, { rol: null });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible();
  await expect(page.getByText("Probar sin contraseña")).toHaveCount(0);
  w.rol = "ADMIN";
  await page.reload();
  await expect(page.getByRole("heading", { name: "Hoy", exact: true })).toBeVisible();
  await expect(page.getByLabel("Cambiar de rol")).toHaveCount(0);
});

test("sin datos: los vacíos lo dicen", async ({ page }) => {
  await montar(page, { leads: [] });
  await page.goto("/clientes");
  await expect(page.getByText("Todavía no hay clientes.")).toBeVisible();
  await page.goto("/");
  await expect(page.getByText("No hay alertas pendientes.")).toBeVisible();
});
