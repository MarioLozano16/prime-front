import { describe, expect, it } from "vitest";
import { promueve } from "../lib/asignaciones";
import { pedir, SIN_FILTRO } from "../lib/calidad";
import { ADMINISTRACION, puedeVer } from "../lib/permisos";

describe("calidad de datos y anuncios", () => {
  it("la ven Dirección y Gerencia, nunca una asesora ni la demostración", () => {
    const ve = (rol: string, demo = false) => puedeVer("/calidad", { rol, demo } as Parameters<typeof puedeVer>[1]);
    expect([ve("ADMIN"), ve("DIRECCION"), ve("OFICINA"), ve("ASESOR"), ve("CONSULTA"), ve("DIRECCION", true)]).toEqual([true, true, true, false, false, false]); expect(ADMINISTRACION.some((s) => s.ruta === "/calidad")).toBe(true);
  });
  it("solo pide los filtros que se usan", () => { expect(pedir(SIN_FILTRO)).toBe("/calidad?estado=ABIERTAS&pagina=0"); expect(pedir({ ...SIN_FILTRO, categoria: "CLIENTE", pagina: 2 })).toBe("/calidad?categoria=CLIENTE&estado=ABIERTAS&pagina=2"); });
  it("una clave se atribuye; varias o ninguna, no", () => {
    expect(promueve("QA-1", "", "", "")).toEqual({ clave: "QA-1" }); expect(promueve("", "Facebook", "", "")).toEqual({ clave: "", plataforma: "Facebook" }); expect(promueve("QA-1, QA-2 QA-1", "", "2026-12-01", "")).toEqual({ claves: ["QA-1", "QA-2"], desde: "2026-12-01" });
  });
});
