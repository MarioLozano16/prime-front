import { expect, test } from "@playwright/test";
import { fila, montar, T0 } from "./servidor";

const CASO = { id: 5, regla: "PROSPECTO_SIN_ASESORA", categoria: "PROSPECTO", prioridad: "ALTA", registro: "clave-larguisima-de-un-registro-que-no-debe-desbordar-la-pantalla", titulo: "Laura Prueba", evidencia: "En 21Online no tiene asesora", ficha: 1, estado: "POR_REVISAR", desde: T0, revisada_por: null, revisada_en: null, resuelta_en: null, que: "Abierto y sin asesora", explicacion: "Nadie aparece como responsable.", accion: "Asígnenlo en 21Online." };
const RESUMEN = { alta: 61, media: 4, baja: 2, en_revision: 1, categorias: [], revision: { en: T0, quien: "Salvia", nuevas: 3, cerradas: 1, sin_revisar: "Cliente sin responsable" } };
async function calidad(page: Parameters<typeof montar>[0], x: Parameters<typeof montar>[1] = {}) {
  const m = await montar(page, x); m.w.extra["GET /calidad/resumen"] = () => ({ cuerpo: RESUMEN }); m.w.extra["GET /calidad"] = () => ({ cuerpo: { total: 61, hoja: 50, filas: [CASO], reglas: [{ regla: CASO.regla, categoria: "PROSPECTO", total: 61, que: CASO.que }] } });
  m.w.extra["GET /calidad/5/historia"] = () => ({ cuerpo: [{ antes: "RESUELTA", despues: "POR_REVISAR", nota: "El dato sigue igual o volvió a fallar", quien: "Salvia", en: T0 }] }); m.w.extra["PUT /calidad/5"] = () => ({}); m.w.extra["POST /calidad/revisar"] = () => ({ cuerpo: RESUMEN }); return m;
}
test("calidad: explica el caso, guarda el seguimiento y filtra", async ({ page }) => {
  const { w, ordenes } = await calidad(page); await page.goto("/calidad"); await expect(page.getByText("61", { exact: true })).toBeVisible(); await expect(page.getByText("No se pudo revisar por falta de información: Cliente sin responsable")).toBeVisible(); await expect(page.getByText("Hoja 1 de 2 · 61 en total")).toBeVisible();
  await page.getByRole("button", { name: /Laura Prueba/ }).click(); const d = page.getByRole("dialog"); await expect(d.getByText("Asígnenlo en 21Online.")).toBeVisible(); await expect(d.getByText("volvió a fallar")).toBeVisible(); await expect(d.getByRole("link", { name: "Abrir su ficha" })).toHaveAttribute("href", "/clientes/1");
  await d.getByLabel("Seguimiento").selectOption("NO_ES_PROBLEMA"); await d.getByLabel(/^Nota/).fill("Es de otra oficina"); await d.getByRole("button", { name: "Guardar" }).click(); await expect.poll(() => ordenes("/calidad/5")[0]?.cuerpo).toEqual({ estado: "NO_ES_PROBLEMA", nota: "Es de otra oficina" }); await expect(d).toHaveCount(0);
  await page.getByRole("button", { name: "Siguientes" }).click(); await expect.poll(() => w.pedidos.some((p) => p.ruta === "/calidad" && p.busca.includes("pagina=1"))).toBe(true); await page.getByLabel("Dónde").selectOption("PROSPECTO"); await expect.poll(() => w.pedidos.some((p) => p.busca.includes("categoria=PROSPECTO") && p.busca.includes("pagina=0"))).toBe(true);
  await page.getByRole("button", { name: "Revisar ahora" }).click(); await expect.poll(() => ordenes("/calidad/revisar").length).toBe(1);
});
test("calidad: sin revisar no presume ceros, y una asesora no entra", async ({ page }) => {
  const { w } = await calidad(page); w.extra["GET /calidad/resumen"] = () => ({ cuerpo: { alta: 0, media: 0, baja: 0, en_revision: 0, categorias: [], revision: null } }); await page.goto("/calidad"); await expect(page.getByText("Todavía no se ha hecho la primera revisión")).toBeVisible(); await expect(page.getByText("Prioridad alta")).toHaveCount(0);
  w.rol = "ASESOR"; w.asesorId = 7; w.pedidos.length = 0; await page.goto("/calidad"); await expect(page.getByText("No tiene permiso")).toBeVisible(); expect(w.pedidos.some((p) => p.ruta.startsWith("/calidad"))).toBe(false);
});
test("ficha: separa quién es quién y no presume quién contesta", async ({ page }) => {
  const { w } = await montar(page); w.extra["GET /leads/1/relaciones"] = () => ({ cuerpo: { en21: true, asesora_prospecto: "Ana Prospecto", medio: null, entro: T0, movimiento: T0, es_cliente: true, cliente_desde: "2026-03-01T17:00:00Z", asesoras_cliente: ["Caro Clienta"], captadora: "Dora Captadora", propiedad_estado: "CERRADA", contesto: null, otras: [{ ficha: 2, propiedad: "QA-9", etapa: "Contactado", entro: T0, medio: "Portal", asesora: "Ana Prospecto" }] } });
  await page.goto("/clientes/1"); for (const t of ["Caro Clienta", "Dora Captadora", "1 mar 2026", "No se puede comprobar", "En Salvia lo tiene Beto Asesor y en 21Online Ana Prospecto.", "ya no está disponible: cerrada"]) await expect(page.getByText(t)).toBeVisible(); await expect(page.getByRole("link", { name: "Propiedad QA-9" })).toHaveAttribute("href", "/clientes/2");
});
test("calidad y ficha: en el teléfono no se desbordan", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 }); await calidad(page, { leads: [fila()] }); for (const r of ["/calidad", "/clientes/1"]) { await page.goto(r); await expect(page.getByText("Laura Prueba").first()).toBeVisible(); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); }
  await page.goto("/calidad"); await page.getByRole("button", { name: /Laura Prueba/ }).click(); expect(await page.getByRole("dialog").evaluate((d) => d.scrollWidth - d.clientWidth)).toBeLessThanOrEqual(0);
});
