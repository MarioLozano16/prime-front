import { expect, test } from "vitest";
import { extras, filtrarCasas, municipio, SIN_FILTRO } from "../lib/propiedades";
import type { Propiedad } from "../lib/tipos";

const casa = (id: number, x: Partial<Propiedad> = {}) => ({ id, clave: `QA-${id}`, titulo: "Casa", operacion: "VENTA", tipo: "Casa", zona: "Burgos, Temixco", precio: 3_000_000, moneda: "MXN", estado: "ACTIVA", captadorId: null, actualizadaEn: "2026-12-20T00:00:00Z", recamaras: 3, banos: 2, ...x }) as Propiedad;
const AHORA = Date.parse("2026-12-22T00:00:00Z"), ids = (xs: Propiedad[], x: Partial<typeof SIN_FILTRO>) => filtrarCasas(xs, { ...SIN_FILTRO, ...x }, AHORA).xs.map((p) => p.id);

test("busca por clave, colonia y municipio, sin importar acentos", () => {
  const xs = [casa(1), casa(2, { zona: "Jardín Ñ, Cuernavaca" })];
  expect(ids(xs, { q: "qa-2" })).toEqual([2]); expect(ids(xs, { q: "burgos" })).toEqual([1]); expect(ids(xs, { q: "CUERNAVACA" })).toEqual([2]); expect(ids(xs, { q: "jardin" })).toEqual([2]); expect(ids(xs, { municipio: "Temixco" })).toEqual([1]);
  expect(municipio("Lomas, Cuernavaca, Morelos")).toBe("Cuernavaca");
});
test("nunca compara pesos con dólares", () => {
  const xs = [casa(1), casa(2, { precio: 200_000, moneda: "USD" })], r = filtrarCasas(xs, { ...SIN_FILTRO, max: "4000000" }, AHORA);
  expect(r.xs.map((p) => p.id)).toEqual([1]); expect(r.otraMoneda).toBe(1); expect(ids(xs, { max: "250000", moneda: "USD" })).toEqual([2]); expect(ids(xs, {})).toEqual([1, 2]);
});
test("lo que la ficha no dice se cuenta aparte y no se da por cumplido", () => {
  const xs = [casa(1, { alberca: true, terreno: 300 }), casa(2, { alberca: null, terreno: 300 }), casa(3, { alberca: false, terreno: 300 }), casa(4, { alberca: true, superficieM2: 400 })], f = { ...SIN_FILTRO, alberca: "si", terreno: "200" }, r = filtrarCasas(xs, f, AHORA);
  expect(r.xs.map((p) => p.id)).toEqual([1]); expect(r.dudosas).toBe(2); expect(ids(xs, { ...f, dudosas: true })).toEqual([1, 2, 4]);
});
test("mínimos, fecha y cuenta de filtros puestos", () => {
  const xs = [casa(1, { estacionamientos: 1 }), casa(2, { estacionamientos: 3, actualizadaEn: "2026-10-01T00:00:00Z" })];
  expect(ids(xs, { autos: "2" })).toEqual([2]); expect(ids(xs, { dias: "30" })).toEqual([1]); expect(ids(xs, { recamaras: "4" })).toEqual([]); expect(extras({ ...SIN_FILTRO, moneda: "USD" })).toBe(0); expect(extras({ ...SIN_FILTRO, min: "1", tipo: "Casa" })).toBe(2);
});
