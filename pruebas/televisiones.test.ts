import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { puedeVer } from "../lib/permisos";
import { codigo, comoEsta, diaMes, mide, previa, type Ajustes, type Televisor } from "../lib/televisiones";

const t = (x: Partial<Televisor>) => ({ estado: "ACTIVA", conectada: true, vista_en: "2026-12-30T16:00:00Z", ...x }) as Televisor;
test("el estado de cada televisión no presume lo que no se sabe", () => {
  expect([comoEsta(t({}), true)[0], comoEsta(t({}), false)[0], comoEsta(t({ conectada: false }), true)[0], comoEsta(t({ vista_en: null, conectada: false }), true)[0], comoEsta(t({ estado: "SUSPENDIDA" }), true)[0], comoEsta(t({ estado: "REVOCADA" }), true)[0]]).toEqual(["En línea", "Información atrasada", "Sin conexión", "Esperando a la televisión", "Suspendida", "Desvinculada"]);
  expect([mide("1080x1920"), mide("1920x1080"), mide(null)]).toEqual(["1080 × 1920, vertical", "1920 × 1080, horizontal", "Sin dato"]);
});
test("el código se acomoda como se escriba", () => { expect([codigo("bcdf ghjk"), codigo("bcd"), codigo("BCDF-GHJK9"), codigo("<b>")]).toEqual(["BCDF-GHJK", "BCD", "BCDF-GHJK", "B"]); });
test("solo Dirección y Administración gestionan televisiones", () => {
  expect((["ADMIN", "DIRECCION", "OFICINA", "ASESOR", "CONSULTA"] as const).map((rol) => puedeVer("/televisiones", { rol, demo: false }))).toEqual([true, true, false, false, false]); expect(puedeVer("/televisiones", { rol: "ADMIN", demo: true })).toBe(false);
});
/** Sustituye a la huella del diseño original: Dirección pidió rediseñar la pantalla el 1 de enero de 2027. */
test("la televisión sabe vestir todos los temas que Salvia puede mandar y distingue cada estado sin depender del color", () => {
  const w: Record<string, unknown> = {}; for (const f of ["config", "escenas", "temas"]) new Function("window", "document", readFileSync(`public/tv/js/${f}.js`, "utf8"))(w, {});
  const temas = (w.TemasTV as { claves: string[] }).claves, estados = Object.values((w.CONFIG_TV as { estados: Record<string, { nombre: string; figura: string }> }).estados);
  expect(temas).toEqual(expect.arrayContaining(["normal", "anio_nuevo", "reyes", "san_valentin", "mujer", "primavera", "semana_santa", "nino", "madres", "maestro", "padre", "verano", "patrias", "otono", "halloween", "muertos", "revolucion", "navidad", "fin_de_anio", "aniversario", "cumpleanos", "reconocimiento", "meta", "evento", "inicio_anio", "constitucion", "bandera", "expropiacion", "trabajo", "independencia", "cierre_anio", "posadas"]));
  expect([estados.length, new Set(estados.map((e) => e.nombre)).size, new Set(estados.map((e) => e.figura)).size]).toEqual([10, 10, 10]);
});
test("cada día del año tiene su ambiente: fijo ese día, distinto al de la víspera y con todos los trazos bien hechos", () => {
  const w: Record<string, unknown> = {}; for (const f of ["escenas", "temas"]) new Function("window", "document", readFileSync(`public/tv/js/${f}.js`, "utf8"))(w, {});
  const t = w.TemasTV as { claves: string[]; deDia: (t: string, d: string) => { escena: string; colores: string[] } }, escenas = w.EscenasTV as Record<string, () => [string, string | number, number][]>;
  const dias = Array.from({ length: 731 }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10)); expect(dias).toContain("2028-02-29");
  const ve = dias.map((d) => t.deDia("normal", d)); expect(new Set(ve.map((x) => x.escena)).size).toBe(12); ve.forEach((x, i) => { if (i) expect(x).not.toEqual(ve[i - 1]); }); expect(t.deDia("normal", dias[5])).toEqual(ve[5]);
  for (const tema of t.claves) for (const d of dias.slice(0, 24)) { const v = t.deDia(tema, d); for (const [trazo, color] of escenas[v.escena]()) { expect(trazo, v.escena).toMatch(/^M[-\d.\sA-Za-z]+$/); expect(trazo, v.escena).not.toMatch(/NaN|undefined|Infinity|--|e-/); if (typeof color === "number") expect(v.colores[color], tema).toMatch(/^#/); } }
});
test("la vista previa va después del «#» y no lleva lo vacío", () => {
  const a = { modo: "AUTO", tema: null, hasta: null, titulo: null, mensaje: null, intensidad: "MEDIA", animaciones: false, mensajes: ["Hola & adiós"], oculta: [], fiestas: {}, eventos: [] } as Ajustes;
  expect(previa(a, { tema: "navidad", titulo: "¡Feliz Navidad!" })).toBe("/tv#previa=navidad&titulo=%C2%A1Feliz%20Navidad!&intensidad=MEDIA&animaciones=no&mensajes=Hola%20%26%20adi%C3%B3s"); expect([diaMes("01-04"), diaMes("2027-03-28")]).toEqual(["4 de enero", "28 de marzo"]);
});
