import { describe, expect, it } from "vitest";
import { decodificar, leerCsv, revisar } from "../lib/csv";
import { COLUMNAS, enEtapa, enReparto, FUERA, GRUPOS, siguiente } from "../lib/embudo";
import { filtrar } from "../lib/filtros";
import { cambio, curva, marcas } from "../lib/grafica";
import { cuando, dia, envio, estadoAgente, hace, herramienta, hora, iniciales, legible, lunes, masDias, momento, queda, rango, ETAPAS } from "../lib/formato";
import { AJUSTES, administra, captura, configura, dirige, manda, opera, puedeAceptar, puedeSoltar, puedeVer } from "../lib/permisos";
import type { Fila, Rol, Yo } from "../lib/tipos";
import { espera } from "../lib/vivo";

const yo = (rol: Rol, asesorId: number | null = null, demo = false): Yo => ({ id: 1, nombre: "X", correo: "x@x", rol, asesorId, debeCambiar: false, demo });

describe("permisos", () => {
  it("cada rol ve lo que el servidor le permite", () => {
    const tabla = (["ADMIN", "DIRECCION", "OFICINA", "ASESOR", "CONSULTA"] as Rol[]).map((r) => [manda, dirige, administra, opera].map((f) => f(yo(r))));
    expect(tabla).toEqual([[true, true, true, true], [true, true, false, true], [true, false, false, true], [false, false, false, true], [false, false, false, false]]);
    expect(AJUSTES.filter((a) => a.ve(yo("OFICINA"))).map((a) => a.id)).toEqual(["cuenta", "reglas", "integraciones"]);
    expect(AJUSTES.filter((a) => a.ve(yo("ASESOR"))).map((a) => a.id)).toEqual(["cuenta"]);
  });
  it("en la demostración los catálogos son de solo lectura, pero el asesor sí atiende", () => {
    expect([configura(yo("ADMIN")), captura(yo("OFICINA"))]).toEqual([true, true]);
    expect([configura(yo("ADMIN", null, true)), captura(yo("OFICINA", null, true))]).toEqual([false, false]);
    expect(puedeAceptar(yo("ASESOR", 7, true), { asesorId: 7, reparto: "AVISADO" })).toBe(true);
  });
  it("inteligencia y reportes son de dirección", () => {
    expect(["/inteligencia/agente", "/reportes", "/clientes/1", "/"].map((r) => puedeVer(r, yo("OFICINA")))).toEqual([false, false, true, true]);
    expect(puedeVer("/inteligencia", yo("DIRECCION"))).toBe(true);
  });
  it("finanzas es solo de administración", () => {
    expect((["ADMIN", "DIRECCION", "OFICINA", "ASESOR", "CONSULTA"] as Rol[]).map((r) => puedeVer("/finanzas", yo(r)))).toEqual([true, false, false, false, false]);
  });
  it("solo el dueño del turno acepta o suelta", () => {
    expect(puedeAceptar(yo("ASESOR", 7), { asesorId: 7, reparto: "AVISADO" })).toBe(true);
    expect(puedeAceptar(yo("ASESOR", 7), { asesorId: 8, reparto: "AVISADO" })).toBe(false);
    expect(puedeAceptar(yo("ASESOR", 7), { asesorId: 7, reparto: "ACEPTADO" })).toBe(false);
    expect(puedeSoltar(yo("ASESOR", 7), { asesorId: 7, reparto: "ACEPTADO" })).toBe(true);
    expect(puedeAceptar(yo("ADMIN"), { asesorId: null, reparto: "AVISADO" })).toBe(false);
    expect(puedeSoltar(yo("CONSULTA", 7), { asesorId: 7, reparto: "AVISADO" })).toBe(false);
  });
});

describe("tiempos", () => {
  it("usa la hora de Cuernavaca, no la del aparato", () => {
    expect(hora("2026-12-23T05:30:00Z")).toBe("23:30");
    expect(dia("2026-12-23T05:30:00Z")).toBe("2026-12-22");
    expect(cuando("2026-12-22T15:05:00Z", new Date("2026-12-22T20:00:00Z"))).toBe("09:05");
    expect(cuando("2026-12-21T15:05:00Z", new Date("2026-12-22T20:00:00Z"))).toContain("21 dic");
  });
  it("cuenta días y semanas de calendario", () => {
    expect(masDias("2026-12-31", 1)).toBe("2027-01-01");
    expect(lunes("2026-12-27")).toBe("2026-12-21");
    expect(lunes("2026-12-21")).toBe("2026-12-21");
  });
  it("dice cuánto queda del turno", () => {
    const t = Date.parse("2026-12-22T16:00:00Z");
    expect(queda({ quedan: null, relojEn: null }, t)).toBeNull();
    expect(queda({ quedan: 7, relojEn: "2026-12-22T15:57:00Z" }, t)).toBe("Quedan 7 minutos");
    expect(queda({ quedan: 1, relojEn: "2026-12-22T15:51:00Z" }, t)).toBe("Queda 1 minuto");
    expect(queda({ quedan: 0, relojEn: "2026-12-22T15:00:00Z" }, t)).toBe("Se acabó el tiempo");
    expect(queda({ quedan: 10, relojEn: "2026-12-22T16:10:00Z" }, t)).toBe("Empieza a las 10:10");
    expect(hace("2026-12-22T15:00:00Z", t)).toBe("hace 1 h");
  });
  it("la reconexión espera cada vez más, con tope", () => { expect([0, 1, 3, 20].map(espera)).toEqual([1000, 2000, 8000, 60000]); });
});

it("lo que no salió se ve como NO enviado", () => {
  for (const e of ["SIN_CANAL", "FALLIDA", "CANCELADA"]) expect(envio(e)).toMatchObject({ fallo: true, texto: expect.stringMatching(/^No enviado/) });
  expect(envio("PENDIENTE")?.texto).toBe("Por enviar");
  expect(envio(null)).toBeNull();
  expect(envio("SIMULADA")).toEqual({ texto: "Simulado, no se envió", fallo: false });
});

it("el estado del agente dice quién contesta de verdad", () => {
  const e = { listo: true, faltan: [], modelo: "m", gastoHoy: 0.5, topeDia: 5, turnosHoy: 1, respaldosHoy: 0, fallosHoy: 0, ultimoError: null };
  expect(estadoAgente(e)).toEqual({ texto: "Configurado · US$0.50 de US$5.00 hoy", bien: true });
  expect(estadoAgente({ ...e, listo: false })).toMatchObject({ bien: false, texto: expect.stringContaining("reglas fijas") });
  expect(estadoAgente({ ...e, gastoHoy: 5 })).toMatchObject({ bien: false, texto: expect.stringContaining("tope") });
  expect([herramienta("buscar_propiedades"), herramienta("algo_nuevo"), herramienta("constructor"), legible("sinAtender")]).toEqual(["Buscó propiedades", "Algo nuevo", "Constructor", "Sin atender"]);
});

it("busca sin acentos, por teléfono y por propiedad", () => {
  const l = (x: Partial<Fila>) => ({ cliente: "", telefono: null, propiedad: null, etapa: "NUEVO", reparto: "PENDIENTE", asesorId: null, ...x }) as Fila;
  const xs = [l({ cliente: "José Núñez", telefono: "7771234567" }), l({ cliente: "Ana", propiedad: "C21-9 · Casa en Sumiya", asesorId: 3 })];
  const f = (q: string, asesor = "") => filtrar(xs, { q, asesor, etapa: "", reparto: "", tipo: "" }).map((x) => x.cliente);
  expect(f("nunez")).toEqual(["José Núñez"]);
  expect(f("777 123")).toEqual(["José Núñez"]);
  expect(f("sumiya")).toEqual(["Ana"]);
  expect(f("", "ninguno")).toEqual(["José Núñez"]);
  expect(f("", "3")).toEqual(["Ana"]);
});

describe("tablero de cinco columnas", () => {
  const l = (x: Partial<Fila>) => ({ etapa: "NUEVO", reparto: "ATENDIDO", asesorId: 1, sinResponder: 0, quedan: null, llegoEn: "2026-12-22T10:00:00Z", ...x }) as Fila;
  it("cada una de las nueve etapas cae en un solo grupo", () => {
    expect(GRUPOS.flatMap((g) => g.etapas).sort()).toEqual(Object.keys(ETAPAS).sort());
    expect([COLUMNAS.length, FUERA.map((f) => f.id)]).toEqual([5, ["PERDIDO", "OTRO"]]);
    expect([enEtapa(l({ etapa: "CALIFICADO" }), "contacto"), enEtapa(l({ etapa: "CALIFICADO" }), "CONTACTADO"), enEtapa(l({ etapa: "PERDIDO" }), "")]).toEqual([true, false, true]);
  });
  it("dice lo que sigue sin inventar", () => {
    expect([l({ reparto: "MANUAL", asesorId: null }), l({ reparto: "PENDIENTE", asesorId: null }), l({ reparto: "AVISADO" }), l({ reparto: "ACEPTADO" }), l({ sinResponder: 2 })].map((x) => siguiente(x)?.texto)).toEqual(["Asignar asesor", "Buscando asesor", "Aceptar prospecto", "Escribirle", "Responder"]);
    expect([siguiente(l({})), siguiente(l({ etapa: "GANADO", sinResponder: 3 }))]).toEqual([null, null]);
    expect(enReparto([l({ reparto: "AVISADO", quedan: 8 }), l({ reparto: "AVISADO", quedan: 2 }), l({ reparto: "AVISADO", etapa: "PERDIDO", quedan: 1 })]).map((x) => x.quedan)).toEqual([2, 8]);
  });
});

describe("cifras y gráfica", () => {
  it("sin periodo anterior no hay porcentaje", () => { expect([cambio(6, 0), cambio(186, 150), cambio(5, 10), cambio(0, 0)]).toEqual([null, 24, -50, null]); });
  it("el eje usa enteros y cubre el máximo", () => { for (const n of [0, 1, 3, 7, 20, 21, 97, 1234]) { const m = marcas(n); expect(m[4]).toBeGreaterThanOrEqual(n); expect(m.every(Number.isInteger)).toBe(true); } });
  it("la curva pasa por todos los puntos y aguanta series cortas", () => { expect(curva([])).toBe(""); expect(curva([[0, 1]])).toBe("M0 1"); expect(curva([[0, 0], [10, 5], [20, 0]])).toContain("10 5"); });
  it("periodos, horas e iniciales", () => {
    expect([rango("2026-12-09", "2026-12-22"), rango("2026-11-24", "2026-12-22"), rango("2025-12-30", "2026-01-02")]).toEqual(["9 – 22 dic 2026", "24 nov – 22 dic 2026", "30 dic 2025 – 2 ene 2026"]);
    expect([momento("2026-12-22T15:05:00Z", new Date("2026-12-22T20:00:00Z")), momento("2026-12-20T15:05:00Z", new Date("2026-12-22T20:00:00Z"))]).toEqual(["09:05", "20 dic"]);
    expect(iniciales("  María  Fernanda López ")).toBe("MF");
  });
});

describe("CSV", () => {
  it("lee las medidas y la foto, y rechaza lo que no cuadra", () => {
    const cab = "clave,titulo,operacion,tipo,zona,precio,estado,recamaras,banos,superficie,foto\n", r = (x: string) => revisar(cab + "A-1,Casa,VENTA,Casa,Centro,100,ACTIVA," + x, [])[0];
    expect(r("3,2.5,240,https://x.mx/a.jpg").datos).toMatchObject({ recamaras: 3, banos: 2.5, superficieM2: 240, fotoUrl: "https://x.mx/a.jpg" });
    expect(r(",,,").datos).toMatchObject({ recamaras: null, banos: null, superficieM2: null, fotoUrl: null });
    expect(r("3.5,2.3,0,http://x").errores).toEqual(["recamaras no válido", "banos no válido", "superficie no válido", "la foto debe empezar con https://"]);
  });
  const CAB = "clave,titulo,operacion,tipo,zona,precio,estado,caracteristicas,ficha,captador\n";
  const uno = (r: string) => revisar(CAB + r, [{ id: 4, nombre: "Ana Díaz" }])[0];
  it("respeta comillas, comas y saltos dentro de una celda", () => {
    expect(leerCsv('a,b\r\n"uno, ""dos""\ntres",4\r\n\r\n5,6').map((f) => [f.linea, ...f.celdas])).toEqual([[1, "a", "b"], [2, 'uno, "dos"\ntres', "4"], [5, "5", "6"]]);
    expect(() => leerCsv('a\n"b')).toThrow("comillas sin cerrar");
  });
  it("lee punto y coma, acentos de Excel y precios con comas", () => {
    expect(leerCsv("a;b\n1,5;2")[1].celdas).toEqual(["1,5", "2"]);
    expect(decodificar(new Uint8Array([0x4d, 0xe9, 0x78]).buffer)).toBe("Méx");
    expect(uno('A-1,Casa,venta,Casa,Centro,"$1,250,000.50",activa,,,ana diaz').datos).toMatchObject({ operacion: "VENTA", precio: 1250000.5, estado: "ACTIVA", captadorId: 4 });
    expect(uno("A-1,Casa,VENTA,Casa,Centro,100,En contrato,,,").datos?.estado).toBe("EN_CONTRATO");
  });
  it("marca cada error y nunca inventa lo que falta", () => {
    const r = uno("A 1,,PERMUTA,Casa,,1.2 mdp,,,http://x,Nadie");
    expect(r.datos).toBeNull();
    expect(r.errores).toEqual(["la clave solo lleva letras, números y guiones", "falta titulo", "falta zona", "operación debe ser VENTA o RENTA", "estado no válido", "precio no válido", "la ficha debe empezar con https://", "ese captador no está en Asesores"]);
  });
  it("detecta claves repetidas y columnas faltantes", () => {
    const f = ",Casa,VENTA,Casa,Centro,100,ACTIVA,,,\n";
    expect(revisar(CAB + "a1" + f + "A1" + f, [])[1].errores).toEqual(["clave repetida (renglón 2)"]);
    expect(() => revisar("clave,titulo\n1,2", [])).toThrow("Faltan columnas: operacion, tipo, zona, precio, estado");
  });
});
