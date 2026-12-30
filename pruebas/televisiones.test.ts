import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { puedeVer } from "../lib/permisos";
import { codigo, comoEsta, mide, type Televisor } from "../lib/televisiones";

const t = (x: Partial<Televisor>) => ({ estado: "ACTIVA", conectada: true, vista_en: "2026-12-30T16:00:00Z", ...x }) as Televisor;
test("el estado de cada televisión no presume lo que no se sabe", () => {
  expect([comoEsta(t({}), true)[0], comoEsta(t({}), false)[0], comoEsta(t({ conectada: false }), true)[0], comoEsta(t({ vista_en: null, conectada: false }), true)[0], comoEsta(t({ estado: "SUSPENDIDA" }), true)[0], comoEsta(t({ estado: "REVOCADA" }), true)[0]]).toEqual(["En línea", "Información atrasada", "Sin conexión", "Esperando a la televisión", "Suspendida", "Desvinculada"]);
  expect([mide("1080x1920"), mide("1920x1080"), mide(null)]).toEqual(["1080 × 1920, vertical", "1920 × 1080, horizontal", "Sin dato"]);
});
test("el código se acomoda como se escriba", () => { expect([codigo("bcdf ghjk"), codigo("bcd"), codigo("BCDF-GHJK9"), codigo("<b>")]).toEqual(["BCDF-GHJK", "BCD", "BCDF-GHJK", "B"]); });
test("solo Dirección y Administración gestionan televisiones", () => {
  expect((["ADMIN", "DIRECCION", "OFICINA", "ASESOR", "CONSULTA"] as const).map((rol) => puedeVer("/televisiones", { rol, demo: false }))).toEqual([true, true, false, false, false]); expect(puedeVer("/televisiones", { rol: "ADMIN", demo: true })).toBe(false);
});
test("el diseño que entregó la oficina sigue intacto", () => {
  const h = (f: string) => createHash("sha256").update(readFileSync(`public/tv/${f}`, "utf8").replace(/\r\n/g, "\n")).digest("hex").slice(0, 16);
  expect(Object.fromEntries(["css/pantalla.css", "js/pantalla.js", "js/sonido.js", "js/config.js"].map((f) => [f, h(f)]))).toMatchInlineSnapshot(`
    {
      "css/pantalla.css": "3c4cdecb7911c8ce",
      "js/config.js": "26d9c82b8e61a86b",
      "js/pantalla.js": "831c90013627bf57",
      "js/sonido.js": "9aa931744ba76bcc",
    }
  `);
});
