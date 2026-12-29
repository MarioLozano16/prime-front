import { expect, test } from "@playwright/test";
import { montar, T0 } from "./servidor";

const D = { por: "semana", desde: "2026-12-21", hasta: T0, registrosDesde: "2026-07-01", prospectos: { total: 12, anterior: 9 }, clientesNuevos: { total: 5, anterior: null }, clientes: 1540, yaTenianRegistro: 4, sinTelefono: 1, sinPropiedad: 8, sinMedio: 2, abiertos: 310, sinResponsable: 13,
  serie: [{ desde: "2026-12-14", prospectos: 20, clientes: 9 }, { desde: "2026-12-21", prospectos: 12, clientes: 5 }], canales: [{ canal: "WhatsApp", total: 9, anterior: 6 }, { canal: "Un medio con un nombre larguísimo de portal", total: 3, anterior: 3 }],
  equipo: [{ nombre: "Beto Captador", activa: true, recibidos: 7, abiertos: 40, propiedades: 22 }, { nombre: "Persona Que Se Fue", activa: false, recibidos: 0, abiertos: 3, propiedades: 0 }], interes: [{ id: 1, clave: "QA-1", titulo: "Casa QA", prospectos: 3 }, { id: null, clave: "999", titulo: null, prospectos: 1 }],
  inventario: { disponibles: 131, venta: 100, renta: 31, sin_captadora: 6, sin_foto: 0, sin_descripcion: 2 }, asignaciones: { encendida: false, evaluadas: 0, correctas: 0, incorrectas: 0, por_configuracion: 0, sin_determinar: 0 },
  sincronizacion: [{ tipo: "Lead", total: 2000, leido: T0, falla: null }, { tipo: "Client", total: 1540, leido: null, falla: "Falta el permiso en 21Online" }], consultasMes: 3200, consultasTope: 100000 };

test("Dirección: ve lo registrado, compara lo mismo y no presume lo que no mide", async ({ page }) => {
  const { w } = await montar(page); w.extra["GET /direccion"] = () => ({ cuerpo: D }); await page.goto("/"); await page.getByRole("link", { name: "Ver 21Online" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Lo que pasa en 21Online" })).toBeVisible(); await expect(page.getByText("3 más que la semana pasada a esta altura")).toBeVisible(); await expect(page.getByText("Todavía no hay con qué comparar")).toBeVisible(); await expect(page.getByText("Sin medir")).toBeVisible();
  await expect(page.getByText("999 (no está en el inventario)")).toBeVisible(); await expect(page.getByText("Ya no está activa")).toBeVisible(); await expect(page.getByText("Con falla")).toBeVisible();
  await page.getByRole("button", { name: "Este mes" }).click(); await expect.poll(() => w.pedidos.filter((p) => p.ruta === "/direccion").at(-1)?.busca).toBe("?por=mes");
  for (const width of [360, 1280]) { await page.setViewportSize({ width, height: 800 }); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); if (process.env.FOTOS) await page.screenshot({ path: `${process.env.FOTOS}/direccion-${width}.png`, fullPage: true }); }
});
test("Dirección: Gerencia y asesoras no la ven ni la piden", async ({ page }) => { const { w } = await montar(page, { rol: "OFICINA" }); await page.goto("/direccion"); await expect(page.getByText("No tiene permiso")).toBeVisible(); expect(w.pedidos.some((p) => p.ruta === "/direccion")).toBe(false); });
test("Propiedades: más datos de 21Online y filtro por captador", async ({ page }) => {
  const { w } = await montar(page); const p = w.propiedades[0]; w.extra[`GET /propiedades/${p.id}/21online`] = () => ({ cuerpo: [{ nombre: "Amenidades", valor: "Alberca, Gimnasio" }] }); await page.goto("/propiedades");
  await page.getByRole("button", { name: new RegExp(p.titulo) }).first().click(); await expect(page.getByRole("dialog").getByText("Alberca, Gimnasio")).toBeVisible(); await page.keyboard.press("Escape");
  await page.getByLabel("Captador").selectOption("ninguno"); await expect(page.locator(".ag-count")).toHaveText(new RegExp(`^${w.propiedades.filter((x) => x.captadorId === null).length} `));
});
