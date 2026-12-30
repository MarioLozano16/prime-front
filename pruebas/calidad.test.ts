import { describe, expect, it } from "vitest";
import { promueve } from "../lib/asignaciones";
import { ETIQUETAS, pedir, SIN_FILTRO, TIPOS } from "../lib/calidad";
import { trajo } from "../lib/estado";
import { ADMINISTRACION, puedeVer } from "../lib/permisos";

describe("calidad de datos y anuncios", () => {
  it("la ven Dirección y Gerencia, nunca una asesora ni la demostración", () => {
    const ve = (rol: string, demo = false) => puedeVer("/calidad", { rol, demo } as Parameters<typeof puedeVer>[1]);
    expect([ve("ADMIN"), ve("DIRECCION"), ve("OFICINA"), ve("ASESOR"), ve("CONSULTA"), ve("DIRECCION", true)]).toEqual([true, true, true, false, false, false]); expect(ADMINISTRACION.some((s) => s.ruta === "/calidad")).toBe(true);
  });
  it("solo pide los filtros que se usan", () => { expect(pedir(SIN_FILTRO)).toBe("/calidad?estado=ABIERTAS&pagina=0"); expect(pedir({ ...SIN_FILTRO, categoria: "CLIENTE", pagina: 2 })).toBe("/calidad?categoria=CLIENTE&estado=ABIERTAS&pagina=2"); expect(pedir({ ...SIN_FILTRO, etiqueta: "CASO_VALIDO", asesora: "", desde: "2026-12-01" })).toBe("/calidad?estado=ABIERTAS&pagina=0&etiqueta=CASO_VALIDO&desde=2026-12-01"); });
  it("cada etiqueta y cada tipo tienen su nombre", () => { expect(Object.keys(ETIQUETAS)).toHaveLength(8); expect(new Set(TIPOS.map(([k]) => k)).size).toBe(6); });
  it("dice qué trajo la lectura sin ceros ni «undefined»", () => {
    expect(trajo({ completa: null, recibidos: 1200, nuevos: 1, cambiados: 2, iguales: 0, retirados: 0, rechazados: null, pendientes: 3 })).toBe("1,200 recibidos, 1 nuevo, 2 cambiaron, 3 por comprobar"); expect(trajo({ completa: null, recibidos: 0, nuevos: 0, cambiados: 0, iguales: 0, retirados: 0, rechazados: 0, pendientes: null })).toBe("Sin novedades");
  });
  it("una clave se atribuye; varias o ninguna, no", () => {
    expect(promueve("QA-1", "", "", "")).toEqual({ clave: "QA-1" }); expect(promueve("", "Facebook", "", "")).toEqual({ clave: "", plataforma: "Facebook" }); expect(promueve("QA-1, QA-2 QA-1", "", "2026-12-01", "")).toEqual({ claves: ["QA-1", "QA-2"], desde: "2026-12-01" });
  });
});
