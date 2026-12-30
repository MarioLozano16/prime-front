import { expect, test } from "vitest";
import { situacion } from "../lib/robot";

test("lo que impide trabajar se dice antes que el modo", () => {
  const r = { modo: "AUTOMATICO" as const, pausa: false, detenido: false, falta: null };
  expect(situacion(r)).toEqual(["Corregir lo inequívoco", "bien"]); expect(situacion({ ...r, falta: "x" })[1]).toBe("alerta"); expect(situacion({ ...r, falta: "x", pausa: true })[0]).toBe("En pausa"); expect(situacion({ ...r, pausa: true, detenido: true })[0]).toBe("Paro de emergencia");
  expect(situacion({ ...r, modo: "SUPERVISION", falta: "x" })[1]).toBe("bien");
});
