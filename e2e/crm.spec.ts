import { expect, test } from "@playwright/test";
import type { Inventario } from "../lib/tipos";
import { accion, fila, montar, T0, turno } from "./servidor";
import { vitrina } from "./vitrina";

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
  await expect(page.getByRole("heading", { name: "Panorama comercial" })).toBeVisible();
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
  await expect(page.getByRole("heading", { name: "Panorama comercial" })).toBeVisible();
  expect(ordenes("/auth/primer-admin")[0].cuerpo).toEqual({ codigo: "codigo-qa", nombre: "Persona QA", correo: "qa@example.com", clave: "doce-caracteres-o-mas" });
});

test("con contraseña temporal obliga a cambiarla antes de ver nada", async ({ page }) => {
  const { w } = await montar(page, { debeCambiar: true });
  await page.goto("/clientes");
  await expect(page.getByRole("heading", { name: "Cambie su contraseña" })).toBeVisible();
  expect(w.pedidos.some((p) => p.ruta === "/leads")).toBe(false);
  await page.getByLabel("Contraseña actual").fill("temporal");
  await page.getByLabel("Contraseña nueva").fill("nueva-clave-larga");
  await page.getByLabel("Repita la nueva").fill("otra-clave-larga");
  await page.getByRole("button", { name: "Cambiar contraseña" }).click();
  await expect(page.getByText("no son iguales")).toBeVisible();
  await page.getByLabel("Repita la nueva").fill("nueva-clave-larga");
  await page.getByRole("button", { name: "Cambiar contraseña" }).click();
  await expect(page.getByRole("heading", { name: "Prospectos" })).toBeVisible();
});

test("bandeja: hilo, mensajes no enviados, texto sin HTML y borrador que no se borra", async ({ page }) => {
  const { w, ordenes } = await montar(page);
  await page.goto("/bandeja");
  await page.getByRole("link", { name: /Laura Prueba/ }).first().click();
  await expect(page).toHaveURL(/cliente=1$/);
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
  expect(w.pedidos.slice(-20).findIndex((p) => p.metodo === "GET" && p.ruta === "/leads/1")).toBeGreaterThanOrEqual(0); // revisa antes de enviar
  expect(ordenes("/leads/1/mensajes")[0].cuerpo).toEqual({ texto: "Mensaje a medias" });
});

test("si no se puede escribir, explica por qué", async ({ page }) => {
  await montar(page, { puedeEscribir: false, porQueNo: "Hoy no se le puede escribir" });
  await page.goto("/bandeja?cliente=1");
  await expect(page.getByText("Hoy no se le puede escribir")).toBeVisible();
  await expect(page.getByRole("button", { name: "Enviar por WhatsApp" })).toHaveCount(0);
});

test("perdido sin motivo no se guarda; visita no se elige", async ({ page }) => {
  const { w, ordenes } = await montar(page);
  await page.goto("/clientes/1");
  await page.getByRole("button", { name: "Editar", exact: true }).click();
  const etapa = page.getByRole("dialog").getByLabel(/^Etapa/);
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
  await page.getByRole("button", { name: "Cambiar", exact: true }).click();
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
  await expect(page.getByRole("heading", { name: "Le toca responder" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Resuelta" })).toHaveCount(0);
  await page.goto("/clientes/1");
  for (const n of ["Asignar", "Cambiar"]) await expect(page.getByRole("button", { name: n, exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Acepto" }).click();
  await expect(page.getByRole("button", { name: "Acepto" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "No disponible" })).toBeVisible();
  expect(ordenes("/leads/1/aceptar")).toHaveLength(1);
  await page.goto("/ajustes?ver=usuarios");
  await expect(page.getByRole("heading", { name: "Cambiar contraseña" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Usuarios" })).toHaveCount(0);
  expect(w.pedidos.some((p) => ["/usuarios", "/ajustes", "/integraciones", "/prompts", "/auditoria"].includes(p.ruta))).toBe(false);
});

test("consulta: solo lectura", async ({ page }) => {
  await montar(page, { rol: "CONSULTA", puedeEscribir: false, porQueNo: "Su usuario es solo de consulta" });
  await page.goto("/bandeja?cliente=1");
  await expect(page.getByText("Su usuario es solo de consulta")).toBeVisible();
  await expect(page.getByRole("button", { name: "Tomar conversación" })).toHaveCount(0);
  await page.goto("/clientes/1");
  await expect(page.getByRole("heading", { name: "Laura Prueba" })).toBeVisible();
  for (const n of ["Agregar nota", "Cambiar", "Editar", "Pausar bot", "Asignar", "Guardar nota", "Proponer visita", "Escribir reporte"]) await expect(page.getByRole("button", { name: n, exact: true })).toHaveCount(0);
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
  await expect(page.getByText("META_PAGINA_TOKEN")).toBeVisible();
  await expect(page.getByText("Sin conectar")).toHaveCount(4);
  w.bot = false;
  await page.getByRole("link", { name: "Agente, consumo y reparto" }).click();
  await page.getByRole("button", { name: "Reactivar agente" }).click();
  expect(ordenes("/ajustes/bot_activo")).toHaveLength(0);
  await page.getByRole("button", { name: "Sí, reactivar" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(ordenes("/ajustes/bot_activo")[0].cuerpo).toEqual({ valor: "si" });
  await page.getByRole("link", { name: "Instrucciones de la IA" }).click();
  await expect(page.getByText("Los clientes solo reciben la versión publicada.")).toBeVisible();
  w.estado = { ...w.estado, listo: false, faltan: ["OPENAI_API_KEY"], ultimoError: "Sin saldo" };
  await page.getByRole("link", { name: "Agente, consumo y reparto" }).click();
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
  await expect(page.getByRole("heading", { name: "Bienvenido" })).toBeVisible();
  await expect(page.getByText("Laura Prueba")).toHaveCount(0);
});

test("encabezados de seguridad", async ({ request }) => {
  const h = (await request.get("/")).headers();
  expect(h["content-security-policy"]).toContain("img-src 'self' data: https:");
  expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(h["content-security-policy"]).toContain("connect-src 'self' ws://localhost:" + (process.env.PUERTO ?? 3199));
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["referrer-policy"]).toBe("no-referrer");
});

const RUTAS = ["/", "/bandeja?cliente=1", "/clientes", "/clientes?vista=lista", "/clientes?vista=lista&etapa=PERDIDO", "/clientes/1", "/agenda", "/propiedades", "/asesores", "/asesores?ver=guardias", "/asesores?ver=reparto", "/monitor", "/inteligencia", "/inteligencia/agente", "/reportes", "/finanzas", "/ajustes", "/ajustes?ver=reglas", "/ajustes?ver=prompts", "/ajustes?ver=integraciones", "/ajustes?ver=usuarios", "/ajustes?ver=auditoria"];
for (const ancho of [320, 390, 768, 1024, 1280, 1440]) for (const tema of ["claro", "oscuro"]) {
  if (tema === "oscuro" && ancho !== 390 && ancho !== 1440) continue; // el tema solo cambia colores: con dos anchos basta
  test(`${ancho} px, ${tema}: ninguna pantalla se desborda ni falla, y todo se puede tocar`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: ancho, height: ancho < 700 ? 844 : 960 });
    await page.addInitScript((t) => localStorage.setItem("jl-tema", t), tema);
    const fallos: string[] = [];
    page.on("console", (m) => { if (m.type() === "error") fallos.push(m.text()); });
    page.on("pageerror", (e) => fallos.push(e.message));
    await montar(page, vitrina());
    for (const r of [...RUTAS, ...(ancho < 761 ? ["/bandeja"] : [])]) {
      await page.goto(r);
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      await expect(page.getByText(/^(Cargando|Consultando)…$/)).toHaveCount(0);
      expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), r).toBeLessThanOrEqual(0);
      const chicos = await page.locator("button:visible, nav a:visible, summary:visible, select:visible, .btn:visible").evaluateAll((xs) => xs.filter((x) => x.getBoundingClientRect().height < 39.5).map((x) => `${x.className}: ${x.textContent}`));
      expect.soft(chicos, r).toEqual([]);
      if (process.env.CAPTURAS) { await page.evaluate(() => document.fonts.ready); await page.screenshot({ path: `${process.env.CAPTURAS}/${ancho}-${tema}${r.replace(/\W+/g, "-")}.png`, fullPage: !r.startsWith("/bandeja") }); }
    }
    expect(fallos).toEqual([]);
  });
}

test("móvil: el menú lleva a todo, también a lo de administración", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await montar(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Abrir menú" }).click();
  for (const n of ["Inicio", "Conversaciones", "Prospectos", "Agenda", "Propiedades", "Equipo", "Inteligencia", "Reportes", "Finanzas", "Instrucciones de la IA", "Integraciones", "Usuarios", "Auditoría", "Mi cuenta"]) await expect(page.getByRole("dialog").getByRole("link", { name: n, exact: true })).toBeVisible();
  await page.getByRole("dialog").getByRole("link", { name: "Propiedades" }).click();
  await expect(page.getByRole("heading", { name: "Propiedades", level: 1 })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("móvil: la lista y el chat se alternan", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await montar(page);
  await page.goto("/bandeja");
  await expect(page.getByLabel("Escribir a Laura Prueba")).toBeHidden();
  await page.getByRole("link", { name: /Laura Prueba/ }).first().click();
  await expect(page.getByLabel("Escribir a Laura Prueba")).toBeVisible();
  await page.getByRole("link", { name: "Volver a la lista" }).click();
  await expect(page.getByLabel("Buscar conversación")).toBeVisible();
});

test("tema: claro por defecto, se guarda y no borra lo que se escribe", async ({ page }) => {
  await montar(page);
  await page.goto("/bandeja?cliente=1");
  await expect(page.locator("html")).not.toHaveAttribute("data-theme", "dark");
  await page.getByLabel("Escribir a Laura Prueba").fill("A medias");
  await page.getByRole("button", { name: "Cambiar a modo oscuro" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByLabel("Escribir a Laura Prueba")).toHaveValue("A medias");
  await page.reload({ waitUntil: "commit" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("las direcciones de antes llevan a su lugar nuevo", async ({ page }) => {
  await montar(page);
  for (const [a, b] of [["/embudo", /\/clientes$/], ["/guardias", /\/asesores\?ver=guardias$/], ["/reparto", /\/asesores\?ver=reparto$/], ["/pruebas", /\/inteligencia\/agente$/]] as const) { await page.goto(a); await expect(page).toHaveURL(b); }
});

test("inicio: porcentaje solo si hay con qué comparar, y el periodo se puede cambiar", async ({ page }) => {
  const { w } = await montar(page);
  await page.goto("/");
  await expect(page.getByText("+24%")).toBeVisible();
  await expect(page.getByText("Sin datos del periodo anterior")).toHaveCount(1); // cierres: antes hubo cero
  await page.getByRole("button", { name: /^Periodo/ }).click();
  await page.getByRole("button", { name: "Últimos 7 días" }).click();
  await expect.poll(() => w.pedidos.some((p) => p.ruta === "/resumen" && p.busca === "?desde=2026-12-16&hasta=2026-12-22")).toBe(true);
  await page.getByRole("button", { name: /^Periodo/ }).click();
  await page.getByLabel("Desde").fill("2026-01-01");
  await page.getByRole("button", { name: "Ver periodo" }).click();
  await expect(page.getByText("hasta 92 días")).toBeVisible();
});

test("acceso: entrada normal y demostración, en los dos temas", async ({ page }) => {
  const { w } = await montar(page, { rol: null });
  for (const demo of [false, true]) for (const [ancho, alto] of [[1440, 900], [390, 844]]) for (const tema of ["claro", "oscuro"]) {
    w.demo = demo;
    await page.setViewportSize({ width: ancho, height: alto });
    await page.goto("/");
    await page.evaluate((t) => localStorage.setItem("jl-tema", t), tema);
    await page.reload();
    await expect(page.getByRole("heading", { name: "Bienvenido" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/${ancho}-${tema}-acceso${demo ? "-demo" : ""}.png` });
  }
});

test("ficha: abre arriba, sin mover la página", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await montar(page, vitrina());
  await page.goto("/clientes/1");
  await expect(page.getByRole("group", { name: "Qué actividad ver" })).toBeAttached();
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test("si falla una lectura se dice y se puede reintentar", async ({ page }) => {
  const { w } = await montar(page);
  w.extra["GET /propiedades"] = () => ({ estado: 500 });
  await page.goto("/propiedades");
  const aviso = page.getByRole("alert").filter({ hasText: "Reintentar" });
  await expect(aviso).toBeVisible();
  await page.waitForLoadState("networkidle"); // que termine la recarga del arranque: si no, se recupera sola antes del clic
  delete w.extra["GET /propiedades"];
  await aviso.getByRole("button", { name: "Reintentar" }).click();
  await expect(page.getByRole("heading", { name: "Casa en Sumiya" })).toBeVisible();
});

test("conversación: tomarla detiene al agente solo en ese chat", async ({ page }) => {
  const { w, ordenes } = await montar(page);
  w.extra["POST /leads/1/bot/pausar"] = () => { w.leads = [fila({ botPausado: true })]; return {}; };
  await page.goto("/bandeja?cliente=1");
  await page.getByRole("button", { name: "Tomar conversación" }).click();
  await expect(page.getByText("Una persona atiende esta conversación")).toBeVisible();
  await expect(page.getByRole("button", { name: "Reactivar agente" })).toBeVisible();
  expect(ordenes("/leads/1/bot/pausar")).toHaveLength(1);
  expect(ordenes("/ajustes/bot_activo")).toHaveLength(0);
});

test("conversaciones: filtra las que siguen sin responder y las que no tienen asesor", async ({ page }) => {
  await montar(page, { leads: [fila(), fila({ id: 2, cliente: "Ana Atendida", sinResponder: 0 }), fila({ id: 3, cliente: "Luis Libre", sinResponder: 0, asesorId: null, asesor: null, reparto: "MANUAL" })] });
  await page.goto("/bandeja");
  const lista = page.locator("#ilContacts");
  await page.getByRole("button", { name: "Sin responder 1" }).click();
  await expect(lista.getByRole("link")).toHaveCount(1);
  await page.getByRole("button", { name: "Sin asignar" }).click();
  await expect(lista.getByRole("link")).toContainText("Luis Libre");
});

test("tablero: agrupa etapas sin esconder ninguna", async ({ page }) => {
  await montar(page, { leads: [fila({ etapa: "CALIFICADO", reparto: "ATENDIDO" }), fila({ id: 2, cliente: "Pedro Perdido", etapa: "PERDIDO", reparto: "ATENDIDO" })] });
  await page.goto("/clientes");
  await expect(page.getByRole("region", { name: "Calificado" }).getByRole("link")).toHaveCount(1);
  await expect(page.getByRole("region", { name: "Cerrado perdido" }).getByRole("link", { name: /Pedro Perdido/ })).toHaveCount(1);
  await page.getByRole("button", { name: "Cerrado perdido 1" }).click();
  await expect(page.getByRole("link", { name: /Pedro Perdido/ })).toBeVisible();
  await page.getByRole("button", { name: "Lista" }).click();
  await expect(page).toHaveURL(/etapa=PERDIDO.*vista=lista/);
  await expect(page.getByRole("link", { name: /Pedro Perdido/ })).toBeVisible();
});

test("etapa: el paso Visita no se puede elegir y otra etapa se confirma", async ({ page }) => {
  const { ordenes } = await montar(page);
  await page.goto("/clientes/1");
  await page.getByRole("button", { name: "4 Negociación" }).or(page.getByRole("button", { name: "4Negociación" })).click();
  const d = page.getByRole("dialog");
  await expect(d.locator("option[value=VISITA]")).toBeDisabled();
  expect(ordenes("/leads/1")).toHaveLength(0);
  await d.getByRole("button", { name: "Cambiar etapa" }).click();
  await expect(d).toHaveCount(0);
  expect(ordenes("/leads/1")[0].cuerpo).toMatchObject({ etapa: "PROPUESTA", version: 3 });
});

test("agenda: abre la visita del enlace y dice qué confirmación falta", async ({ page }) => {
  const { w, ordenes } = await montar(page);
  const c = w.citas[0]; w.citas = [{ ...c, cita: { ...c.cita, inicio: "2026-12-30T18:00:00Z", estado: "PROPUESTA", okAcceso: false } }];
  await page.goto("/agenda?cita=5&cliente=1");
  await expect(page.getByText("Miércoles 30 de diciembre")).toBeVisible();
  await expect(page.getByText("Falta confirmar: acceso")).toBeVisible();
  await page.getByRole("button", { name: "Confirmar visita" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Confirmar acceso" }).click();
  await expect.poll(() => ordenes("/citas/5/acceso").length).toBe(1);
});

test("equipo: pausar conserva los demás datos y asignar sale de la lista", async ({ page }) => {
  const { ordenes } = await montar(page, { leads: [fila({ reparto: "MANUAL", asesorId: null, asesor: null, quedan: null })] });
  await page.goto("/asesores");
  await page.getByRole("switch", { name: "Disponibilidad de Beto Asesor" }).click();
  await expect.poll(() => ordenes("/asesores/7").length).toBe(1);
  expect(ordenes("/asesores/7")[0].cuerpo).toEqual({ nombre: "Beto Asesor", telefono: "7770000007", correo: "", estado: "PAUSA", recibe: true });
  await page.getByRole("button", { name: "Asignar a Laura Prueba" }).click();
  await expect(page.getByRole("dialog").getByText("Laura Prueba")).toBeVisible();
});

test("propiedades: guarda medidas y foto", async ({ page }) => {
  const { ordenes } = await montar(page);
  await page.goto("/propiedades");
  await page.getByRole("button", { name: /Casa en Sumiya/ }).click();
  await page.getByRole("button", { name: "Editar" }).click();
  await page.getByLabel("Baños").fill("3.5");
  await page.getByLabel("Enlace de la foto").fill("https://example.com/a.jpg");
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(ordenes("/propiedades")[0].cuerpo).toMatchObject({ clave: "QA-1", recamaras: 3, banos: 3.5, superficieM2: 240, fotoUrl: "https://example.com/a.jpg" });
});

/** Vista previa inventada, del tamaño de un inventario real. */
const previa = (huella: string, x: Partial<Inventario> = {}): Inventario => ({
  total: 402, cuenta: { NUEVA: 380, CAMBIA: 2, IGUAL: 10, OMITIDA: 8, ERROR: 2 }, avisos: 1, asesoresSinAlta: ["Persona Inventada", "Otra Inventada"], huella,
  filas: Array.from({ length: 402 }, (_, i) => {
    const accion = i < 380 ? "NUEVA" : i < 382 ? "CAMBIA" : i < 392 ? "IGUAL" : i < 400 ? "OMITIDA" : "ERROR";
    return { fila: i + 2, id: `F${1000 + i}`, clave: `INV-${i}`, titulo: `Casa inventada ${i} en Colonia Ficticia de Nombre Largo`, accion, motivo: accion === "ERROR" ? "El precio no es válido" : accion === "OMITIDA" ? "No está a la venta ni en renta" : i === 3 ? "Hay otra propiedad en la misma dirección" : null,
      cambios: accion === "CAMBIA" ? [{ campo: "Precio", antes: "2500000.00", despues: "2350000.00" }, { campo: "Estado", antes: "ACTIVA", despues: "EN_CONTRATO" }, { campo: "Asesor", antes: "", despues: "7" }] : [] };
  }), ...x,
});
const excel = { name: "inventado.xlsx", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", buffer: Buffer.from("contenido inventado") };

for (const ancho of [390, 1440]) test(`21Online, ${ancho} px: vista previa, inventario que cambió y confirmación`, async ({ page }) => {
  await page.setViewportSize({ width: ancho, height: ancho < 700 ? 844 : 960 });
  const { w, ordenes } = await montar(page, { rol: "DIRECCION" });
  let vez = 0;
  w.extra["POST /propiedades/importacion"] = () => ({ cuerpo: previa(`h${++vez}`) });
  w.extra["POST /propiedades/importacion/aplicar"] = () => (vez === 1 ? { estado: 409, cuerpo: { error: "El inventario cambió" } } : { cuerpo: previa("h2") });
  await page.goto("/propiedades");
  await page.getByRole("button", { name: "Importar de 21Online" }).click();
  const d = page.getByRole("dialog"), lista = d.getByRole("list", { name: "Vista previa" }).locator("li");
  await d.getByLabel("Inventario de 21Online en Excel").setInputFiles(excel);
  await expect(d.getByRole("button", { name: "Con error 2" })).toHaveAttribute("aria-pressed", "true"); // abre en lo que hay que corregir
  await expect(lista).toHaveCount(2);
  await expect(lista.first()).toContainText("El precio no es válido");
  await expect(d.getByText("Persona Inventada, Otra Inventada")).toBeHidden();
  await d.getByText("2 asesores del archivo no están dados de alta; sus propiedades entran sin captador").click();
  await expect(d.getByText("Persona Inventada, Otra Inventada")).toBeVisible();
  const p1 = ordenes("/propiedades/importacion")[0];
  expect(p1.tipo).toMatch(/^multipart\/form-data; boundary=/);
  expect(p1.csrf).toBeTruthy();
  await d.getByRole("button", { name: "Cambian 2" }).click();
  await expect(lista.first()).toContainText("$2,500,000");
  await expect(lista.first()).toContainText("$2,350,000");
  await expect(lista.first()).toContainText("Beto Asesor");
  expect(await page.evaluate(() => { const x = document.querySelector("dialog")!; return [x.scrollWidth - x.clientWidth, document.documentElement.scrollWidth - innerWidth]; })).toEqual([0, 0]);
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/${ancho}-claro-importar.png` });
  await d.getByRole("button", { name: "Con aviso 1" }).click();
  await expect(lista).toHaveCount(1);
  await d.getByRole("button", { name: "Todas 402" }).click();
  await expect(lista).toHaveCount(50);
  await d.getByRole("button", { name: "Mostrar más (352)" }).click();
  await expect(lista).toHaveCount(150);
  await d.getByRole("button", { name: "Importar 382 propiedades" }).click();
  await expect(d.getByText("El agente podrá ofrecer las activas y decir su precio")).toBeVisible();
  expect(ordenes("/propiedades/importacion/aplicar")).toHaveLength(0);
  await d.getByRole("button", { name: "Sí, importar 382" }).click();
  await expect(d.getByText("no se importó nada")).toBeVisible();
  expect(ordenes("/propiedades/importacion")).toHaveLength(2);
  await d.getByRole("button", { name: "Importar 382 propiedades" }).click();
  const antes = w.pedidos.filter((p) => p.metodo === "GET" && p.ruta === "/propiedades").length;
  await d.getByRole("button", { name: "Sí, importar 382" }).click();
  await expect(d).toHaveCount(0);
  const aplicadas = ordenes("/propiedades/importacion/aplicar");
  expect(aplicadas.map((p) => /name="huella"\s+(h\d)/.exec(p.crudo)?.[1])).toEqual(["h1", "h2"]);
  expect(aplicadas[1].crudo).toContain('name="archivo"; filename="inventado.xlsx"');
  await expect.poll(() => w.pedidos.filter((p) => p.metodo === "GET" && p.ruta === "/propiedades").length).toBeGreaterThan(antes);
});

test("21Online: archivos que no sirven, errores del servidor y nada que importar", async ({ page }) => {
  const { w, ordenes } = await montar(page);
  await page.goto("/propiedades");
  await page.getByRole("button", { name: "Importar de 21Online" }).click();
  const d = page.getByRole("dialog"), campo = d.getByLabel("Inventario de 21Online en Excel");
  await campo.setInputFiles({ ...excel, name: "lista.csv" });
  await expect(d.getByRole("alert")).toContainText("Elija el archivo de Excel (.xlsx)");
  await campo.setInputFiles({ ...excel, buffer: Buffer.alloc(5 * 1024 * 1024 + 1) });
  await expect(d.getByRole("alert")).toContainText("pasa de 5 MB");
  expect(ordenes("/propiedades/importacion")).toHaveLength(0);
  w.extra["POST /propiedades/importacion"] = () => ({ estado: 400, cuerpo: { error: "Al archivo le faltan columnas: precio." } });
  await campo.setInputFiles(excel);
  await expect(d.getByRole("alert")).toContainText("Al archivo le faltan columnas: precio.");
  w.extra["POST /propiedades/importacion"] = () => ({ cuerpo: previa("h", { total: 1, avisos: 0, asesoresSinAlta: undefined, cuenta: { NUEVA: 0, CAMBIA: 0, IGUAL: 1, OMITIDA: 0, ERROR: 0 }, filas: [previa("h").filas[385]] }) });
  await d.getByRole("button", { name: "Reintentar" }).click();
  await expect(d.getByRole("button", { name: "Importar 0 propiedades" })).toBeDisabled();
  await expect(d.getByText("dados de alta")).toHaveCount(0);
});

test("21Online: solo Administración y Dirección con cuenta propia", async ({ page }) => {
  const { w } = await montar(page);
  for (const [rol, esDemo, hay] of [["ADMIN", false, 1], ["DIRECCION", false, 1], ["OFICINA", false, 0], ["ASESOR", false, 0], ["CONSULTA", false, 0], ["ADMIN", true, 0], ["DIRECCION", true, 0]] as const) {
    w.rol = rol; w.esDemo = esDemo; w.demo = esDemo;
    await page.goto("/propiedades");
    await expect(page.getByRole("heading", { name: "Casa en Sumiya" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Importar de 21Online" }), `${rol} ${esDemo}`).toHaveCount(hay);
  }
});

test("inteligencia: dice quién responde, enseña el gasto del mes y el motivo del modelo", async ({ page }) => {
  const { w, ordenes } = await montar(page, { rol: "DIRECCION" });
  await page.goto("/inteligencia");
  await expect(page.getByText("Le recomiendo empezar por estos pendientes de hoy.")).toBeVisible();
  await expect(page.getByText("Respuesta del sistema, sin IA")).toBeVisible();
  await expect(page.getByRole("link", { name: /Laura Prueba · 10:00/ })).toHaveAttribute("href", "/agenda?cita=5&cliente=1");
  expect(ordenes("/inteligencia/consultas")).toHaveLength(1);
  expect(ordenes("/inteligencia/consultas")[0].cuerpo).toMatchObject({ tema: "ATENCION" });
  await expect(page.getByText("de $20.00 USD este mes")).toBeVisible();
  await expect(page.getByRole("button", { name: "Confirmar", exact: true })).toHaveCount(0); // sin propuesta no se anuncia nada
  w.consulta = { texto: "Va bien.", origen: "IA", modelo: "gpt-6.2-sol", registros: [] };
  await page.getByLabel("Consulta para la IA").fill("¿Cómo vamos?");
  await page.getByRole("button", { name: "Consultar a la IA" }).click();
  await expect(page.getByText("IA · gpt-6.2-sol")).toBeVisible();
  expect(ordenes("/inteligencia/consultas")[1].cuerpo).toEqual({ texto: "¿Cómo vamos?", previo: [{ pregunta: "¿Qué necesita mi atención hoy?", respuesta: "Le recomiendo empezar por estos pendientes de hoy." }] });
  await page.getByRole("button", { name: /Solicitud de visita registrada/ }).click();
  await expect(page.getByRole("dialog").getByText("Tarea habitual de registro de datos.")).toBeVisible();
  w.inteligencia.actividad = Array.from({ length: 50 }, (_, i) => accion({ id: 90 - i }));
  await page.getByRole("button", { name: "Historial" }).click();
  await page.getByRole("button", { name: "Ver anteriores" }).click();
  await expect.poll(() => w.pedidos.some((p) => p.busca === "?antes=41")).toBe(true);
});

test("inteligencia: tolera que el servidor aún no mande tope del mes ni motivo", async ({ page }) => {
  const { w } = await montar(page);
  delete w.inteligencia.consumo.topeMes; delete w.inteligencia.consumo.limiteMes; delete w.inteligencia.actividad[0].motivoModelo; delete w.consulta.propuesta;
  await page.goto("/inteligencia");
  await expect(page.getByText("de $2.00 USD hoy")).toBeVisible();
  await page.getByRole("button", { name: /Solicitud de visita registrada/ }).click();
  await expect(page.getByText("Selección del modelo")).toHaveCount(0);
});

test("inteligencia: una propuesta no hace nada hasta que Dirección la confirma", async ({ page }) => {
  const { w, ordenes } = await montar(page, { rol: "DIRECCION" });
  w.consulta = { ...w.consulta, propuesta: { id: 4, titulo: "Acción de prueba", resumen: "Descripción de prueba", venceEn: "2026-12-22T17:10:00Z" } };
  w.extra["POST /inteligencia/propuestas/4/confirmar"] = () => ({ cuerpo: { estado: "HECHA", texto: "Quedó registrado." } });
  await page.goto("/inteligencia");
  await expect(page.getByText("No se ha hecho nada todavía.")).toBeVisible();
  expect(ordenes("/inteligencia/propuestas/4/confirmar")).toHaveLength(0);
  await page.getByRole("button", { name: "Confirmar", exact: true }).click();
  await expect(page.getByText("Quedó registrado.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Confirmar", exact: true })).toHaveCount(0);
});

test("demostración: la IA real está bloqueada y las consultas rápidas siguen", async ({ page }) => {
  const { w, ordenes } = await montar(page, { esDemo: true, demo: true, rol: "DIRECCION" });
  await page.goto("/inteligencia");
  await page.getByLabel("Consulta para la IA").fill("¿Cómo vamos?");
  await page.getByRole("button", { name: "Consultar a la IA" }).click();
  await expect(page.getByText("En la demostración la IA está bloqueada para no gastar créditos.")).toBeVisible();
  await expect(page.getByText("Las consultas rápidas siguen disponibles aquí abajo.")).toBeVisible();
  await page.getByRole("button", { name: "Visitas de hoy" }).click();
  await expect.poll(() => ordenes("/inteligencia/consultas").at(-1)?.cuerpo?.tema).toBe("VISITAS");
  await expect(page.getByRole("button", { name: "Pausar agente" })).toHaveCount(0);
  w.estado = { ...w.estado, listo: false };
  await page.goto("/inteligencia/agente");
  await expect(page.getByText("En la demostración contestan las reglas fijas, sin consumo de IA")).toBeVisible();
  await expect(page.getByText("Lo que vea aquí no será la IA")).toHaveCount(0);
  await expect(page.getByRole("switch", { name: "Atención automática por WhatsApp" })).toBeDisabled();
});

test("agente: guarda el saludo y vacío vuelve al normal", async ({ page }) => {
  const { w, ordenes } = await montar(page);
  w.extra["PUT /ajustes/saludo"] = (p) => { w.saludo = String(p.cuerpo?.valor); return {}; };
  await page.goto("/inteligencia/agente");
  const caja = page.getByLabel("Mensaje de bienvenida");
  await caja.fill("Bienvenido a JL Prime");
  await page.getByRole("button", { name: "Guardar saludo" }).click();
  await expect(page.getByText("Saludo guardado.")).toBeVisible();
  await caja.fill("");
  await page.getByRole("button", { name: "Guardar saludo" }).click();
  await expect.poll(() => ordenes("/ajustes/saludo").map((p) => p.cuerpo)).toEqual([{ valor: "Bienvenido a JL Prime" }, { valor: "-" }]);
});

test("pendientes: la campana reúne lo que falta", async ({ page }) => {
  await montar(page, { leads: [fila({ reparto: "MANUAL", asesorId: null, asesor: null })] });
  await page.goto("/");
  await page.getByRole("button", { name: /^Pendientes/ }).click();
  const d = page.getByRole("dialog");
  await expect(d.getByText("Sin asesor · Compra · Sumiya")).toBeVisible();
  await expect(d.getByText("El aviso a Beto Asesor no ha salido")).toBeVisible();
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
  await page.goto("/inteligencia/agente");
  await page.getByRole("button", { name: "Preparar pruebas" }).click();
  await page.getByLabel("Conversación", { exact: true }).selectOption("2");
  await page.getByLabel("Mensaje del cliente ficticio").fill("Busco casa en Sumiya");
  await page.getByRole("button", { name: "Enviar", exact: true }).click();
  await expect(page.getByText("El agente está pensando…")).toBeVisible();
  await expect(page.getByRole("log").getByText("Busco casa en Sumiya")).toBeVisible();
  expect(ordenes("/pruebas/mensajes")[0].cuerpo).toEqual({ conversacion: 2, texto: "Busco casa en Sumiya" });
  w.simulados.push({ autor: "BOT", texto: "Tengo una opción en Sumiya" });
  w.agente.turnos = [turno()];
  await page.clock.runFor(2_500);
  await expect(page.getByText("Tengo una opción en Sumiya")).toBeVisible();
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

test("sin datos ficticios no aparece el simulador", async ({ page }) => {
  await montar(page, { pruebas: { apagado: true, preparado: false, conversaciones: [] } });
  await page.goto("/inteligencia/agente");
  await expect(page.getByText("Criterios de atención")).toBeVisible();
  await expect(page.getByText("Simulador de conversación")).toHaveCount(0);
});

test("un mensaje que se suma a un turno anterior no deja la espera encendida", async ({ page }) => {
  const { w } = await montar(page, { leads: [fila({ prueba: true })], pruebas: { preparado: true, conversaciones: [{ conversacion: 1, leadId: 1 }] } });
  await page.goto("/inteligencia/agente");
  await expect(page.getByText("Contestó la IA")).toBeVisible();
  await page.getByLabel("Mensaje del cliente ficticio").fill("otra cosa");
  await page.getByRole("button", { name: "Enviar", exact: true }).click();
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

test("reportes: dice si se entregó por WhatsApp y deja reintentar", async ({ page }) => {
  const { w, ordenes } = await montar(page, { rol: "DIRECCION" });
  Object.assign(w.reportes[0], { conIa: false, cobertura: "Piloto: solo el número de prueba.", casos: [1] });
  w.extra["POST /reportes/1/reintentar"] = () => ({ cuerpo: { envios: 1 } });
  await page.goto("/reportes");
  await expect(page.getByText("Automático")).toBeVisible();
  await expect(page.getByText("Piloto: solo el número de prueba.")).toBeVisible();
  await expect(page.getByText(/WhatsApp ••0001: .*Meta respondió 400/)).toBeVisible();
  await page.getByRole("button", { name: "Reintentar" }).click();
  await expect.poll(() => ordenes("/reportes/1/reintentar").length).toBe(1);
  await page.getByText("Casos que sustentan las cifras (1)").click();
  await expect(page.getByRole("link", { name: "Caso 1" })).toBeVisible();
});

test("guardias: el mes dice qué días faltan y enero sale vacío", async ({ page }) => {
  const { w } = await montar(page, { rol: "OFICINA" });
  const dias = (m: string, n: number, x: object) => Array.from({ length: n }, (_, i) => ({ fecha: `${m}-${String(i + 1).padStart(2, "0")}`, cerrado: false, inicio: "09:00:00", fin: "17:45:00", turnos: 1, personas: 1, huecos: [], avisos: [], ...x }));
  const dic = dias("2026-12", 31, {}); Object.assign(dic[22], { huecos: [{ desde: "09:00:00", hasta: "10:30:00" }] }); Object.assign(dic[23], { personas: 0, avisos: ["Ana Prueba tiene una ausencia anotada"] }); Object.assign(dic[24], { cerrado: true, turnos: 0, personas: 0 });
  const proximos = [7, 15, 30].map((d) => ({ dias: d, abiertos: d - 1, completos: d - 3, incompletos: 1, vacios: 1 }));
  w.extra["GET /guardias/cobertura"] = () => ({ cuerpo: { dias: dic, proximos, ultima: "2026-12-31" } });
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/asesores?ver=guardias");
  await expect(page.getByRole("button", { name: "Importar guardias" })).toHaveCount(0);
  await page.getByRole("button", { name: "Mes y cobertura" }).click();
  await expect(page.getByRole("list", { name: "Cobertura de los próximos días" })).toContainText("4 de 6 completos");
  await expect(page.getByRole("button", { name: /23 de diciembre: Con huecos/ })).toBeVisible(); await expect(page.getByRole("button", { name: /25 de diciembre: Cerrado/ })).toBeVisible();
  const lista = page.getByRole("list", { name: "Días por revisar" }); await expect(lista.getByRole("listitem")).toHaveCount(2); await expect(lista).toContainText("Nadie de 09:00 a 10:30"); await expect(lista).toContainText("Ana Prueba tiene una ausencia anotada");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  w.extra["GET /guardias/cobertura"] = () => ({ cuerpo: { dias: dias("2027-01", 31, { turnos: 0, personas: 0, huecos: [{ desde: "09:00:00", hasta: "17:45:00" }] }), proximos, ultima: "2026-12-31" } });
  await page.getByRole("button", { name: "Mes siguiente" }).click();
  await expect(page.getByText("Sin guardias capturadas en enero 2027.")).toBeVisible(); await expect(lista).toHaveCount(0);
  await page.getByRole("button", { name: /5 de enero: Sin guardia/ }).first().click();
  await expect(page.getByText("4 ene al 10 ene")).toBeVisible();
});

test("guardias: un CSV con errores se revisa antes de importar", async ({ page }) => {
  const { w, ordenes } = await montar(page, { rol: "DIRECCION" });
  const plan = { que: "GUARDIAS", total: 2, cuenta: { NUEVA: 1, CAMBIA: 0, IGUAL: 0, OMITIDA: 0, ERROR: 1 }, huella: "h2", filas: [{ nombre: "2027-01-05 · Ana Prueba", accion: "NUEVA", motivo: null }, { nombre: "2027-01-06 · Ana", accion: "ERROR", motivo: "Esa persona no está dada de alta" }] };
  w.extra["POST /directorio/importacion"] = () => ({ cuerpo: plan }); w.extra["POST /directorio/importacion/aplicar"] = () => ({ cuerpo: plan });
  await page.goto("/asesores?ver=guardias");
  await page.getByRole("button", { name: "Importar guardias" }).click();
  await page.getByLabel("Directorio, guardias o prospectos").setInputFiles({ name: "g.csv", mimeType: "text/csv", buffer: Buffer.from("fecha,asesor,inicio,fin") });
  await expect(page.getByText("Esa persona no está dada de alta")).toBeVisible(); expect(ordenes("/directorio/importacion/aplicar")).toHaveLength(0);
  await page.getByRole("button", { name: "Importar 1" }).click(); await expect(page.getByText("Guardias importadas")).toBeVisible();
});

test("ajustes: lo que es sí o no se elige, no se escribe", async ({ page }) => {
  const { w, ordenes } = await montar(page, { rol: "DIRECCION" });
  w.extra["GET /ajustes"] = () => ({ cuerpo: [{ clave: "bot_activo", valor: "no", nota: "Bot" }, { clave: "oficina_tarde", valor: "no", nota: "Avisar a la oficina en la tarde" }, { clave: "cartera_meses", valor: "12", nota: "Meses de su asesor" }] });
  w.extra["PUT /ajustes/oficina_tarde"] = () => ({ cuerpo: {} });
  await page.goto("/ajustes?ver=reglas");
  await page.getByRole("button", { name: "Cambiar Avisar a la oficina en la tarde" }).click(); await page.getByLabel("Valor").selectOption("si"); await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByText("Ajuste guardado")).toBeVisible(); expect(ordenes("/ajustes/oficina_tarde")[0].cuerpo).toEqual({ valor: "si" });
  await page.getByRole("button", { name: "Cambiar Meses de su asesor" }).click(); await expect(page.getByLabel("Valor")).toHaveValue("12");
});

test("directorio: enseña la vista previa antes de importar", async ({ page }) => {
  const { w, ordenes } = await montar(page, { rol: "DIRECCION" });
  const plan = { que: "DIRECTORIO", total: 2, cuenta: { NUEVA: 1, CAMBIA: 0, IGUAL: 0, OMITIDA: 0, ERROR: 1 }, huella: "h1", filas: [{ nombre: "Ana Prueba", accion: "NUEVA", motivo: "Entra apagado" }, { nombre: "Rosa Prueba", accion: "ERROR", motivo: "El teléfono no es válido" }] };
  w.extra["POST /directorio/importacion"] = () => ({ cuerpo: plan }); w.extra["POST /directorio/importacion/aplicar"] = () => ({ cuerpo: plan });
  await page.goto("/asesores");
  await page.getByRole("button", { name: "Importar de 21Online" }).click();
  await page.getByLabel("Directorio, guardias o prospectos").setInputFiles({ name: "d.json", mimeType: "application/json", buffer: Buffer.from("{}") });
  await expect(page.getByText("Nueva: 1 · Error: 1")).toBeVisible();
  await expect(page.getByText("El teléfono no es válido")).toBeVisible();
  expect(ordenes("/directorio/importacion/aplicar")).toHaveLength(0);
  await page.getByRole("button", { name: "Importar 1" }).click();
  await expect(page.getByText("Directorio importado")).toBeVisible();
  expect(ordenes("/directorio/importacion/aplicar")[0].crudo).toContain("h1");
});

test("gerencia no entra a pruebas ni reportes, pero ve el estado del agente", async ({ page }) => {
  const { w } = await montar(page, { rol: "OFICINA" });
  await page.goto("/");
  await expect(page.getByText("Configurado · US$0.50 de US$5.00 hoy")).toBeVisible();
  await page.getByRole("button", { name: /^Menú y opciones/ }).click();
  await expect(page.getByRole("dialog").getByRole("link", { name: "Integraciones" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Reportes|Inteligencia|Consultar IA/ })).toHaveCount(0);
  for (const r of ["/pruebas", "/reportes", "/inteligencia"]) {
    await page.goto(r);
    await expect(page.getByText("No tiene permiso para ver esta página.")).toBeVisible();
    expect(w.pedidos.some((p) => p.ruta === r)).toBe(false);
  }
});

test("demostración: entra sin contraseña y cambia de rol sin salir, en el teléfono", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { w, ordenes } = await montar(page, { rol: null, demo: true, leads: [fila({ prueba: true })] });
  await page.goto("/reportes");
  await expect(page.getByRole("heading", { name: "Bienvenido" })).toBeVisible();
  await expect(page.getByLabel("Contraseña")).toBeVisible();
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/demo-entrar.png`, fullPage: true });
  await page.getByRole("button", { name: "Dirección General" }).click();
  await expect(page.getByRole("heading", { name: "Reportes", level: 1 })).toBeVisible();
  await expect(page.getByRole("button", { name: "Generar ahora" })).toHaveCount(0);
  await expect(page.getByText("Demostración: datos ficticios").filter({ visible: true })).toBeVisible();
  const rol = page.getByLabel("Cambiar de rol").filter({ visible: true });
  await rol.selectOption("ASESOR");
  await expect(page).toHaveURL(/\/$/); // reportes no es para asesores
  await expect(page.getByRole("heading", { name: "Le toca responder" })).toBeVisible();
  await expect(rol).toHaveValue("ASESOR");
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/demo-hoy.png` });
  await page.goto("/bandeja?cliente=1");
  await expect(page.getByRole("button", { name: "Acepto" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Enviar (simulado)" })).toBeVisible();
  await expect(page.getByText("no se envía")).toBeVisible();
  expect(ordenes("/auth/demo").map((p) => p.cuerpo)).toEqual([{ rol: "DIRECCION" }, { rol: "ASESOR" }]);
  w.rol = null; // se acaba la sesión: la entrada de demostración vuelve a salir
  await page.clock.runFor(61_000);
  await expect(page.getByRole("heading", { name: "Bienvenido" })).toBeVisible();
});

test("demostración: catálogos y ajustes en solo lectura; el cambio de rol conserva la página si se puede", async ({ page }) => {
  await montar(page, { esDemo: true, demo: true });
  for (const [r, botones] of [["/asesores", ["Agregar asesor", "Editar", "Quitar"]], ["/guardias", ["Agregar", "Quitar"]], ["/propiedades", ["Agregar", "Importar CSV", "Editar"]],
    ["/ajustes?ver=reglas", ["Pausar agente", "Reactivar agente", "Cambiar"]], ["/ajustes?ver=prompts", ["Crear borrador"]], ["/ajustes?ver=usuarios", ["Agregar usuario", "Editar"]], ["/ajustes", ["Cambiar contraseña"]]] as const) {
    await page.goto(r);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText("Cargando…")).toHaveCount(0);
    for (const b of botones) await expect(page.locator("main").getByRole("button", { name: b })).toHaveCount(0);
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
  await expect(page.getByRole("heading", { name: "Bienvenido" })).toBeVisible();
  await expect(page.getByText("sin contraseña")).toHaveCount(0);
  w.rol = "ADMIN";
  await page.reload();
  await expect(page.getByRole("heading", { name: "Panorama comercial" })).toBeVisible();
  await expect(page.getByLabel("Cambiar de rol")).toHaveCount(0);
});

test("sin datos: los vacíos lo dicen", async ({ page }) => {
  await montar(page, { leads: [] });
  await page.goto("/clientes");
  await expect(page.getByText("Todavía no hay prospectos.")).toBeVisible();
  await page.goto("/");
  await expect(page.getByText("No hay alertas pendientes.")).toBeVisible();
  await expect(page.getByText("Nadie está esperando.")).toBeVisible();
});

test("piloto: apagado, enciende con confirmación, paro y ensayo", async ({ page }) => {
  const caso = { id: 4, estado: "HUMANO", motivo: "Contestó una persona desde la bandeja", desde: T0, pensando: false, porSalir: 0, resumen: null, perfil: { operacion: "VENTA", zonas: ["Palmira"], presupuesto: 4000000 }, cita: null, tiempos: { ia: 9, persona: 300 },
    opciones: [{ ronda: 1, numero: 1, clave: "QA-1", titulo: "Casa en Palmira", zona: "Palmira", estado: "FAVORITA", motivo: "el jardín" }], mensajes: [{ id: 1, autor: "CLIENTE", texto: "Hola <img src=x>", via: null, entrega: null, en: T0 }, { id: 2, autor: "BOT", texto: "Buenas tardes", via: "simulado", entrega: null, en: T0 }], eventos: [] };
  const p = { modo: "APAGADO", paro: false, paroFijo: false, faltan: ["ZERNIO_API_KEY"], envia: false, error: null as string | null, telefono: "4321", conLlave: false, consumoHoy: 0.01, inventario: { activas: 116, actualizado: T0 }, caso: null as unknown, ensayo: caso as unknown, eventos: [] };
  const { w, ordenes } = await montar(page);
  w.extra["GET /piloto"] = () => ({ cuerpo: p });
  w.extra["POST /piloto/modo"] = (q) => { p.modo = String(q.cuerpo?.modo); return {}; };
  w.extra["POST /piloto/paro"] = (q) => { p.paro = q.cuerpo?.paro === true; p.modo = "APAGADO"; return {}; };
  await page.goto("/inteligencia/piloto");
  await expect(page.getByText("ZERNIO_API_KEY")).toBeVisible();
  await expect(page.getByRole("button", { name: "Encender respuestas" })).toBeDisabled();
  await expect(page.getByText("Hola <img src=x>")).toBeVisible();
  await expect(page.getByText("Le gustó")).toBeVisible();
  p.faltan = []; p.envia = true;
  await page.reload();
  await page.getByRole("button", { name: "Encender respuestas" }).click();
  await expect(page.getByText("únicamente al teléfono que termina en 4321")).toBeVisible();
  expect(ordenes("/piloto/modo")).toHaveLength(0);
  await page.getByRole("button", { name: "Encender", exact: true }).click();
  await expect(page.getByText("Contesta", { exact: true })).toBeVisible();
  await page.getByLabel("Mensaje de prueba").fill("Busco casa");
  await page.getByRole("button", { name: "Enviar", exact: true }).click();
  await expect.poll(() => ordenes("/piloto/ensayo/mensajes")[0]?.cuerpo).toEqual({ texto: "Busco casa", persona: false });
  await page.getByRole("button", { name: "/asignacion" }).click();
  await expect.poll(() => ordenes("/piloto/ensayo/mensajes")[1]?.cuerpo).toEqual({ texto: "/asignacion", persona: false });
  await page.getByRole("button", { name: "Paro de emergencia" }).click();
  await expect(page.getByText("no se lee ni se contesta nada")).toBeVisible();
  await expect(page.getByRole("button", { name: "Encender respuestas" })).toBeDisabled();
});

test("asistente comercial: se abre a todos con confirmación y muestra a cada cliente", async ({ page }) => {
  const caso = { id: 7, quien: "Clienta QA", telefono: "527775550001", nota: "Operación: Compra", notas21: [] as object[], estado: "ENTREGADO", motivo: "VISITA", desde: T0, pensando: false, porSalir: 0, resumen: "Busca casa", perfil: { zonas: ["Palmira"] }, cita: null, tiempos: { ia: 9, persona: null }, opciones: [], mensajes: [{ id: 1, autor: "CLIENTE", texto: "Quiero verla el sábado", via: null, entrega: null, en: T0 }, { id: 3, autor: "PERSONA", texto: "Gracias por escribirnos, en breve le atendemos", via: "api", entrega: null, en: T0 }], eventos: [] };
  const p = { modo: "OBSERVA", alcance: "PILOTO", paro: false, paroFijo: false, faltan: [], envia: true, error: null, telefono: "4321", conLlave: true, consumoHoy: 0, inventario: { activas: 1, actualizado: T0 }, caso: null, ensayo: null, eventos: [] };
  const { w, ordenes } = await montar(page);
  w.extra["GET /piloto"] = () => ({ cuerpo: p });
  w.extra["GET /piloto/casos"] = () => ({ cuerpo: [{ id: 7, quien: "Clienta QA", telefono: "527775550001", estado: "ENTREGADO", etapa: "PENDIENTE_ASIGNACION", motivo: "VISITA", cita: true, ultimo: "Quiero verla el sábado", autor: "CLIENTE", en: T0, en21: "Asesora QA", asignado: "Guardia QA", coincide: false, paso: true }, { id: 8, quien: null, telefono: "527775550002", estado: "IA", etapa: "PERFILADO", motivo: null, cita: false, en21: null }] });
  w.extra["GET /piloto/casos/7"] = () => ({ cuerpo: caso });
  w.extra["POST /piloto/alcance"] = (q) => { p.alcance = String(q.cuerpo?.alcance); return {}; };
  await page.goto("/inteligencia/piloto");
  await expect(page.getByText("Solo al teléfono de prueba")).toBeVisible();
  await page.getByRole("button", { name: "Abrir a todos los clientes" }).click();
  expect(ordenes("/piloto/alcance")).toHaveLength(0);
  await page.getByRole("button", { name: "Abrir a todos", exact: true }).click();
  await expect(page.getByText("En 21Online la tiene Asesora QA")).toBeVisible();
  await expect(page.getByText("Termina en 0002")).toBeVisible();
  await page.getByRole("button", { name: "Falta un paso a mano (1)" }).click();
  await expect(page.getByText("Le toca a Guardia QA")).toBeVisible();
  await expect(page.getByText("Termina en 0002")).toHaveCount(0);
  await page.getByRole("button", { name: /Clienta QA/ }).click();
  await expect(page.getByRole("dialog").getByText("Operación: Compra")).toBeVisible();
  w.extra["POST /piloto/casos/7/nota"] = () => { caso.notas21 = [{ id: 1, parte: 1, estado: "ENVIADA", detalle: null, en: T0 }]; return {}; };
  await page.getByRole("dialog").getByRole("button", { name: "Guardar como nota en 21Online" }).click();
  await expect(page.getByRole("dialog").getByText("Nota 1 en 21Online")).toBeVisible();
  w.extra["POST /piloto/casos/7/mensajes/3/automatico"] = () => ({});
  await page.getByRole("dialog").getByRole("button", { name: "Fue automático" }).click();
  await expect.poll(() => ordenes("/piloto/casos/7/mensajes/3/automatico").length).toBe(1);
});

test("fichas a asesores: se encienden, muestran su estado real y se reenvían", async ({ page }) => {
  const { w, ordenes } = await montar(page);
  const x = { desde: null as string | null, falta: null, numero: "5215550000000", plantillas: { ficha: "PENDING", ficha_v2: "PENDING" }, filas: [
    { id: 2, caso_id: 7, tipo: "ASIGNACION", reenvio: 0, quien: "sistema", asesor: "Asesora QA", prospecto: "Clienta QA", telefono: "7779990001", wa_id: "wamid.1", intentos: 1, seguimiento: "ENTREGADO", en: T0, completa_en: null, respondio: null, estado: "ENVIADA", error: null, en21: "Asesora QA" },
    { id: 1, caso_id: 8, tipo: "REASIGNACION", reenvio: 0, quien: "sistema", asesor: "Guardia QA", prospecto: null, telefono: null, wa_id: null, intentos: 0, seguimiento: "ENTREGADO", en: T0, completa_en: null, respondio: null, estado: "SIN_ENVIAR", error: "Falta validar el WhatsApp de Guardia QA", en21: null }] };
  w.extra["GET /piloto"] = () => ({ cuerpo: { modo: "RESPONDE", alcance: "TODOS", paro: false, paroFijo: false, faltan: [], envia: true, error: null, telefono: "4321", conLlave: true, consumoHoy: 0, inventario: { activas: 1, actualizado: T0 }, caso: null, ensayo: null, eventos: [] } });
  w.extra["GET /piloto/casos"] = () => ({ cuerpo: [] }); w.extra["GET /piloto/avisos"] = () => ({ cuerpo: x });
  w.extra["POST /piloto/avisos"] = (q) => { x.desde = q.cuerpo?.solas ? T0 : null; return {}; }; w.extra["POST /piloto/casos/7/ficha"] = () => ({});
  await page.goto("/inteligencia/piloto");
  await expect(page.getByText("Enviada, sin confirmar")).toBeVisible(); await expect(page.getByText("Falta validar el WhatsApp de Guardia QA")).toBeVisible(); await expect(page.getByText("Meta todavía revisa la plantilla")).toBeVisible(); await expect(page.getByText("Meta todavía revisa la ficha con los botones")).toBeVisible();
  await expect(page.getByRole("button", { name: "Reenviar" }).first()).toBeDisabled();
  await page.getByRole("button", { name: "Encender fichas" }).click(); await page.getByRole("button", { name: "Reenviar" }).first().click();
  await expect.poll(() => ordenes("/piloto/casos/7/ficha").length).toBe(1);
});

test("equipo: Dirección captura y valida el WhatsApp de fichas", async ({ page }) => {
  const { w, ordenes } = await montar(page);
  w.extra["GET /asesores/miembros21"] = () => ({ cuerpo: [{ clave: "m7", nombre: "Beto Veintiuno" }] }); w.extra["GET /asesores/7/asignaciones"] = () => ({ cuerpo: [] }); w.extra["PUT /asesores/7"] = () => ({});
  await page.goto("/asesores"); await page.getByRole("button", { name: /Beto Asesor/ }).first().click(); await page.getByRole("button", { name: "Editar asesor" }).click();
  await page.getByLabel("WhatsApp de notificaciones").fill("7779990001"); await page.getByLabel("Confirmé que este WhatsApp es suyo").check(); await page.getByLabel("Recibe las fichas de sus prospectos").check(); await page.getByLabel("Persona en 21Online").selectOption("m7");
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect.poll(() => ordenes("/asesores/7").length).toBe(1);
  expect(ordenes("/asesores/7")[0].cuerpo).toMatchObject({ nombre: "Beto Asesor", whatsapp: "7779990001", validado: true, avisos: true, haceGuardia: true, externoId: "m7", recibe: true });
});

test("asesor: ve sus prospectos del asistente completos y no puede ordenar nada", async ({ page }) => {
  const f = { id: 7, quien: "Clienta QA", telefono: "527775550001", estado: "ENTREGADO", etapa: "PENDIENTE_ASIGNACION", motivo: "VISITA", cita: true, ultimo: "Quiero verla", autor: "CLIENTE", en: T0, en21: "Otra Asesora", asignado: "Asesora QA", visto: null, coincide: false, nuevo: true };
  const { w } = await montar(page, { rol: "ASESOR", asesorId: 7 });
  w.extra["GET /piloto/casos"] = () => ({ cuerpo: [f] });
  w.extra["GET /piloto/casos/7"] = () => { f.nuevo = false; return { cuerpo: { id: 7, quien: "Clienta QA", telefono: "527775550001", nota: "Operación: Compra", estado: "ENTREGADO", motivo: "VISITA", desde: T0, pensando: false, porSalir: 0, resumen: "Busca casa", perfil: { zonas: ["Palmira"] }, cita: null, tiempos: { ia: 9, persona: null }, opciones: [], mensajes: [{ id: 1, autor: "CLIENTE", texto: "Quiero verla", via: null, entrega: null, en: T0 }, { id: 2, autor: "PERSONA", texto: "Con gusto", via: "human", entrega: null, en: T0 }], en21: "Otra Asesora", asignado: "Asesora QA", coincide: false } }; };
  await page.goto("/centurionsito");
  await expect(page.locator("sup[title=Nuevos]")).toHaveText(/1/);
  await page.getByRole("button", { name: /Clienta QA/ }).click();
  const d = page.getByRole("dialog");
  await expect(d.getByText("Operación: Compra")).toBeVisible();
  await expect(d.getByRole("link", { name: "+527775550001" })).toBeVisible();
  await expect(d.getByText("Le toca a Asesora QA: hay que asignarla allá a mano.")).toBeVisible();
  for (const n of ["Pausar", "Devolver a Centurionsito", "Fue automático", "Ya lo vi asignado en 21Online"]) await expect(d.getByRole("button", { name: n })).toHaveCount(0);
  await page.goto("/inteligencia/piloto"); await expect(page.getByText("No tiene permiso")).toBeVisible();
  expect(w.pedidos.some((p) => p.ruta === "/piloto")).toBe(false);
});

test("piloto: la entrega en 21Online solo avanza cuando alguien la comprueba", async ({ page }) => {
  const e = { id: 9, quien: "Asesora QA", motivo: "Captó la propiedad", nota: "PRUEBA INTERNA DE DIRECCIÓN", estado: "PENDIENTE_ASIGNACION", detalle: "21Online todavía no habilita la conexión", comprobo: null, asignado_en: null as string | null, notificado_en: null };
  const caso = { id: 4, estado: "ENTREGADO", motivo: "PIDE_PERSONA", desde: T0, pensando: false, porSalir: 0, resumen: "x", perfil: {}, cita: null, tiempos: { ia: 9, persona: null }, opciones: [], mensajes: [], eventos: [], etapa: "PENDIENTE_ASIGNACION", entrega: e };
  const { w, ordenes } = await montar(page);
  w.extra["GET /piloto"] = () => ({ cuerpo: { modo: "RESPONDE", paro: false, paroFijo: false, faltan: [], envia: true, error: null, telefono: "4321", conLlave: true, consumoHoy: 0, inventario: { activas: 1, actualizado: T0 }, caso, ensayo: null, eventos: [] } });
  w.extra["POST /piloto/entregas/9/comprobar"] = (q) => { e.estado = String(q.cuerpo?.estado); e.asignado_en = T0; return {}; };
  await page.goto("/inteligencia/piloto");
  await expect(page.getByText("Por asignar en 21Online")).toBeVisible();
  await expect(page.getByRole("button", { name: "La asesora confirmó el aviso" })).toHaveCount(0);
  await page.getByRole("button", { name: "Ya lo vi asignado en 21Online" }).click();
  await expect(page.getByRole("button", { name: "La asesora confirmó el aviso" })).toBeVisible();
  expect(ordenes("/piloto/entregas/9/comprobar")[0]?.cuerpo).toEqual({ estado: "ASIGNADO_EN_21ONLINE" });
});

test("administración: agrega a otro administrador", async ({ page }) => {
  const { ordenes } = await montar(page);
  await page.goto("/ajustes?ver=usuarios");
  await page.getByRole("button", { name: "Agregar usuario" }).click();
  const d = page.getByRole("dialog");
  await d.getByLabel("Correo").fill("otra@example.com");
  await d.getByLabel("Nombre").fill("Otra Persona");
  await d.locator("select[name=rol]").selectOption({ label: "Administrador" });
  await d.getByLabel("Contraseña temporal").fill("clave-de-prueba");
  await d.getByRole("button", { name: "Guardar" }).click();
  await expect(d).toHaveCount(0);
  expect(ordenes("/usuarios").map((p) => p.cuerpo)).toEqual([{ correo: "otra@example.com", nombre: "Otra Persona", rol: "ADMIN", asesorId: null, activo: true, clave: "clave-de-prueba" }]);
});

test("dirección: agrega usuarios, pero no administradores", async ({ page }) => {
  const { ordenes } = await montar(page, { rol: "DIRECCION" });
  await page.goto("/ajustes?ver=usuarios");
  await expect(page.getByText("qa@example.com")).toBeVisible();
  await expect(page.getByRole("button", { name: "Editar a Persona QA" })).toHaveCount(0);
  await page.getByRole("button", { name: "Agregar usuario" }).click();
  const d = page.getByRole("dialog"), rol = d.locator("select[name=rol]");
  await expect(rol.locator("option")).toHaveText(["Elija…", "Dirección General", "Gerencia", "Asesor", "Solo consulta", "Marketing"]);
  await d.getByLabel("Correo").fill("otra@example.com");
  await d.getByLabel("Nombre").fill("Otra Persona");
  await rol.selectOption("OFICINA");
  await d.getByLabel("Contraseña temporal").fill("clave-de-prueba");
  await d.getByRole("button", { name: "Guardar" }).click();
  await expect(d).toHaveCount(0);
  expect(ordenes("/usuarios")).toHaveLength(1);
});

test("finanzas: solo Administración la ve", async ({ page }) => {
  const { w } = await montar(page);
  await page.goto("/finanzas");
  await expect(page.getByText("Próximamente")).toBeVisible();
  w.rol = "DIRECCION";
  await page.reload();
  await expect(page.getByText("No tiene permiso para ver esta página.")).toBeVisible();
  await page.getByRole("button", { name: /^Menú y opciones/ }).click();
  await expect(page.getByRole("dialog").getByRole("link", { name: "Reportes" })).toBeVisible();
  await expect(page.getByRole("dialog").getByRole("link", { name: "Finanzas" })).toHaveCount(0);
});

test("piloto: solo lo ve Dirección, nunca la demostración", async ({ page }) => {
  const { w } = await montar(page, { esDemo: true });
  await page.goto("/inteligencia/piloto");
  await expect(page.getByText("Solo Dirección puede ver esta pantalla")).toBeVisible();
  expect(w.pedidos.some((q) => q.ruta === "/piloto")).toBe(false);
});

test("selección: el cliente la abre sin cuenta, marca sus favoritas y las envía", async ({ page }) => {
  const { w, ordenes } = await montar(page, { rol: null }), foto = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";
  const op = (numero: number, x = {}) => ({ numero, titulo: `Casa en Zona ${numero}`, disponible: true, precio: "$10,000,000 MXN", medidas: ["5 recámaras", "830 m² de terreno"], destaca: ["Jardín amplio"], considerar: "El precio no incluye impuestos.", clave: `QA-${numero}`, fotos: [foto, `${foto}#2`], marca: null, ...x });
  w.extra["GET /seleccion/abc"] = () => ({ cuerpo: { ronda: 1, abierta: true, respondida: false, comentario: null, propiedades: [op(1), op(2), op(3)] } });
  w.extra["POST /seleccion/abc"] = () => ({});
  await page.goto("/seleccion/abc");
  await expect(page.getByRole("heading", { name: "Tres propiedades elegidas para usted" })).toBeVisible();
  await expect(page.getByLabel("Correo")).toHaveCount(0);
  expect(w.pedidos.some((q) => q.ruta === "/auth/yo" || q.ruta === "/leads")).toBe(false);
  const dos = page.getByRole("article", { name: "02 Casa en Zona 2" });
  await expect(dos.getByRole("link", { name: "Descargar ficha PDF" })).toHaveAttribute("href", "/api/v1/seleccion/abc/fichas/2");
  await expect(page.getByRole("button", { name: "Enviar mi selección" })).toBeDisabled();
  await dos.getByRole("button", { name: "Me interesa" }).click();
  await page.getByRole("article", { name: "03 Casa en Zona 3" }).getByRole("button", { name: "Me interesa" }).click();
  await page.getByRole("article", { name: "01 Casa en Zona 1" }).getByRole("button", { name: "La descarto" }).click();
  await expect(page.getByRole("button", { name: "Ninguna me convenció" })).toBeDisabled();
  await page.getByRole("button", { name: "Enviar mi selección" }).click();
  await expect(page.getByText("Recibimos su selección.")).toBeVisible();
  expect(ordenes("/seleccion/abc")[0]?.cuerpo).toEqual({ favoritas: [2, 3], descartadas: [1], ninguna: false, comentario: null });
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test("selección: «Ninguna me convenció», propiedad vendida y enlace vencido", async ({ page }) => {
  const { w, ordenes } = await montar(page, { rol: null });
  w.extra["GET /seleccion/abc"] = () => ({ cuerpo: { ronda: 1, abierta: true, respondida: false, comentario: null, propiedades: [{ numero: 1, titulo: "Casa en Zona 1", disponible: true, precio: "$1 MXN", medidas: [], destaca: [], considerar: "x", clave: "QA-1", fotos: [], marca: null }, { numero: 2, titulo: "Casa en Zona 2", disponible: false }] } });
  w.extra["POST /seleccion/abc"] = () => ({});
  w.extra["GET /seleccion/vencida"] = () => ({ estado: 404, cuerpo: { error: "No existe" } });
  await page.goto("/seleccion/abc");
  await expect(page.getByText("Esta propiedad ya no está disponible.")).toBeVisible();
  await page.getByLabel("¿Algo que debamos saber?").fill("Quiero más luz");
  await page.getByRole("button", { name: "Ninguna me convenció" }).click();
  await expect.poll(() => ordenes("/seleccion/abc")[0]?.cuerpo).toEqual({ favoritas: [], descartadas: [], ninguna: true, comentario: "Quiero más luz" });
  await page.goto("/seleccion/vencida");
  await expect(page.getByRole("heading", { name: "Este enlace ya no está disponible" })).toBeVisible();
});
