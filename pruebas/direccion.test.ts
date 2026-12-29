import { describe, expect, it } from "vitest";
import { atrasada, contra } from "../lib/direccion";
import { escribirCsv, leerCsv } from "../lib/csv";
import { puedeVer } from "../lib/permisos";

describe("tablero de Dirección", () => {
  it("compara en números y no inventa cuando no hay historia", () => {
    expect(contra({ total: 3, anterior: 1 }, "semana")).toBe("2 más que la semana pasada a esta altura"); expect(contra({ total: 0, anterior: 4 }, "dia")).toBe("4 menos que ayer a esta hora");
    expect(contra({ total: 2, anterior: 2 }, "mes")).toContain("Igual que"); expect(contra({ total: 9, anterior: null }, "mes")).toBe("Todavía no hay con qué comparar");
  });
  it("avisa si dejó de leerse", () => { const t = Date.parse("2026-12-16T16:00:00Z"); expect([atrasada(null, t), atrasada("2026-12-16T08:00:00Z", t), atrasada("2026-12-16T11:00:00Z", t)]).toEqual([true, true, false]); });
  it("solo lo ve Dirección, y nunca en la demostración", () => { const ve = (rol: string, demo = false) => puedeVer("/direccion", { rol, demo } as Parameters<typeof puedeVer>[1]); expect([ve("ADMIN"), ve("DIRECCION"), ve("OFICINA"), ve("ASESOR"), ve("DIRECCION", true)]).toEqual([true, true, false, false, false]); });
  it("el archivo para Excel no ejecuta fórmulas y se vuelve a leer igual", () => { const t = escribirCsv([["Nombre", "n"], ["=1+1", -3], ['Di "hola", ok', null]]); expect(t).toContain("'=1+1,-3"); expect(leerCsv(t).map((f) => f.celdas)).toEqual([["Nombre", "n"], ["'=1+1", "-3"], ['Di "hola", ok', ""]]); });
});
