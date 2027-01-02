import { expect, test } from "@playwright/test";

/** Antes comparaba con el diseño original; Dirección pidió rediseñarla el 1 de enero de 2027. Ahora comprueba que en cada tamaño todo quepa, sin barras ni textos cortados. FOTOS=carpeta guarda la imagen. */
const TAMANOS = [[1280, 720], [1366, 768], [1920, 1080], [2560, 1440], [3840, 2160], [1080, 1920], [2160, 3840], [1024, 768]];
const temas = ["anio_nuevo", "normal", "muertos"];
for (const [w, h] of TAMANOS) test(`pantalla TV: todo cabe y se lee en ${w}×${h}`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h });
  for (const tema of temas) {
    await page.goto("about:blank"); await page.goto(`/tv#previa=${tema}&titulo=${encodeURIComponent("Día Internacional de la Mujer")}&mensaje=${encodeURIComponent("Reconocemos a las mujeres que construyen esta oficina todos los días.")}&intensidad=ALTA`); await page.evaluate(() => document.fonts.ready);
    await expect.poll(() => page.evaluate(() => {
      const mal: string[] = [], r = (e: Element) => e.getBoundingClientRect(); if (document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight) mal.push("barras");
      for (const e of document.querySelectorAll("#pantalla > *, .columna, .ficha, .ficha > *, .cuantos li, .reloj, .saludo p, .conexion")) { const x = r(e); if (x.width && (x.left < 0 || x.top < 0 || x.right > innerWidth + 1 || x.bottom > innerHeight + 1)) mal.push(`fuera ${e.className || e.id}`); }
      for (const f of document.querySelectorAll(".ficha")) { const t = f.querySelector(".ficha-tiempo")!; if (r(f).width && r(t).bottom > r(f).bottom) mal.push("ficha cortada"); if (r(f).width && r(f.querySelector(".ficha-asesor")!).bottom > r(t).top + 1) mal.push("ficha encimada"); }
      for (const c of document.querySelectorAll(".columna")) { const t = c.querySelector<HTMLElement>(".tarjeta"); if (t && r(t).width && r(t).bottom > r(c).bottom + 1) mal.push("tarjeta cortada"); }
      return mal;
    })).toEqual([]);
    if (process.env.FOTOS) await page.screenshot({ path: `${process.env.FOTOS}/tv-${tema}-${w}x${h}.png` });
  }
});
