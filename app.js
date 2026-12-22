import { ACCIONES, datosDeOrden, nombreCliente, objetoDeOrden, revisarOrden } from "./cerebro.js";
import { MODULOS } from "./modulos.js";
import { entrar, mandar, pantalla, registrar, tarjetaPersonas } from "./puerta.js";
import { ESCENARIOS, cumplir, estadoDePrueba } from "./prueba.js";
import { esc, icono } from "./ui.js";

// «prueba» solo lo pone scripts/prueba.sh. Si falta, la app exige el servidor. y nunca enseña datos ficticios.
const PRUEBA = document.querySelector('meta[name="modo"]').content === "prueba";
const $ = (s) => document.querySelector(s);
const app = { e: null, ordenes: [], tipo: null, escenario: Object.keys(ESCENARIOS)[0], falla: "", yo: PRUEBA ? { nombre: "Mario", ordena: true } : null, personas: null, codigo: "" };

const sobre = (d) => {
  const c = app.e?.clientes?.lista.find((x) => x.id === d.cliente), a = app.e?.equipo?.asesores.find((x) => x.id === d.asesor);
  return [c && nombreCliente(c), a?.nombre].filter(Boolean).join(" → ");
};
const enCurso = (id) => app.ordenes.some((o) => ["pendiente", "tomada"].includes(o.estado) && objetoDeOrden(o.datos) === id);

function pintar() {
  document.body.classList.toggle("fuera", !app.yo);
  document.body.classList.toggle("solo-ver", !!app.yo && !app.yo.ordena);
  if (!app.yo) {
    document.title = "JL Prime";
    if (!$(".puerta")) $("#vista").innerHTML = app.falla ? `<section class="tarjeta aviso" role="alert"><h1>Sin conexión con el servidor</h1><p class="suave">${esc(app.falla)}</p></section>` : pantalla();
    return;
  }
  if (document.activeElement?.matches("#p-nombre, #p-rol")) return; // no borrar lo que se está escribiendo
  const [id, ...resto] = location.hash.slice(1).split("-");
  const modulos = MODULOS.filter((x) => !x.si || x.si(app.e)), m = modulos.find((x) => x.id === id) ?? modulos[0];
  document.title = `${m.nombre} · JL Prime`;
  $("#menu").innerHTML = modulos.map((x) => `<a href="#${x.id}" ${x === m ? 'aria-current="page"' : ""}>${icono(x.id)}<span>${x.nombre}</span></a>`).join("");
  const abiertos = [...document.querySelectorAll("#vista details")].map((d) => d.open);
  $("#vista").innerHTML = `<header><h1>${m.nombre}</h1><p class="suave">${m.pregunta}</p></header>${app.falla ? `<section class="tarjeta aviso" role="alert"><h2>Sin conexión con el servidor</h2><p class="suave">${esc(app.falla)}</p></section>` : ""}${
    m.ver({ e: app.e, ahora: Date.now(), sub: resto.join("-"), tipo: app.tipo, ordenes: app.ordenes.map((o) => ({ ...o, sobre: o.sobre ?? sobre(o.datos) })), enCurso, escenarios: PRUEBA && ESCENARIOS, escenario: app.escenario })}${m.id === "bot" && !PRUEBA ? `<div class="rejilla">${app.personas ? tarjetaPersonas(app.personas, app.codigo) : ""}<section class="tarjeta"><h2>${esc(app.yo.nombre)}</h2><p class="suave">Cierra tu entrada en todos tus equipos. Para volver, usa Face ID.</p><div class="fila"><button type="button" data-puerta="salir">Cerrar mi entrada</button></div></section></div>` : ""}`;
  if (pintar.ultimo === location.hash) document.querySelectorAll("#vista details").forEach((d, i) => { d.open = !!abiertos[i]; });
  else scrollTo(0, 0);
  pintar.ultimo = location.hash;
}

async function pedir(ruta, opciones) {
  const r = await fetch(ruta, { cache: "no-store", ...opciones });
  if (r.status === 401) {
    Object.assign(app, { yo: null, e: null, ordenes: [], personas: null, codigo: "", falla: "" }); // al salir no queda nada en pantalla
    $("#confirmar").close();
    pintar();
    throw Object.assign(new Error("Tu entrada caducó"), { caduco: true });
  }
  const d = await r.json();
  if (!r.ok) throw new Error(d.error ?? "Algo falló. Intenta otra vez.");
  return d;
}

async function actualizar() {
  if (PRUEBA) {
    // Como si el bot siguiera mandando lecturas: el tiempo que pasó no envejece los datos ficticios.
    const paso = Date.now() - app.visto, e = app.e;
    for (const s of [e, e.bot, e.etapas, e.equipo, e.clientes]) s.leida_en = new Date(Date.parse(s.leida_en) + paso).toISOString();
    app.visto = Date.now();
    if (!$("#confirmar").open) pintar();
    return;
  }
  try {
    const d = await pedir("/api/estado");
    Object.assign(app, { yo: d.yo, e: d.estado, ordenes: d.ordenes, falla: "" });
    if (d.yo.dueno) app.personas = (await pedir("/api/entrada/personas")).personas;
  } catch (x) {
    if (x.caduco) return;
    app.falla = "Ves la última información que se cargó. Se reintenta sola.";
  }
  if (!$("#confirmar").open) pintar();
}

async function enviar(o) {
  const error = revisarOrden(o, app.e);
  if (error) throw new Error(error);
  if (!PRUEBA) { await pedir("/api/ordenes", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(o) }); return actualizar(); }
  const r = { ...o, datos: datosDeOrden(o), autor: "Mario", creada_en: Date.now(), estado: "pendiente" };
  r.sobre = sobre(r.datos);
  app.ordenes.unshift(r);
  pintar();
  const e = app.e;
  setTimeout(() => { cumplir(e, r); r.estado = "hecha"; r.resultado = "Simulado: el bot no está conectado"; if (!$("#confirmar").open) pintar(); }, 1500);
}

// ---------- confirmar una orden ----------
let orden = null;
function preguntar(d) {
  // El identificador nace aquí: si se toca dos veces o se reintenta, sigue siendo la misma orden.
  orden = { id: crypto.randomUUID(), accion: d.orden, asesor: d.asesor, cliente: d.cliente, falta: d.falta };
  const elegir = ["asignar", "ya_atendido"].includes(orden.accion) && !orden.asesor;
  const asesores = (app.e?.equipo?.asesores ?? []).filter((a) => orden.accion === "ya_atendido" || a.estado === "activo");
  $("#confirmar h2").textContent = ACCIONES[orden.accion];
  $("#quien").textContent = sobre(orden);
  $("#elegir").hidden = !elegir;
  $("#asesor").innerHTML = elegir ? asesores.map((a) => `<option value="${esc(a.id)}">${esc(a.nombre)}</option>`).join("") : "";
  $("#motivo").value = "";
  $("#error").textContent = "";
  $("#confirmar").showModal();
}

// Entrar, registrar un equipo, salir e invitar.
async function puerta(b) {
  const aviso = $(b.dataset.puerta ? "#aviso-puerta" : "#aviso-personas");
  b.disabled = true;
  if (aviso) aviso.textContent = "";
  try {
    if (b.dataset.puerta === "entrar") await entrar();
    if (b.dataset.puerta === "registrar") await registrar($("#codigo").value);
    if (b.dataset.puerta === "salir") await mandar("/api/entrada/salir", {});
    if (b.dataset.personas === "invitar") app.codigo = (await mandar("/api/entrada/invitar", b.dataset.persona ? { persona: b.dataset.persona } : { nombre: $("#p-nombre").value, rol: $("#p-rol").value })).codigo;
    if (b.dataset.personas === "quitar") {
      // Dos toques para quitar: el primero avisa.
      if (b.textContent !== "¿Seguro? Quitar") { b.textContent = "¿Seguro? Quitar"; return; }
      await mandar("/api/entrada/quitar", b.dataset.equipo ? { equipo: b.dataset.equipo } : { persona: b.dataset.persona });
    }
    if (b.dataset.puerta) $("#vista").innerHTML = "";
    await actualizar();
  } catch (x) { if (aviso) aviso.textContent = x.message; } finally { b.disabled = false; }
}

document.addEventListener("click", (ev) => {
  const b = ev.target.closest("button");
  if (!b) return;
  if (b.dataset.puerta || b.dataset.personas) puerta(b);
  if (b.dataset.orden) preguntar(b.dataset);
  if (b.dataset.tipo !== undefined) { app.tipo = b.dataset.tipo || null; pintar(); document.querySelector(`[data-tipo="${b.dataset.tipo}"]`)?.focus(); }
  if (b.id === "cancelar") $("#confirmar").close();
  if (b.id === "nueva") location.reload();
});
document.addEventListener("change", (ev) => {
  if (ev.target.id !== "escenario") return;
  app.escenario = ev.target.value;
  Object.assign(app, { e: estadoDePrueba(app.escenario), visto: Date.now(), ordenes: [] });
  location.hash === "#hoy" ? pintar() : (location.hash = "#hoy");
});
$("#confirmar form").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const si = $("#si");
  if (si.disabled) return;
  si.disabled = true;
  try {
    await enviar({ ...orden, asesor: orden.asesor ?? ($("#asesor").value || undefined), motivo: $("#motivo").value.trim() });
    $("#confirmar").close();
    pintar();
  } catch (x) { $("#error").textContent = x.message; } finally { si.disabled = false; }
});
addEventListener("hashchange", pintar);

// Versión nueva: se compara con la que se cargó. Sin reinstalar.
let version = null;
async function revisarVersion() {
  try {
    const v = (await (await fetch("./version.json", { cache: "no-store" })).json()).version;
    version ??= v;
    $("#nueva").hidden = v === version;
  } catch { /* sin red: se revisa en la siguiente vuelta */ }
}

$(".solo-prueba").hidden = !PRUEBA;
if (PRUEBA) Object.assign(app, { e: estadoDePrueba(app.escenario), visto: Date.now() });
actualizar();
revisarVersion();
setInterval(() => { if (!document.hidden) { actualizar(); revisarVersion(); } }, 60000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) { actualizar(); revisarVersion(); } });
