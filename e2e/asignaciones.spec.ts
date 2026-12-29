import { expect, test } from "@playwright/test";
import { montar, T0 } from "./servidor";

const CASO = { id: 3, estado: "EJECUCION_NO_DISPONIBLE", entro_en: T0, detectado_en: T0, verificado_en: T0, resuelto_en: null, canal: "WhatsApp", regla: "CAPTADOR", certeza: "ALTA", motivo: "Captó el inmueble", detalle: "Le toca a Beto Captador. Cámbienlo en el Pipeline de 21Online", acerto: false, clase: "DIFERENCIA_POLITICA", porque: "La regla «Contacto» de 21Online manda a la guardia aunque haya propiedad", propiedad_estado: "VINCULADA_21", revisada_por: null, cliente: "Laura Prueba", telefono: "0001", inicial: "Caro Guardia", actual: "Caro Guardia", toca: "Beto Captador", captador: "Beto Captador", propiedad: "QA-1", propiedad_de: "La ligó 21Online" };
const VER = { encendida: true, detenido: false, desde: T0, noAsigna: "21Online no permite asignar desde otro sistema", sinGuardia: ["2027-01-02"], casos: [CASO, { ...CASO, id: 4, cliente: "Mario Prueba", estado: "INFORMACION_INSUFICIENTE", acerto: null, clase: "SIN_INFORMACION", porque: "No se ve si su mensaje pedía una propiedad", propiedad_estado: "SIN_PROPIEDAD" }], vinculos: [{ estado: "SOLO_SALVIA", como: "Llegó de un anuncio de esa propiedad", total: 1 }], clases: [{ clase: "DIFERENCIA_POLITICA", total: 1 }, { clase: "SIN_INFORMACION", total: 1 }], resumen: { total: 2, correctas: 0, equivocadas: 1, sin_determinar: 1, por_corregir: 1, por_revisar: 1, corregidas: 0, minutos_en_detectar: 2, minutos_en_corregir: null } };
const CONTROL = { valores: [["sombra", "no", "Solo observa"], ["prioritario", "no", "Cada 2 minutos"], ["ejecucion", "no", "Asignar"], ["emergencia", "no", "Detiene todo"], ["reparto_nuevo", "no", "Solo explica"], ["caducidad_minutos", "120", ""], ["api_mes", "100000", ""]].map(([clave, valor, nota]) => ({ clave, valor, nota })), detenido: false, paroFijo: false, ejecucionServidor: false, leidoEsteMes: 145, cambios: [] };
async function panel(page: Parameters<typeof montar>[0], x: Parameters<typeof montar>[1] = {}) {
  const m = await montar(page, x), si = (r: string, cuerpo: unknown) => { m.w.extra[`GET /asignaciones${r}`] = () => ({ cuerpo }); };
  si("", VER); si("/3", { ...CASO, decision: { quien: "Beto Captador", pasos: ["Sin asesor previo", "Pidió la QA-1"], descartados: [{ quien: "Caro Guardia", porque: "Va después del captador" }], faltan: [], version: "1" }, propiedades: [], historia: [{ tipo: "DETECTADO", texto: "Llegó a 21Online", quien: "sistema", en: T0 }] });
  si("/control", CONTROL); si("/equipo", [{ id: 7, nombre: "Beto Captador", activo: true, participa: null, ausente_desde: null, ausente_hasta: null, motivo: null, quien: null, en: null }]); si("/historico", [{ medio: "WhatsApp", total: 464, con_propiedad: 11, con_captador: 9, con_su_captador: 4, sin_asesor: 13 }]);
  si("/anuncios", [{ id: "120001", nombre: "Casa QA", campana: "Diciembre QA", personas: 3, ultimo: T0, propiedad: null, captador: null, revisado: false }]);
  for (const r of ["PUT /asignaciones/anuncios/120001", "PUT /asignaciones/control/reparto_nuevo", "POST /asignaciones/3/propiedad", "POST /asignaciones/3/revisada", "PUT /asignaciones/control/sombra", "PUT /asignaciones/equipo/7"]) m.w.extra[r] = () => ({});
  return m;
}

test("asignaciones: dice qué corregir, por qué, y no ofrece asignar si no se puede", async ({ page }) => {
  const { ordenes } = await panel(page); await page.goto("/asignaciones");
  await expect(page.getByText("de 1 que se pudieron comprobar")).toBeVisible(); await expect(page.getByText("Faltan guardias en Salvia")).toBeVisible();
  await expect(page.getByText("21Online siguió su configuración, distinta a la regla de JL Prime")).toBeVisible(); await page.getByRole("button", { name: "Por configuración (1)" }).click(); await expect(page.getByText("Mario Prueba")).toHaveCount(0);
  await expect(page.getByText("Llegó de un anuncio de esa propiedad")).toBeVisible(); await page.getByRole("button", { name: "Por corregir (1)" }).click(); await expect(page.getByText("Mario Prueba")).toHaveCount(0); await page.getByRole("button", { name: /Laura Prueba/ }).click();
  const d = page.getByRole("dialog"); await expect(d.getByText("Pidió la QA-1")).toBeVisible(); await expect(d.getByText("Ligada en 21Online")).toBeVisible(); await expect(d.getByText("aunque haya propiedad")).toBeVisible(); await expect(d.getByRole("button", { name: "Asignar en 21Online" })).toHaveCount(0); await expect(d.getByText("Pipeline de 21Online; aquí se confirma solo")).toBeVisible();
  await d.getByLabel("Clave de la propiedad que pidió").fill("QA-1"); await d.getByLabel("Cómo se sabe").fill("Lo escribió"); await d.getByRole("button", { name: "Guardar propiedad" }).click(); await expect.poll(() => ordenes("/asignaciones/3/propiedad")[0]?.cuerpo).toEqual({ clave: "QA-1", evidencia: "Lo escribió" });
});
test("asignaciones: encender pide motivo y la asignación automática está bloqueada", async ({ page }) => {
  const { ordenes } = await panel(page); await page.goto("/asignaciones?ver=control"); await expect(page.getByRole("button", { name: "Encender: Asignar en 21Online" })).toBeDisabled();
  await page.getByRole("button", { name: "Encender: Comparar asignaciones" }).click(); await page.getByRole("dialog").getByLabel("Motivo").fill("Prueba"); await page.getByRole("dialog").getByRole("button", { name: "Sí, continuar" }).click(); await expect.poll(() => ordenes("/asignaciones/control/sombra")[0]?.cuerpo).toEqual({ valor: "si", motivo: "Prueba" });
});
test("asignaciones: equipo y medios de entrada", async ({ page }) => {
  const { ordenes } = await panel(page); await page.goto("/asignaciones?ver=equipo"); await page.getByRole("button", { name: "Cambiar a Beto Captador" }).click(); await page.getByLabel("Recibe clientes nuevos").selectOption("si"); await page.getByRole("dialog").getByRole("button", { name: "Guardar" }).click();
  await expect.poll(() => ordenes("/asignaciones/equipo/7")[0]?.cuerpo).toEqual({ participa: true, ausenteDesde: null, ausenteHasta: null, motivo: null }); await page.goto("/asignaciones?ver=medios"); await expect(page.getByText("11 (2.4 %)")).toBeVisible();
  await expect(page.getByText("Campaña: Diciembre QA")).toBeVisible(); await expect(page.getByText("Sin revisar")).toBeVisible(); await page.getByRole("button", { name: "Cambiar la propiedad de Casa QA" }).click(); await page.getByLabel("Clave de la propiedad").fill("QA-1"); await page.getByRole("dialog").getByRole("button", { name: "Guardar" }).click(); await expect.poll(() => ordenes("/asignaciones/anuncios/120001")[0]?.cuerpo).toEqual({ clave: "QA-1" });
});
test("asignaciones: una asesora no la ve ni la pide; Gerencia no ve el control", async ({ page }) => {
  const { w } = await panel(page, { rol: "ASESOR", asesorId: 7 }); await page.goto("/asignaciones"); await expect(page.getByText("No tiene permiso")).toBeVisible(); expect(w.pedidos.some((p) => p.ruta.startsWith("/asignaciones"))).toBe(false);
  w.rol = "OFICINA"; w.asesorId = null; await page.goto("/asignaciones?ver=control"); await expect(page.getByText("Por corregir en 21Online").first()).toBeVisible(); expect(w.pedidos.some((p) => p.ruta === "/asignaciones/control")).toBe(false);
});
test("asignaciones: en el teléfono no se desborda", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 }); await panel(page); for (const v of ["prospectos", "medios", "equipo", "control"]) { await page.goto(`/asignaciones?ver=${v}`); await expect(page.locator("h1")).toBeVisible(); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); }
});
