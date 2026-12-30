import { describe, expect, it } from "vitest";
import { acierto, type Caso, estado, FILTROS, parte } from "../lib/asignaciones";
import { ADMINISTRACION, puedeVer } from "../lib/permisos";

const caso = (x: Partial<Caso>) => ({ estado: "ASIGNACION_CORRECTA", revisada_por: null, ...x }) as Caso;
describe("control de asignaciones", () => {
  it("no inventa un porcentaje cuando nada se pudo comprobar", () => {
    expect(acierto({ correctas: 0, equivocadas: 0 }).texto).toBe("Sin dato");
    expect(acierto({ correctas: 3, equivocadas: 1 })).toEqual({ texto: "75 %", nota: "de 4 que se pudieron comprobar" });
    expect(parte(11, 464)).toBe("11 (2.4 %)"); expect(parte(0, 0)).toBe("0");
  });
  it("lo que falta por saber no se cuenta como error", () => {
    const cuales = (c: Caso) => FILTROS.filter(([, , f]) => f(c)).map(([id]) => id);
    expect(cuales(caso({ estado: "INFORMACION_INSUFICIENTE" }))).toEqual(["todos", "revisar"]); expect(cuales(caso({ estado: "INFORMACION_INSUFICIENTE", revisada_por: "Gerencia" }))).toEqual(["todos"]); expect(cuales(caso({ estado: "EJECUCION_NO_DISPONIBLE" }))).toEqual(["todos", "corregir"]);
    expect(cuales(caso({ estado: "CAMBIO_RESPONSABLE_DETECTADO", clase: "DIFERENCIA_POLITICA" }))).toEqual(["todos", "politica"]);
    expect(estado("OTRO_NUEVO")).toEqual(["OTRO_NUEVO", "normal"]);
  });
  it("lo ven Dirección y Gerencia, nunca una asesora ni la demostración", () => {
    const ve = (rol: string, demo = false) => puedeVer("/asignaciones", { rol, demo } as Parameters<typeof puedeVer>[1]);
    expect([ve("ADMIN"), ve("DIRECCION"), ve("OFICINA"), ve("ASESOR"), ve("CONSULTA"), ve("DIRECCION", true)]).toEqual([true, true, true, false, false, false]); expect(ADMINISTRACION.some((s) => s.ruta === "/asignaciones")).toBe(true);
  });
});
