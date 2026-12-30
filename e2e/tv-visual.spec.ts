import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/** Contra el diseño que entregó la oficina: mismos datos, misma hora y misma página de tarjetas. ORIGINAL = carpeta de c21-pantalla-tv. */
const DE = process.env.ORIGINAL ?? "", FOTOS = process.env.FOTOS;
test.skip(!DE, "Falta la carpeta del diseño original");
const TIPO: Record<string, string> = { css: "text/css", js: "text/javascript", png: "image/png", woff2: "font/woff2" };
const fuera = "#anuncio.visible";
async function abre(page: Page, original: boolean) {
  await page.clock.install({ time: new Date("2026-12-22T17:00:00Z") });
  await page.route("**/tv/js/datos.js", (r) => r.fulfill({ contentType: "text/javascript", body: "" })); // solo el diseño: los datos se entregan a mano y van sin «Entró», la única diferencia a propósito
  if (original) await page.route("**/original/**", (r) => { const f = new URL(r.request().url()).pathname.replace("/original/", "") || "index.html"; const c = readFileSync(join(DE, f)); return r.fulfill(f === "index.html" ? { contentType: "text/html", body: c.toString("utf8").replace('<script src="js/demo.js"></script>', "") } : { contentType: TIPO[f.split(".").pop()!], body: c }); });
  await page.goto(original ? "/original/" : "/tv"); await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => {
    const T = (window as unknown as { PantallaTV: { actualizar(d: unknown): void; conexion(x: boolean): void } }).PantallaTV, nombres = ["Laura M.", "Óscar V.", "Renata I.", "Tomás Q."], prospectos: Record<string, unknown[]> = {};
    ["nuevo", "contactado", "calificado", "visita", "propuesta", "negociacion"].forEach((e, i) => { prospectos[e] = Array.from({ length: [20, 20, 9, 3, 1, 0][i] }, (_, j) => ({ id: e + j, nombre: nombres[(i + j) % 4], origen: ["WhatsApp", "Portal nacional de la marca", null][j % 3], asesor: j % 4 ? "Paola Rentería" : null, operacion: j % 2 ? "Compra" : null, zona: j % 2 ? "Lomas de Cuernavaca, sección larga" : null, ultimoSeguimiento: j % 3 ? new Date(Date.now() - (j * 31 + 1) * 3600000).toISOString() : null })); });
    T.actualizar({ conteos: { nuevo: 718, contactado: 1410, calificado: 61, visita: 17, propuesta: 6, negociacion: 8, cerrado_ganado: 26, cerrado_perdido: 84, otro: 80 }, prospectos, cierres: { recientes: [{ titulo: "Casa Las Palmas", asesor: "Paola Rentería" }, { titulo: "Terreno Del Bosque", asesor: "Diego Olvera" }] }, captaciones: { total: 9, recientes: [{ titulo: "Local Centro", asesor: null }] } }); T.conexion(true);
  });
  await page.clock.pauseAt(new Date("2026-12-22T17:00:10Z")); await page.waitForTimeout(2200);
}
const iguales = (page: Page, a: Buffer, b: Buffer) => page.evaluate(async ([x, y]) => {
  const px = async (t: string) => { const i = await createImageBitmap(await (await fetch("data:image/png;base64," + t)).blob()), c = new OffscreenCanvas(i.width, i.height).getContext("2d")!; c.drawImage(i, 0, 0); return c.getImageData(0, 0, i.width, i.height).data; };
  const [m, n] = [await px(x), await px(y)]; if (m.length !== n.length) return { d: -1, max: 255 }; let d = 0, max = 0; for (let i = 0; i < m.length; i += 4) { const x = Math.max(Math.abs(m[i] - n[i]), Math.abs(m[i + 1] - n[i + 1]), Math.abs(m[i + 2] - n[i + 2])); if (x) d++; max = Math.max(max, x); } return { d, max };
}, [a.toString("base64"), b.toString("base64")]);

/** Hasta 4 de 255 en un canal es redondeo del navegador al suavizar la letra: no se ve. */
for (const [w, h] of [[1280, 720], [1366, 768], [1920, 1080], [2560, 1440], [3840, 2160], [1080, 1920], [2160, 3840], [1024, 768]]) test(`pantalla TV idéntica al diseño original: ${w}×${h}`, async ({ browser }) => {
  test.setTimeout(120_000); const nuevo = () => browser.newContext({ viewport: { width: w, height: h }, baseURL: test.info().project.use.baseURL, timezoneId: "America/Mexico_City", locale: "es-MX" }), cs = [await nuevo(), await nuevo(), await nuevo()], [o, n, lienzo] = await Promise.all(cs.map((c) => c.newPage())); await abre(o, true); await abre(n, false);
  const foto = async (que: string) => { const [a, b] = [await o.screenshot(), await n.screenshot()]; const { d, max } = await iguales(lienzo, a, b); console.log(`${w}×${h} ${que}: ${d} píxeles, diferencia máxima ${max} de 255`); if (FOTOS) { const { writeFileSync } = await import("node:fs"); writeFileSync(join(FOTOS, `${w}x${h}-${que}-original.png`), a); writeFileSync(join(FOTOS, `${w}x${h}-${que}-salvia.png`), b); } expect.soft(max, `${que}: ${d} píxeles distintos`).toBeLessThanOrEqual(4); };
  await foto("tablero"); expect(await n.evaluate(() => [document.documentElement.scrollWidth <= innerWidth, document.documentElement.scrollHeight <= innerHeight])).toEqual([true, true]);
  for (const x of [o, n]) { await x.clock.runFor(3_700); await x.waitForTimeout(900); } await foto("segunda-pagina");
  for (const x of [o, n]) { await x.evaluate(() => { const T = (window as unknown as { PantallaTV: Record<string, (d: unknown) => void> }).PantallaTV; T.nuevoLead({ id: "nuevo0", nombre: "Laura M.", origen: "WhatsApp", operacion: "Compra", zona: "Centro", asesor: "Paola Rentería" }); }); await expect(x.locator(fuera)).toBeVisible(); await x.waitForTimeout(1800); } await foto("aviso");
  for (const x of [o, n]) { await x.clock.runFor(9_700); await x.evaluate(() => { const T = (window as unknown as { PantallaTV: Record<string, (d: unknown) => void> }).PantallaTV; T.nuevoCierre({ titulo: "Casa Las Palmas", asesor: "Paola Rentería" }); }); await expect(x.locator(fuera)).toBeVisible(); await x.waitForTimeout(1800); } await foto("cierre"); await Promise.all(cs.map((c) => c.close()));
});
