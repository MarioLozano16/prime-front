import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { montar, T0 } from "./servidor";

const GI = "GI-ABCDEF012345", DIA = 86_400_000, mas = (d: number) => new Date(Date.parse(T0) + d * DIA).toISOString();
const cuentas = { total: 5, evaluados: 5, correctas: 2, incorrectas: 1, posibles: 0, pendientes: 0, sin_responsable: 0, no_determinados: 2, con_propiedad: 2, conservados: 1, captadora: 1, guardia: 0, coinciden: 1, duplicados: 0, automatizables: 1, prevenibles: 2, cambios: 0, sincronizacion: 0, manuales: 1, corregidas: 0 };
const periodo = { desde: mas(-16), hasta: mas(-2), total: 40, con_propiedad: 3, con_captadora: 3, con_su_captadora: 2, sin_asesora: 0 }, consumo = { mes: 900, presupuesto: 100000, hoy: 100, diario: 120, proyeccion: 3700 };
const INFORME = { corte: null, inicio: mas(-2), hasta: T0, version: "QA", horas: 48, horasSinDatos: 0, cobertura: 100, resumen: cuentas, indicadores: [{ clave: "EFECTIVIDAD", parte: 2, de: 3 }, { clave: "MINUTOS_RESOLUCION", minutos: null }], categorias: [{ categoria: "INCORRECTA", total: 1 }], motivos: [{ motivo: "PREVENIBLE_MARKETING", total: 2 }], canales: [{ canal: "WhatsApp", ...cuentas }], antes: periodo, despues: { ...periodo, total: 5 }, consumo, recomendacion: { opcion: "F", porque: "Hay pocos casos comprobados.", definitiva: false, incorrectasPorDia: 0.5, incorrectasPorSemana: 3.5, incorrectasPorMes: 15, automatizablesPorMes: 15 } };
const SUPER = { leido: T0, lectura: true, ejecucion: false, consumo, comparacion: [{ que: "SIN_CAPTADORA", total: 1, son: ["QA-9"] }], campana: { estado: "ACTIVA", inicio: mas(-2), fin: mas(12), configurada_en: mas(-2), configuracion: "Reparto nativo de prueba", version: "QA", quien: "Dirección", vuelta_en: T0 }, huecos: [], informe: INFORME, asesoras: [{ nombre: "Caro Guardia", recibidos: 3, captacion: 0, guardia: 1, conservados: 1, verificados: 2, incidencias: 1, cambios: 0, por_revisar: 1, propiedades: 1 }], ultimo: T0, cortes: [{ corte: "H24", toca: mas(-1), en: mas(-1) }, { corte: "D3", toca: mas(1), en: null }], precision: { revisados: 0, confirmadas: 0, falsos: 0, no_vistas: 0, excepciones: 0 } };
const CASO = { id: 3, estado: "EJECUCION_NO_DISPONIBLE", entro_en: T0, detectado_en: T0, verificado_en: T0, resuelto_en: null, canal: "WhatsApp", regla: "CAPTADOR", certeza: "ALTA", motivo: "Captó el inmueble", detalle: "Le toca a Beto", acerto: false, clase: "INCORRECTA", porque: "Prueba", propiedad_estado: "VINCULADA_21", revisada_por: null, cliente: "Laura Prueba", telefono: "0001", inicial: "Caro Guardia", actual: "Caro Guardia", toca: "Beto Captador", captador: "Beto Captador", propiedad: "QA-1", propiedad_de: "La ligó 21Online", categoria: "INCORRECTA", motivos: "AUTOMATIZABLE", revision: null };
async function panel(page: Parameters<typeof montar>[0], x: Parameters<typeof montar>[1] = {}, s: unknown = SUPER) {
  const m = await montar(page, x), si = (r: string, cuerpo: unknown) => { m.w.extra[`GET /asignaciones${r}`] = () => ({ cuerpo }); };
  si("/supervision", s); si("/supervision/informes/H24", { ...INFORME, corte: "H24" }); si("", { encendida: true, detenido: false, desde: T0, noAsigna: "No disponible", sinGuardia: [], casos: [CASO, { ...CASO, id: 4, cliente: "Mario Prueba", categoria: "PROPIEDAD_NO_IDENTIFICADA", acerto: null, motivos: "" }], vinculos: [], clases: [], resumen: { total: 2, correctas: 0, equivocadas: 1, sin_determinar: 1, por_corregir: 1, por_revisar: 0, corregidas: 0, minutos_en_detectar: null, minutos_en_corregir: null } });
  si("/3", { ...CASO, lead_key: "L-QA-3", propiedad_21: "QA-1", anterior: null, anterior_como: null, guardia: ["Caro Guardia"], guardia_dia: "2026-12-22", decision: { quien: "Beto Captador", pasos: ["Pidió la QA-1"], descartados: [], faltan: [], version: "1" }, propiedades: [], historia: [], revisiones: [{ que: "FALTAN_DATOS", nota: "Primera vista", quien: "Gerencia", en: T0 }] });
  for (const r of ["POST /asignaciones/3/revision", "POST /asignaciones/3/reevaluar", "POST /asignaciones/supervision/iniciar"]) m.w.extra[r] = () => ({});
  return m;
}

test("supervisión: dice cómo va, sin ofrecer reasignar", async ({ page }) => {
  await panel(page); await page.goto("/asignaciones?ver=supervision");
  for (const t of ["Día 3 de 14 · faltan 12 días", "Observación: solo mira y anota", "2 de 3 (67 %)", "Opción F. Ampliar la observación", "Recomendación preliminar"]) await expect(page.getByText(t)).toBeVisible();
  await expect(page.getByRole("progressbar")).toHaveAttribute("value", "14"); await expect(page.getByRole("button", { name: /^(Asignar|Reasignar|Activar)/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Por canal y asesora" }).click(); await expect(page.getByRole("region", { name: "Por asesora" })).toContainText("Caro Guardia"); await expect(page.getByText("no para calificar a nadie")).toBeVisible();
});
test("supervisión: cada caso se explica y se revisa sin salir de Salvia", async ({ page }) => {
  const { ordenes } = await panel(page); await page.goto("/asignaciones?ver=supervision"); await page.getByRole("button", { name: "Casos", exact: true }).click(); await expect(page.getByText("Mario Prueba")).toHaveCount(0); await page.getByRole("button", { name: /Laura Prueba/ }).click();
  const d = page.getByRole("dialog"); await expect(d.getByText("Hay evidencia suficiente para revisarlo")).toBeVisible(); await expect(d.getByText("Pasaría de Caro Guardia a Beto Captador")).toBeVisible(); await expect(d.getByText("L-QA-3")).toBeVisible(); await expect(d.getByText("Primera vista")).toBeVisible();
  await d.getByLabel("Qué concluyen").selectOption("FALSO_POSITIVO"); await d.getByRole("button", { name: "Guardar revisión" }).click(); await expect.poll(() => ordenes("/asignaciones/3/revision")[0]?.cuerpo).toEqual({ que: "FALSO_POSITIVO", nota: null });
  await d.getByRole("button", { name: "Volver a evaluar" }).click(); await expect.poll(() => ordenes("/asignaciones/3/reevaluar").length).toBe(1);
});
test("supervisión: los informes se guardan y se descargan", async ({ page }) => {
  await panel(page); await page.goto("/asignaciones?ver=supervision"); await page.getByRole("button", { name: "Informes", exact: true }).click(); await expect(page.getByText("Informe de 24 horas")).toBeVisible(); await expect(page.getByText("Programado")).toBeVisible();
  const [f] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Descargar CSV" }).click()]); expect(f.suggestedFilename()).toBe("supervision-H24.csv"); const t = readFileSync(await f.path(), "utf8"); expect(t).toContain("Asignaciones correctas,2,3"); expect(t).not.toContain("Laura");
});
test("supervisión: solo Dirección la empieza", async ({ page }) => {
  const vacia = { ...SUPER, campana: null }, { w, ordenes } = await panel(page, {}, vacia); await page.goto("/asignaciones?ver=supervision"); await page.getByLabel("Cuándo se cambió").fill("2026-12-22T09:00"); await page.getByLabel("Cómo quedó").fill("Reparto nativo"); await page.getByRole("button", { name: "Empezar los 14 días" }).click(); await expect.poll(() => ordenes("/asignaciones/supervision/iniciar").length).toBe(1);
  w.rol = "OFICINA"; await page.reload(); await expect(page.getByText("Dirección todavía no la empieza")).toBeVisible(); await expect(page.getByRole("button", { name: "Empezar los 14 días" })).toHaveCount(0);
});
const CASAS = { propiedades: [{ id: 1, clave: GI, clave21: GI, captador: "Beto Captador", titulo: "Casa en Sumiya", operacion: "VENTA", tipo: "Casa", zona: "Sumiya, Jiutepec", precio: 3500000, moneda: "MXN", estado: "ACTIVA", caracteristicas: "Con alberca", fichaUrl: "https://example.com/1", captadorId: 7, actualizadaEn: T0, fotoUrl: null }, { id: 2, clave: "QA-2", clave21: null, captador: null, titulo: "Terreno en Tepoztlán", operacion: "VENTA", tipo: "Terreno", zona: "Tepoztlán", precio: 900000, moneda: "MXN", estado: "ACTIVA", caracteristicas: "", fichaUrl: null, captadorId: null, actualizadaEn: T0, fotoUrl: null }] } as unknown as Parameters<typeof montar>[1];
test("Marketing: entra a sus enlaces, arma el QR y no pide nada privado", async ({ page }) => {
  const { w } = await montar(page, { ...CASAS, rol: "MARKETING" }); w.extra["GET /propiedades/whatsapp"] = () => ({ cuerpo: { numero: "520000000000" } });
  await page.goto("/"); await expect(page).toHaveURL(/propiedades\?ver=enlaces/); await expect(page.getByText("Clave verificada")).toHaveCount(1); await expect(page.getByText("Sin enlace")).toBeVisible();
  await page.getByRole("button", { name: "Enlace y QR de Casa en Sumiya" }).click(); const d = page.getByRole("dialog"), url = d.getByLabel("Enlace de WhatsApp"); await expect(url).toContainText("https://wa.me/520000000000?text="); expect(decodeURIComponent(await url.innerText())).toContain(GI);
  await d.getByLabel("Para qué es").selectOption("visita"); await expect(d.getByLabel("Mensaje que enviará el cliente")).toHaveValue(new RegExp(`${GI}.*agendar una visita`));
  const [f] = await Promise.all([page.waitForEvent("download"), d.getByRole("button", { name: "Descargar QR" }).click()]); expect(f.suggestedFilename()).toBe(`QR-${GI}.png`); expect(readFileSync(await f.path()).subarray(1, 4).toString()).toBe("PNG"); if (process.env.QR_A) await f.saveAs(process.env.QR_A);
  await d.getByLabel("Mensaje que enviará el cliente").fill("Hola"); await expect(d.getByText("ya no tiene la clave")).toBeVisible(); await expect(d.getByRole("button", { name: "Copiar enlace" })).toHaveCount(0); await expect(d.getByRole("button", { name: "Descargar QR" })).toHaveCount(0);
  await page.goto("/clientes"); await expect(page.getByText("No tiene permiso")).toBeVisible();
  const privadas = w.pedidos.map((p) => p.ruta).filter((r) => /^\/(leads|tablero|citas|clientes|asesores|asignaciones|coincidencias|usuarios|interno|direccion)/.test(r)); expect(privadas).toEqual([]);
});
test("propiedades: el enlace también sale desde la ficha; sin número lo dice", async ({ page }) => {
  const { w } = await montar(page, CASAS); w.extra["GET /propiedades/whatsapp"] = () => ({ cuerpo: {} }); await page.goto("/propiedades"); await page.getByRole("button", { name: /Casa en Sumiya/ }).first().click();
  await page.getByRole("button", { name: "Generar enlace de WhatsApp" }).click(); await expect(page.getByText("Falta poner el WhatsApp de la oficina")).toBeVisible(); await page.getByRole("button", { name: "Volver a la propiedad" }).click(); await expect(page.getByText("Prospectos que preguntaron por ella")).toBeVisible();
});
test("supervisión y enlaces: a 360 px nada se desborda", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 }); const { w } = await panel(page, CASAS); w.extra["GET /propiedades/whatsapp"] = () => ({ cuerpo: { numero: "520000000000" } }); const cabe = async (q: string) => expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), q).toBeLessThanOrEqual(0);
  await page.goto("/asignaciones?ver=supervision"); for (const v of ["Cómo va", "Casos", "Por canal y asesora", "Informes"]) { await page.getByRole("button", { name: v, exact: true }).click(); await expect(page.getByText(/^(Cargando|Consultando)…$/)).toHaveCount(0); await cabe(v); }
  await page.goto("/propiedades?ver=enlaces"); await page.getByRole("button", { name: "Enlace y QR de Casa en Sumiya" }).click(); await expect(page.getByRole("button", { name: "Descargar QR" })).toBeVisible(); await cabe("enlace"); expect(await page.getByRole("dialog").evaluate((d) => d.scrollWidth - d.clientWidth)).toBeLessThanOrEqual(0);
});
