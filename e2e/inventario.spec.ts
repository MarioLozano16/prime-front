import { expect, test } from "@playwright/test";
import { montar } from "./servidor";

const T = "2026-12-20T16:00:00Z";
const una = (x = {}) => ({ leadId: 1, cliente: "Cliente de prueba", asesora: "Beto Asesor", busca: "casa, en venta, en Sumiya", preguntar: ["su presupuesto"], preferencia: T, vigencia: "RECIENTE", propiedadId: 1, clave: "QA-1", titulo: "Casa en Sumiya", zona: "Sumiya", precio: 3500000, moneda: "MXN", operacion: "VENTA", razones: ["está en Sumiya"], noCumple: [], faltan: ["alberca"], estado: "POR_REVISAR", quien: null, revisadaEn: null, cambio: false, ...x });
const sinDesborde = async (page: import("@playwright/test").Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

test("inventario: los filtros extra están plegados y no mezclan monedas", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 }); const { w } = await montar(page), base = w.propiedades[0];
  w.propiedades = [{ ...base, terreno: 300, construccion: 200, alberca: true }, { ...base, id: 21, clave: "QA-21", titulo: "Casa en dólares", moneda: "USD", precio: 200000 }, { ...base, id: 22, clave: "QA-22", titulo: "Casa sin medidas", superficieM2: null, alberca: null }];
  await page.goto("/propiedades"); await expect(page.locator(".ag-card")).toHaveCount(3); await expect(page.getByLabel("Precio máximo")).toHaveCount(0); await expect(page.locator(".ag-card").first()).toContainText("300 m² terr."); await sinDesborde(page);
  await page.getByRole("button", { name: "Más filtros" }).click(); await page.getByLabel("Precio máximo").fill("4000000"); await expect(page.locator(".ag-card")).toHaveCount(2); await expect(page.getByText("1 con precio en otra moneda: no se compararon.")).toBeVisible();
  await page.getByLabel("Alberca").selectOption("si"); await expect(page.locator(".ag-card")).toHaveCount(1); await expect(page.getByText("1 más podrían servir")).toBeVisible(); await sinDesborde(page);
  await page.getByLabel("Incluir fichas que no indican lo que pido").check(); await expect(page.locator(".ag-card")).toHaveCount(2); await page.getByRole("button", { name: "Quitar filtros" }).click(); await expect(page.locator(".ag-card")).toHaveCount(3);
});
test("inventario: la ficha dice precios conocidos, parecidas y clientes que coinciden", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 }); const { w, ordenes } = await montar(page); let estado = "POR_REVISAR"; w.propiedades = [w.propiedades[0], { ...w.propiedades[0], id: 21, clave: "QA-21", titulo: "Otra casa" }];
  w.extra["GET /propiedades/1/detalle"] = () => ({ cuerpo: { precios: [{ antes: 3800000, despues: 3500000, en: T }], registroDesde: "2026-12-01T16:00:00Z", de21: true, leida: T, parecidas: [{ id: 21, clave: "QA-21", titulo: "Otra casa", zona: "Sumiya", precio: 3600000, moneda: "MXN", operacion: "VENTA", fotoUrl: null, razones: ["misma zona"] }] } });
  w.extra["GET /propiedades/1/coincidencias"] = () => ({ cuerpo: { total: 5, porRevisar: 5, antiguas: 2, cumplen: [una({ estado })], casi: [una({ leadId: 2, cliente: "Otro cliente", noCumple: ["pasa de su presupuesto"] })] } }); w.extra["POST /leads/1/coincidencias/1"] = (p) => { estado = String(p.cuerpo?.estado); return { cuerpo: null }; };
  await page.goto("/propiedades"); await page.getByRole("button", { name: /Casa en Sumiya/ }).click(); const d = page.getByRole("dialog");
  await expect(d.getByText("(bajó)")).toBeVisible(); await expect(d.getByText("los anteriores no se conocen")).toBeVisible(); await expect(d.getByText("Coincide con lo que buscan 5 clientes")).toBeVisible(); await expect(d.getByText("no quiere decir que esté interesado")).toBeVisible(); await expect(d.getByText("La ficha no lo indica:")).toHaveCount(2);
  expect(await d.evaluate((x) => x.scrollWidth - x.clientWidth)).toBeLessThanOrEqual(0); await d.getByRole("button", { name: "Descartar: Cliente de prueba" }).click(); await expect(d.getByRole("button", { name: "Volver a revisar: Cliente de prueba" })).toBeVisible(); expect(ordenes("/leads/1/coincidencias/1")[0].cuerpo).toEqual({ estado: "DESCARTADA" });
  await d.getByRole("button", { name: /Otra casa/ }).click(); await expect(page.getByRole("dialog").getByRole("heading", { name: "Otra casa" })).toBeVisible();
});
test("inventario: la ficha del cliente enseña propiedades y consulta no las ve", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 }); const { w } = await montar(page); w.extra["GET /leads/1/coincidencias"] = () => ({ cuerpo: { busca: "casa, en venta", preguntar: ["la zona"], preferencia: T, vigencia: "ANTIGUA", total: 1, porRevisar: 0, cumplen: [una({ vigencia: "ANTIGUA" })], casi: [] } });
  await page.goto("/clientes/1"); await expect(page.getByText("1 propiedad coincide")).toBeVisible(); await expect(page.getByText("confirme si sigue buscando")).toBeVisible(); await sinDesborde(page);
  w.rol = "CONSULTA"; await page.goto("/clientes/1"); await expect(page.getByText("Perfil de búsqueda")).toBeVisible(); await expect(page.getByText("Propiedades que coinciden")).toHaveCount(0);
});
