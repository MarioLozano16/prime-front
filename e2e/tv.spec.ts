import { expect, test, type Page } from "@playwright/test";
import { montar, T0 } from "./servidor";

const p = (id: string, nombre: string, x = {}) => ({ id, nombre, origen: "WhatsApp", asesor: "Ana Prueba", operacion: "Compra", zona: "Centro", entrada: "2026-12-22T16:00:00Z", ...x });
type P = ReturnType<typeof p>;
const datos = (nuevo: P[], contactado: P[] = [], ganados = 2) => ({ conteos: { nuevo: nuevo.length, contactado: 1410 + contactado.length, calificado: 0, visita: 0, propuesta: 0, negociacion: 0, cerrado_ganado: ganados, cerrado_perdido: 4, otro: 3 }, prospectos: { nuevo, contactado, calificado: [], visita: [], propuesta: [], negociacion: [] }, cierres: { recientes: [{ titulo: "Casa Centro", asesor: "Ana Prueba" }] }, captaciones: { total: 0, recientes: [] } });
const vista = (version: string, d: unknown, avisos: unknown[] = [], enVivo = true) => ({ cuerpo: { version, enVivo, datos: d, avisos } });
async function abrir(page: Page, x = {}) { const m = await montar(page, x); let de: { estado?: number; cuerpo?: unknown } = vista("a", datos([p("1", "Laura M.")])); m.w.extra["GET /tv"] = () => de; return { ...m, pon: (r: typeof de) => { de = r; }, pasa: () => page.clock.runFor(15_500) }; }

test("pantalla TV: dibuja lo real, no anuncia lo viejo y avisa una sola vez lo nuevo", async ({ page }) => {
  const errores: string[] = []; page.on("pageerror", (e) => errores.push(e.message)); page.on("console", (m) => { if (m.type() === "error") errores.push(m.text()); });
  const { w, pon, pasa } = await abrir(page); const viejo = { id: "L0", tipo: "LEAD", en: T0, prospecto: p("0", "Viejo Q."), cierre: null }; pon(vista("a", datos([p("1", "Laura M."), p("2", "Pedro S.", { asesor: null, entrada: null })]), [viejo]));
  await page.goto("/tv"); await expect(page.locator("#conexion")).toHaveText("En vivo"); await expect(page.locator("#total")).toHaveText("1,421"); await expect(page.getByText("Entró hace 1 h")).toBeVisible(); await expect(page.getByText("Sin fecha de entrada")).toBeVisible(); await expect(page.getByText("Sin seguimiento")).toHaveCount(0); await expect(page.getByText("Aún no hay captaciones")).toBeVisible();
  await expect(page.locator("#anuncio")).not.toHaveClass(/visible/); await expect(page.locator("nav, button, .jlhead")).toHaveCount(0);
  const nuevo = { id: "L3", tipo: "LEAD", en: T0, prospecto: p("3", "Renata I."), cierre: null }; pon(vista("b", datos([p("3", "Renata I."), p("1", "Laura M.")]), [viejo, nuevo])); await pasa();
  await expect(page.locator("#anuncio")).toHaveClass(/visible lead/); await expect(page.locator("#anuncio-nombre")).toHaveText("Renata I."); await expect(page.locator("#anuncio-asesor")).toHaveText("Atiende Ana Prueba"); await page.clock.runFor(10_000); await expect(page.locator("#anuncio")).not.toHaveClass(/visible/);
  // Cambió de etapa y de asesora: se mueve, sin otro aviso.
  pon(vista("c", datos([p("1", "Laura M.")], [p("3", "Renata I.", { asesor: "Beto Prueba" })]), [nuevo])); await pasa(); await expect(page.locator("#tablero .columna").nth(1).getByText("Beto Prueba")).toBeVisible(); await expect(page.locator("#tablero .columna").nth(0).getByText("Renata I.")).toHaveCount(0); await expect(page.locator("#anuncio")).not.toHaveClass(/visible/);
  // La que no cambió no trae datos: se pide con su versión.
  pon(vista("c", null, [nuevo])); await pasa(); await expect.poll(() => w.pedidos.at(-1)!.busca).toBe("?version=c"); await expect(page.getByText("Laura M.")).toBeVisible();
  pon(vista("d", datos([p("1", "Laura M.")], [], 3), [nuevo, { id: "C3", tipo: "CIERRE", en: T0, prospecto: null, cierre: { titulo: "Casa Centro", asesor: "Ana Prueba" } }])); await pasa(); await expect(page.locator("#anuncio")).toHaveClass(/visible cierre/); await expect(page.locator("#anuncio-tipo")).toHaveText("¡Cierre!");
  expect(errores).toEqual([]);
});
test("pantalla TV: si se cae conserva lo último, se recupera sola y no junta pedidos", async ({ page }) => {
  const { w, pon, pasa } = await abrir(page); await page.goto("/tv"); await expect(page.locator("#conexion")).toHaveText("En vivo");
  pon({ estado: 502, cuerpo: {} }); await pasa(); await expect(page.locator("#conexion")).toHaveText("Sin conexión, reintentando"); await expect(page.getByText("Laura M.")).toBeVisible(); await expect(page.locator("#total")).toHaveText("1,420");
  pon(vista("a", null)); await pasa(); await expect(page.locator("#conexion")).toHaveText("En vivo"); pon(vista("a", null, [], false)); await pasa(); await expect(page.locator("#conexion")).toHaveText("Sin conexión, reintentando");
  const antes = w.pedidos.length; await page.clock.runFor(5_000); expect(w.pedidos.length - antes).toBeLessThanOrEqual(1);
});
test("pantalla TV: renueva la sesión sin molestar y, si ya no hay, retira los datos y pide entrar", async ({ page }) => {
  const { w, pon, pasa, ordenes } = await abrir(page); await page.goto("/tv"); await expect(page.getByText("Laura M.")).toBeVisible();
  let sesion = false; w.extra["GET /auth/yo"] = () => ({ estado: sesion ? 200 : 401, cuerpo: {} }); w.extra["POST /auth/refrescar"] = () => { sesion = true; return { estado: 204 }; }; w.extra["GET /tv"] = () => (sesion ? vista("a", null) : { estado: 401 }); await pasa(); await expect.poll(() => ordenes("/auth/refrescar").length).toBe(1); expect(ordenes("/auth/refrescar")[0].csrf).toBe("ficha-csrf"); await expect(page.locator("#conexion")).toHaveText("En vivo"); await expect(page.getByText("Laura M.")).toBeVisible();
  w.extra = { "GET /tv": () => ({ estado: 401 }) }; w.rol = null; void pon; await pasa(); await page.waitForURL("**/tv/entrar"); await expect(page.getByText("Laura M.")).toHaveCount(0); await expect(page.getByLabel(/correo/i)).toBeVisible();
});
test("pantalla TV: se abre desde el menú en otra pestaña y solo la ve quien puede", async ({ page }) => {
  const { w } = await montar(page); await page.goto("/"); await page.getByRole("button", { name: /Menú y opciones/ }).click(); const a = page.getByRole("link", { name: /^Pantalla TV/ }); await expect(a).toHaveAttribute("target", "_blank"); await expect(a).toHaveAttribute("href", "/tv");
  w.rol = "ASESOR"; w.asesorId = 7; await page.goto("/"); await page.getByRole("button", { name: /Menú y opciones/ }).click(); await expect(page.getByRole("link", { name: /^Pantalla TV/ })).toHaveCount(0);
  w.extra["GET /tv"] = () => ({ estado: 403, cuerpo: {} }); await page.goto("/tv"); await page.waitForURL("**/tv/entrar"); await expect(page.getByText("Esta cuenta no puede ver la pantalla.")).toBeVisible();
});
