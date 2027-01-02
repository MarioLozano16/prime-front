import { describe, expect, it } from "vitest";
import { claveDe, clavesDe, enlace, llevaLiga, mensaje, PLANTILLAS, problema, sinEnlace } from "../lib/enlaces";
import { opera, publicita, puedeVer } from "../lib/permisos";
import { avance, CATEGORIAS, conclusiones, csv, deCuantos, explica, type Informe } from "../lib/supervision";
import type { Propiedad } from "../lib/tipos";

const GI = "GI-ABCDEF012345", OTRA = "GI-FFFFFF000000";
describe("enlaces de WhatsApp", () => {
  it("cada mensaje sugerido lleva la clave exacta y una sola propiedad", () => {
    for (const [k] of PLANTILLAS) { const t = mensaje(k, GI, null); expect(t).toContain(GI); expect(t).not.toContain("[CLAVE]"); expect(problema(t, GI, [GI, OTRA])).toBeNull(); }
    expect(mensaje("consulta", GI, null)).toBe(`Hola, me interesa la propiedad ${GI}. ¿Me podrían proporcionar más información?`);
  });
  it("las claves de solo números van con la liga de su ficha", () => {
    expect(llevaLiga("700001")).toBe(true); expect(llevaLiga(GI)).toBe(false);
    const t = mensaje("visita", "700001", "https://example.com/propiedad/700001"); expect(t).toContain("\nhttps://example.com/propiedad/700001"); expect(problema(t, "700001", ["700001", "70000"])).toBeNull();
  });
  it("usa la GI cuando se conoce y no confunde las dos claves de una misma propiedad", () => {
    const a = { id: 1, clave21: "700001", claveGi: "GI-1234567" } as Propiedad, b = { id: 2, clave21: "700002" } as Propiedad; expect(claveDe(a)).toBe("GI-1234567"); expect(claveDe(b)).toBe("700002");
    expect(problema("la GI-1234567 / 700001", "GI-1234567", clavesDe([a, b], 1))).toBeNull(); expect(problema("la 700002 y la GI-1234567", "700002", clavesDe([a, b], 2))).toContain("dos propiedades");
  });
  it("avisa si falta la clave, si hay dos o si la liga está acortada", () => {
    expect(problema("Hola, quiero informes", GI, [])).toContain("ya no tiene la clave"); expect(problema(`Hola, ${GI}9`, GI, [])).toContain("ya no tiene la clave");
    expect(problema(`Me interesan ${GI} y ${OTRA}`, GI, [GI, OTRA])).toContain("dos propiedades"); expect(problema(`${GI} https://bit.ly/x`, GI, [])).toContain("acortada");
  });
  it("el enlace conserva acentos, saltos y signos", () => {
    const t = `¿La ${GI}?\nA & B #1`, u = new URL(enlace("520000000000", t)); expect(u.origin + u.pathname).toBe("https://wa.me/520000000000"); expect(u.searchParams.get("text")).toBe(t);
  });
  it("no hay enlace para una retirada ni para una sin clave", () => {
    const p = (x: Partial<Propiedad>) => ({ estado: "ACTIVA", clave21: GI, ...x }) as Propiedad;
    expect(sinEnlace(p({}))).toBeNull(); expect(sinEnlace(p({ clave21: null }))).toContain("no la tiene activa"); expect(sinEnlace(p({ clave21: null, estado: "CERRADA" }))).toContain("Ya no está activa");
  });
});
describe("rol de Marketing", () => {
  it("solo entra a propiedades y a su cuenta", () => {
    const u = { rol: "MARKETING" as const, demo: false }; expect(publicita(u)).toBe(true); expect(opera(u)).toBe(false);
    for (const r of ["/", "/clientes", "/bandeja", "/asignaciones", "/finanzas", "/reportes", "/direccion", "/asesores"]) expect(puedeVer(r, u), r).toBe(false);
    expect(puedeVer("/propiedades", u)).toBe(true); expect(puedeVer("/ajustes", u)).toBe(true);
  });
});
describe("supervisión de 14 días", () => {
  const ini = "2026-12-30T20:00:00Z", fin = "2027-01-13T20:00:00Z", en = (t: string) => avance({ inicio: ini, fin }, Date.parse(t));
  it("cuenta los días sin pasarse, aunque cambie el año", () => {
    expect(en("2026-12-30T19:00:00Z")).toEqual({ van: 0, faltan: 14, por: 0 }); expect(en("2027-01-06T20:00:00Z")).toEqual({ van: 7, faltan: 7, por: 50 }); expect(en("2027-02-01T00:00:00Z")).toEqual({ van: 14, faltan: 0, por: 100 });
  });
  it("sin casos no inventa un porcentaje", () => {
    expect(deCuantos({ clave: "EFECTIVIDAD", parte: 0, de: 0 })).toBe("Sin casos todavía"); expect(deCuantos({ clave: "EFECTIVIDAD", parte: 3, de: 4 })).toBe("3 de 4 (75 %)"); expect(deCuantos({ clave: "MINUTOS_DETECCION", minutos: null })).toBe("Sin dato");
  });
  it("solo afirma un error cuando está comprobado", () => {
    const c = { propiedad: "QA-1", captador: "Beto", actual: "Caro", toca: "Beto" };
    for (const k of Object.keys(CATEGORIAS)) { const t = explica({ ...c, categoria: k }); expect(t.length, k).toBeGreaterThan(20); if (k !== "INCORRECTA") expect(t, k).not.toContain("evidencia suficiente"); }
    expect(explica({ ...c, categoria: "SIN_RESPONSABLE", actual: null })).toContain("no significa que lo hayan abandonado"); expect(explica({ ...c, categoria: "NUEVA_DEL_SERVIDOR" })).toContain("Falta información");
  });
  it("sin prospectos no concluye nada", () => expect(conclusiones({ resumen: { total: 0 }, canales: [] } as unknown as Informe)).toEqual(["Todavía no llega ningún prospecto en este periodo."]));
  it("el CSV conserva comas y acentos y no deja correr fórmulas", () => expect(csv([["Asesora", "a,b"], ["=1+1", null]])).toBe('\uFEFFAsesora,"a,b"\r\n"\'=1+1",\r\n'));
});
