import { expect, test, type Page } from "@playwright/test";
import { montar, T0 } from "./servidor";

const p = (id: string, nombre: string, x = {}) => ({ id, nombre, origen: "WhatsApp", asesor: "Ana Prueba", operacion: "Compra", zona: "Centro", entrada: "2026-12-22T16:00:00Z", ...x });
type P = ReturnType<typeof p>;
const datos = (nuevo: P[], contactado: P[] = [], ganados = 2) => ({ conteos: { nuevo: nuevo.length, contactado: 1410 + contactado.length, calificado: 0, visita: 0, propuesta: 0, negociacion: 0, cerrado_ganado: ganados, cerrado_perdido: 4, otro: 3 }, prospectos: { nuevo, contactado, calificado: [], visita: [], propuesta: [], negociacion: [] }, cierres: { recientes: [{ titulo: "Casa Centro", asesor: "Ana Prueba" }] }, captaciones: { total: 0, recientes: [] } });
const vista = (version: string, d: unknown, avisos: unknown[] = [], enVivo = true, orden: unknown = null) => ({ cuerpo: { estado: "ACTIVA", orden, vista: { version, enVivo, al: T0, datos: d, avisos } } });
const SIN = { estado: 401, cuerpo: { estado: "SIN_VINCULO" } };
async function abrir(page: Page, x = {}) { const m = await montar(page, x); let de: { estado?: number; cuerpo?: unknown } = vista("a", datos([p("1", "Laura M.")])); m.w.extra["GET /tv/pantalla"] = () => de; return { ...m, pon: (r: typeof de) => { de = r; }, pasa: () => page.clock.runFor(15_500) }; }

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
  pon(vista("c", null, [nuevo])); await pasa(); await expect.poll(() => w.pedidos.at(-1)!.busca).toMatch(/^\?version=c&mide=1280x720&sonido=(true|false)&completa=false&app=[\d.]+$/); await expect(page.getByText("Laura M.")).toBeVisible();
  pon(vista("d", datos([p("1", "Laura M.")], [], 3), [nuevo, { id: "C3", tipo: "CIERRE", en: T0, prospecto: null, cierre: { titulo: "Casa Centro", asesor: "Ana Prueba" } }])); await pasa(); await expect(page.locator("#anuncio")).toHaveClass(/visible cierre/); await expect(page.locator("#anuncio-tipo")).toHaveText("¡Cierre!");
  expect(errores).toEqual([]);
});
test("pantalla TV: si se cae conserva lo último, se recupera sola y no junta pedidos", async ({ page }) => {
  const { w, pon, pasa } = await abrir(page); await page.goto("/tv"); await expect(page.locator("#conexion")).toHaveText("En vivo");
  pon({ estado: 502, cuerpo: {} }); await pasa(); await expect(page.locator("#conexion")).toHaveText("Sin conexión, reintentando"); await expect(page.getByText("Laura M.")).toBeVisible(); await expect(page.locator("#total")).toHaveText("1,420");
  pon(vista("a", null)); await pasa(); await expect(page.locator("#conexion")).toHaveText("En vivo"); pon(vista("a", null, [], false)); await pasa(); await expect(page.locator("#conexion")).toHaveText("Sin conexión, reintentando");
  const antes = w.pedidos.length; await page.clock.runFor(5_000); expect(w.pedidos.length - antes).toBeLessThanOrEqual(1);
});
test("pantalla TV: tras quince minutos sin conexión retira los datos y al volver no anuncia lo atrasado", async ({ page }) => {
  const { pon } = await abrir(page); await page.goto("/tv"); await expect(page.locator("#tapa")).toHaveClass("fuera"); pon({ estado: 502, cuerpo: {} }); await page.clock.runFor(10 * 60_000); await expect(page.getByText("Laura M.")).toBeVisible();
  await expect(async () => { await page.clock.runFor(61_000); await expect(page.getByRole("heading", { name: "Sin conexión" })).toBeVisible({ timeout: 300 }); }).toPass(); await expect(page.getByText("Laura M.")).toHaveCount(0);
  pon(vista("z", datos([p("9", "Renata I.")]), [{ id: "L9", tipo: "LEAD", en: T0, prospecto: p("9", "Renata I."), cierre: null }])); await expect(async () => { await page.clock.runFor(61_000); await expect(page.getByText("Renata I.").first()).toBeVisible({ timeout: 300 }); }).toPass(); await expect(page.locator("#tapa")).toHaveClass("fuera"); await expect(page.locator("#anuncio")).not.toHaveClass(/visible/);
});
test("pantalla TV: suspenderla quita los datos, reactivarla los devuelve, y una falla cualquiera no la desvincula", async ({ page }) => {
  const { pon, pasa } = await abrir(page); await page.goto("/tv"); await expect(page.getByText("Laura M.")).toBeVisible();
  pon({ cuerpo: { estado: "SUSPENDIDA" } }); await pasa(); await expect(page.getByRole("heading", { name: "Pantalla en pausa" })).toBeVisible(); await expect(page.getByText("Laura M.")).toHaveCount(0); pon(vista("a", datos([p("1", "Laura M.")]))); await pasa(); await expect(page.locator("#tapa")).toHaveClass("fuera"); await expect(page.getByText("Laura M.")).toBeVisible();
  for (const estado of [401, 403, 404, 500]) { pon({ estado, cuerpo: {} }); await page.clock.runFor(61_000); await expect(page.locator("#conexion")).toHaveText("Sin conexión, reintentando"); expect(page.url()).toMatch(/\/tv$/); }
});
test("pantalla TV: la recarga pedida se confirma primero y se cumple una sola vez", async ({ page }) => {
  const { w, pasa } = await abrir(page); let orden: unknown = null, cargas = 0; page.on("load", () => { cargas++; }); w.extra["GET /tv/pantalla"] = (x) => { if (x.busca.includes("recibida=o1")) orden = null; return vista("a", x.busca.includes("version=a") ? null : datos([p("1", "Laura M.")]), [], true, orden); };
  await page.goto("/tv"); await expect(page.getByText("Laura M.")).toBeVisible(); expect(cargas).toBe(1); orden = { id: "o1", que: "RECARGAR" }; await pasa(); await expect.poll(() => cargas).toBe(2); expect(w.pedidos.filter((x) => x.busca.includes("recibida=o1"))).toHaveLength(1); await expect(page.getByText("Laura M.")).toBeVisible(); await pasa(); await pasa(); expect(cargas).toBe(2);
});
test("pantalla TV: al desvincularla se van los datos y aparece el código; al autorizarla se abre sola", async ({ page }) => {
  const errores: string[] = []; page.on("pageerror", (e) => errores.push(e.message)); const { w, pon, pasa, ordenes } = await abrir(page); let n = 0, estado = "PENDIENTE"; w.extra["POST /tv/solicitud"] = () => ({ cuerpo: { codigo: `BCDF-GHJ${++n + 1}`, segundos: 300 } }); w.extra["GET /tv/solicitud"] = () => ({ cuerpo: { estado, segundos: 200 } });
  await page.goto("/tv"); await expect(page.getByText("Laura M.")).toBeVisible(); w.rol = "ADMIN"; pon(SIN); await pasa(); await page.waitForURL("**/tv/vincular"); await expect(page.getByText("Laura M.")).toHaveCount(0); await expect(page.locator("#clave")).toHaveText("BCDF-GHJ2"); await expect(page.locator("#qr svg")).toBeVisible(); await expect(page.locator("#resta")).toHaveText(/^Vence en [45]:\d\d$/); expect(ordenes("/tv/solicitud")[0].csrf).toBe("ficha-csrf");
  estado = "VENCIDA"; await page.clock.runFor(4_000); await expect(page.locator("#clave")).toHaveText("BCDF-GHJ3"); estado = "RECHAZADA"; await page.clock.runFor(4_000); await expect(page.getByRole("heading", { name: "No se autorizó esta televisión" })).toBeVisible(); estado = "PENDIENTE"; await page.keyboard.press("Enter"); await expect(page.locator("#clave")).toHaveText("BCDF-GHJ4");
  estado = "LISTA"; pon(vista("a", datos([p("1", "Laura M.")]))); await page.clock.runFor(4_000); await expect(page.getByRole("heading", { name: "Televisión vinculada" })).toBeVisible(); await page.clock.runFor(3_000); await page.waitForURL("**/tv"); await expect(page.getByText("Laura M.")).toBeVisible(); await expect(page.locator("#qr, #clave")).toHaveCount(0); expect(errores).toEqual([]);
});
test("pantalla TV: quien ya está vinculado y abre la dirección del código va directo a la pantalla", async ({ page }) => { const { ordenes } = await abrir(page); await page.goto("/tv/vincular"); await page.waitForURL("**/tv"); await expect(page.getByText("Laura M.")).toBeVisible(); expect(ordenes("/tv/solicitud")).toEqual([]); });
for (const [w, h] of [[1280, 720], [1366, 768], [1920, 1080], [3840, 2160], [1080, 1920], [2160, 3840]]) test(`vincular: el código cabe y se lee en ${w}×${h}`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h }); const { w: x, pon } = await abrir(page); pon(SIN); x.extra["POST /tv/solicitud"] = () => ({ cuerpo: { codigo: "WWWW-WWWW", segundos: 300 } }); x.extra["GET /tv/solicitud"] = () => ({ cuerpo: { estado: "PENDIENTE", segundos: 200 } }); await page.goto("/tv/vincular"); await expect(page.locator("#clave")).toHaveText("WWWW-WWWW"); await page.clock.runFor(2_000); await page.waitForTimeout(1200);
  for (const s of ["#titulo", "#ayuda", "#otro", "#qr", "#clave", "#resta"]) { const b = (await page.locator(s).boundingBox())!; expect(b.x >= 0 && b.y >= 0 && b.x + b.width <= w && b.y + b.height <= h, s).toBe(true); } expect(await page.locator("#clave").evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
  if (process.env.FOTOS) await page.screenshot({ path: `${process.env.FOTOS}/vincular-${w}x${h}.png` });
});
test("pantalla TV: se abre desde el menú en otra pestaña", async ({ page }) => {
  const { w } = await montar(page); await page.goto("/"); await page.getByRole("button", { name: /Menú y opciones/ }).click(); const a = page.getByRole("link", { name: /^Pantalla TV/ }); await expect(a).toHaveAttribute("target", "_blank"); await expect(a).toHaveAttribute("href", "/tv");
  w.rol = "ASESOR"; w.asesorId = 7; await page.goto("/"); await page.getByRole("button", { name: /Menú y opciones/ }).click(); await expect(page.getByRole("link", { name: /televisiones|Pantalla TV/ })).toHaveCount(0);
});
