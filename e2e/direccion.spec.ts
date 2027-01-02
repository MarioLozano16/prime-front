import { expect, test } from "@playwright/test";
import { montar, T0 } from "./servidor";

const D = { por: "semana", desde: "2026-12-21", hasta: T0, ahora: T0, filtrado: false, tramo: "WEEKS", medios: ["Portal", "WhatsApp"], zonas: [{ nombre: "Burgos, Temixco", total: 3 }], presupuestos: [{ nombre: "Venta de $3 a $5 millones", total: 3 }], operaciones: [{ nombre: "Venta", total: 3 }], registrosDesde: "2026-07-01", prospectos: { total: 12, anterior: 9 }, clientesNuevos: { total: 5, anterior: null }, clientes: 1540, yaTenianRegistro: 4, sinTelefono: 1, sinPropiedad: 8, sinMedio: 2, abiertos: 310, sinResponsable: 13,
  serie: [{ desde: "2026-12-14", prospectos: 20, clientes: 9, enCurso: false }, { desde: "2026-12-21", prospectos: 12, clientes: 5, enCurso: true }], canales: [{ canal: "WhatsApp", total: 9, anterior: 6 }, { canal: "Un medio con un nombre larguísimo de portal", total: 3, anterior: 3 }],
  equipo: [{ llave: "m1", nombre: "Beto Captador", activa: true, recibidos: 7, abiertos: 40, propiedades: 22 }, { llave: "m2", nombre: "Persona Que Se Fue", activa: false, recibidos: 0, abiertos: 3, propiedades: 0 }], interes: [{ id: 1, clave: "QA-1", titulo: "Casa QA", prospectos: 3 }, { id: null, clave: "999", titulo: null, prospectos: 1 }],
  inventario: { disponibles: 131, venta: 100, renta: 31, sin_captadora: 6, sin_foto: 0, sin_descripcion: 2, nuevas: 4, retiradas: 1 }, asignaciones: { encendida: false, evaluadas: 0, correctas: 0, incorrectas: 0, por_configuracion: 0, sin_determinar: 0 },
  sincronizacion: [{ tipo: "Lead", total: 2000, leido: T0, falla: null }, { tipo: "Client", total: 1540, leido: null, falla: "Falta el permiso en 21Online" }], consultasMes: 3200, consultasTope: 100000 };

test("Dirección: ve lo registrado, compara lo mismo y no presume lo que no mide", async ({ page }) => {
  const { w } = await montar(page); w.extra["GET /direccion"] = () => ({ cuerpo: D }); await page.goto("/"); await page.getByRole("link", { name: "Ver 21Online" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Lo que pasa en 21Online" })).toBeVisible(); await expect(page.getByText("3 más que la semana pasada a esta altura")).toBeVisible(); await expect(page.getByText("Todavía no hay con qué comparar")).toBeVisible(); await expect(page.getByText("Sin medir")).toBeVisible();
  await expect(page.getByText("999 (no está en el inventario)")).toBeVisible(); await expect(page.getByText("Ya no está activa")).toBeVisible(); await expect(page.getByText("Con falla")).toBeVisible();
  await page.getByRole("button", { name: "Este mes" }).click(); await expect.poll(() => w.pedidos.filter((p) => p.ruta === "/direccion").at(-1)?.busca).toBe("?por=mes");
  for (const width of [360, 1280]) { await page.setViewportSize({ width, height: 800 }); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); if (process.env.FOTOS) await page.screenshot({ path: `${process.env.FOTOS}/direccion-${width}.png`, fullPage: true }); }
});
test("Dirección: cómo va la operación, y lo que no consta se dice", async ({ page }) => {
  const { w } = await montar(page); w.extra["GET /direccion"] = () => ({ cuerpo: D }); w.extra["GET /direccion/operacion"] = () => ({ cuerpo: [{ nombre: "Fichas a asesores", nota: "Últimas 24 horas", ruta: "/inteligencia/piloto", cuantos: { CONFIRMADA: 4, DESCONOCIDO: 1, REQUIERE: 2 } }, { nombre: "Órdenes del robot", nota: "Nada abierto", ruta: "/asignaciones", cuantos: {} }] }); await page.goto("/direccion");
  const x = page.getByRole("region", { name: "Cómo va la operación" }); await expect(x.locator(".etq")).toHaveText(["Requiere a alguien: 2", "No se sabe: 1", "Confirmada: 4"]); await expect(x.getByText("Nada por ahora")).toBeVisible(); await expect(x.getByRole("link", { name: "Fichas a asesores" })).toHaveAttribute("href", "/inteligencia/piloto");
  await page.setViewportSize({ width: 360, height: 800 }); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
test("Dirección: Gerencia y asesoras no la ven ni la piden", async ({ page }) => { const { w } = await montar(page, { rol: "OFICINA" }); await page.goto("/direccion"); await expect(page.getByText("No tiene permiso")).toBeVisible(); expect(w.pedidos.some((p) => p.ruta === "/direccion")).toBe(false); });
test("Propiedades: más datos de 21Online y filtro por captador", async ({ page }) => {
  const { w } = await montar(page); const p = w.propiedades[0]; w.extra[`GET /propiedades/${p.id}/21online`] = () => ({ cuerpo: [{ nombre: "Amenidades", valor: "Alberca, Gimnasio" }] }); await page.goto("/propiedades");
  await page.getByRole("button", { name: new RegExp(p.titulo) }).first().click(); await expect(page.getByRole("dialog").getByText("Alberca, Gimnasio")).toBeVisible(); await page.keyboard.press("Escape");
  await page.getByLabel("Captador").selectOption("ninguno"); await expect(page.locator(".ag-count")).toHaveText(new RegExp(`^${w.propiedades.filter((x) => x.captadorId === null).length} `));
});
test("Dirección: filtra y enseña los registros de cada cifra", async ({ page }) => {
  const { w } = await montar(page); w.extra["GET /direccion"] = () => ({ cuerpo: D }); w.extra["GET /direccion/registros"] = () => ({ cuerpo: [{ id: 1, nombre: "=Cliente QA", entro: T0, medio: null, asesora: null, propiedad: "QA-1", etapa: "Nuevo" }] }); await page.goto("/direccion");
  await expect(page.getByRole("link", { name: /Datos por revisar 11 2 de prioridad alta/ })).toHaveAttribute("href", "/calidad"); await expect(page.getByRole("link", { name: /Días sin guardia completa 29/ })).toBeVisible(); await expect(page.getByRole("link", { name: /propiedades por ofrecer 4/ })).toBeVisible();
  await page.getByLabel("Por dónde llegó").selectOption("Portal"); await page.getByLabel("Asesora").selectOption("ninguna"); await expect.poll(() => w.pedidos.filter((p) => p.ruta === "/direccion").at(-1)?.busca).toBe("?por=semana&canal=Portal&asesora=ninguna");
  await page.getByRole("button", { name: /Abiertos sin responsable/ }).click(); const v = page.getByRole("dialog"); await expect(v.getByRole("link", { name: "=Cliente QA" })).toHaveAttribute("href", "/clientes/1"); expect(w.pedidos.at(-1)?.busca).toContain("que=sinResponsable");
  const baja = page.waitForEvent("download"); await v.getByRole("button", { name: "Descargar para Excel" }).click(); expect((await baja).suggestedFilename()).toMatch(/^prospectos-.*csv$/); await page.keyboard.press("Escape");
  const todo = page.waitForEvent("download"); await page.getByRole("button", { name: "Descargar para Excel" }).click(); expect((await todo).suggestedFilename()).toBe("tablero-2026-12-21.csv"); await page.emulateMedia({ media: "print" }); await expect(page.getByRole("button", { name: "Imprimir o PDF" })).toBeHidden(); await expect(page.getByText("Prospectos recibidos").first()).toBeVisible(); await page.emulateMedia({ media: "screen" });
  await page.getByRole("button", { name: "Otras fechas" }).click(); await page.getByLabel("Desde").fill("2026-12-22"); await page.getByLabel("Hasta").fill("2026-12-01"); await expect(page.getByText("La primera fecha debe ir antes")).toBeVisible();
});
test("Integraciones: dice cómo está cada una y qué hacer", async ({ page }) => {
  await montar(page); await page.setViewportSize({ width: 360, height: 800 }); await page.goto("/ajustes?ver=integraciones"); await expect(page.getByText("Necesita atención")).toBeVisible(); await expect(page.getByText("Esperar la siguiente lectura")).toBeVisible(); await expect(page.getByText("Lectura sospechosa: prospectos")).toBeVisible(); await expect(page.getByText("Falta un día completo")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); if (process.env.FOTOS) await page.screenshot({ path: `${process.env.FOTOS}/estado.png`, fullPage: true });
});
