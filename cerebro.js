// Cerebro central: revisa cada lectura, decide qué necesita atención y valida las órdenes.
// Lo usan el servidor (src/worker.js) y la app (public/app.js). Sin red ni base de datos: solo reglas.

export const ETAPAS = ["Nuevo", "Contactado", "Calificado", "Visita", "Propuesta", "Negociación", "Cerrado ganado", "Cerrado perdido", "Otro"];
export const TIPOS = ["Comprador", "Vendedor", "Arrendatario", "Arrendador", "Sin tipo"];
export const FALTAS_PARA_PAUSA = 3;
const ESTADOS_ASESOR = ["activo", "pausa", "apagado"]; // pausa: 3 faltas, dura el día. apagado: hasta que Mario lo prenda.
const MIN = 60000;

const limpio = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase().replace(/\s+/g, " ");
const buscar = (lista, texto) => lista.find((x) => limpio(x) === limpio(texto)) ?? null;
export const etapaDe = (t) => buscar(ETAPAS, t);
export const tipoDe = (t) => (limpio(t) === "" ? "Sin tipo" : buscar(TIPOS, t));
const entero = (n) => Number.isInteger(n) && n >= 0;
const texto = (s, max = 80) => typeof s === "string" && s.trim() !== "" && s.length <= max;
const suma = (a) => a.reduce((x, y) => x + y, 0);
const repetidos = (a) => new Set(a).size !== a.length;
const dia = (ms) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City" }).format(ms);

const identificador = (s) => typeof s === "string" && /^[\w-]{1,80}$/.test(s) && !/^[\d_-]{10,}$/.test(s);

// Teléfonos (10 dígitos o más, con cualquier separador) y correos, en textos y en nombres de campo. Los montos como $3,000,000 no cuentan.
const personal = (s) => /[^\s@]+@[^\s@]+\.[a-z]/i.test(s) || /\d(?:[^\da-zà-ÿ]{0,3}\d){9,}/i.test(s.replace(/\d{1,3}(?:,\d{3})+(?![\d,])/g, ""));
export function traeDatosPersonales(v, clave = "", fondo = 0) {
  if (fondo > 12) return true; // nada legítimo viene tan anidado
  if (typeof v === "number") return Math.abs(v) >= 1e9;
  if (typeof v === "string") return clave === "id" && identificador(v) ? false : clave.endsWith("_en") && Number.isFinite(Date.parse(v)) ? false : personal(v);
  return v !== null && typeof v === "object" && Object.entries(v).some(([k, x]) => (!Array.isArray(v) && personal(k)) || traeDatosPersonales(x, Array.isArray(v) ? clave : k, fondo + 1));
}

// ---------- secciones ----------
// Cada una devuelve { datos } si la lectura sirve, o { motivo } si no se puede confiar en ella.
const SECCIONES = {
  bot(s) {
    if (!["abierta", "cerrada"].includes(s.sesion)) return { motivo: "No se sabe si la sesión de 21Online está abierta" };
    for (const k of ["cola", "fichas_hora", "tareas_fallidas", "envios_fallidos"]) if (!entero(s[k])) return { motivo: `Falta o no es válido: ${k}` };
    return { datos: { sesion: s.sesion, cola: s.cola, fichas_hora: s.fichas_hora, tareas_fallidas: s.tareas_fallidas, envios_fallidos: s.envios_fallidos } };
  },

  etapas(s, previa, l) {
    if (l.bot?.sesion !== "abierta") return { motivo: "La sesión de 21Online está cerrada" };
    if (!Array.isArray(s.conteos) || !s.conteos.length) return { motivo: "21Online devolvió una lista vacía" };
    const conteos = [];
    for (const c of s.conteos) {
      const etapa = etapaDe(c?.etapa), tipo = tipoDe(c?.tipo);
      if (!etapa) return { motivo: `Etapa desconocida: ${String(c?.etapa).slice(0, 30)}` };
      if (!tipo) return { motivo: `Tipo de cliente desconocido: ${String(c?.tipo).slice(0, 30)}` };
      if (!entero(c.n) || !entero(c.detenidos) || c.detenidos > c.n) return { motivo: `Cantidades imposibles en ${etapa}` };
      conteos.push({ etapa, tipo, n: c.n, detenidos: c.detenidos });
    }
    if (repetidos(conteos.map((c) => c.etapa + c.tipo))) return { motivo: "Hay etapas contadas dos veces" };
    const total = suma(conteos.map((c) => c.n));
    if (total !== s.total) return { motivo: `Lectura incompleta: se leyeron ${total} de ${s.total}` };
    const antes = previa ? suma(previa.conteos.map((c) => c.n)) : 0;
    if (antes >= 20 && total < antes / 2) return { motivo: `El total bajó de ${antes} a ${total} de golpe` };
    const detalle = {};
    for (const [k, d] of Object.entries(s.detalle ?? {})) {
      const etapa = etapaDe(k);
      const ok = etapa && Array.isArray(d?.indicadores) && d.indicadores.every((i) => texto(i?.v, 20) && texto(i?.e)) &&
        texto(d.titulo) && Array.isArray(d.desglose) && d.desglose.every((x) => texto(x?.n) && entero(x.v));
      if (!ok) return { motivo: `Indicadores ilegibles en ${String(k).slice(0, 30)}` };
      detalle[etapa] = { indicadores: d.indicadores.map(({ v, e }) => ({ v, e })), titulo: d.titulo, desglose: d.desglose.map(({ n, v }) => ({ n, v })) };
    }
    const lista = (a) => (Array.isArray(a) ? a : []);
    const avance = lista(s.avance).map((a) => ({ etapa: etapaDe(a?.etapa), entraron: a?.entraron, pasaron: a?.pasaron }));
    if (avance.some((a) => !a.etapa || !entero(a.entraron) || !entero(a.pasaron) || a.pasaron > a.entraron)) return { motivo: "El avance entre etapas no cuadra" };
    const pares = (a) => lista(a).map((x) => ({ n: x?.n, v: x?.v }));
    const origen = pares(s.origen), faltantes = pares(s.faltantes);
    if ([...origen, ...faltantes].some((x) => !texto(x.n) || !entero(x.v))) return { motivo: "Origen o datos faltantes ilegibles" };
    if (suma(origen.map((x) => x.v)) > total) return { motivo: "El origen suma más clientes de los que hay" };
    if (faltantes.some((x) => x.v > total)) return { motivo: "Faltan más datos que clientes" };
    return { datos: { conteos, detalle, avance, origen, faltantes } };
  },

  equipo(s, previa) {
    if (!Array.isArray(s.asesores) || !s.asesores.length) return { motivo: "La lista de asesores llegó vacía" };
    if (previa && s.asesores.length < previa.asesores.length / 2) return { motivo: "Desapareció más de la mitad de los asesores" };
    if (repetidos(s.asesores.map((a) => a?.id))) return { motivo: "Hay un asesor repetido" };
    const asesores = [];
    for (const a of s.asesores) {
      if (!identificador(a?.id) || !texto(a.nombre) || !ESTADOS_ASESOR.includes(a.estado)) return { motivo: "Un asesor llegó con datos ilegibles" };
      if (!entero(a.recibidos) || !entero(a.contactados) || a.contactados > a.recibidos) return { motivo: `Los números de ${a.nombre} no cuadran` };
      if (!Array.isArray(a.faltas)) return { motivo: `No se pudieron leer las faltas de ${a.nombre}` };
      // Un error de lectura nunca cuenta como falta, y cada cliente cuenta máximo una.
      const vistas = new Set();
      const faltas = a.faltas.filter((f) => f?.lectura_ok === true && identificador(f.id) && texto(f.cliente) && texto(f.motivo, 160) && !vistas.has(f.cliente) && vistas.add(f.cliente));
      asesores.push({ id: a.id, nombre: a.nombre, estado: a.estado, motivo: texto(a.motivo, 160) ? a.motivo : "", recibidos: a.recibidos, contactados: a.contactados, relevos: entero(a.relevos) ? a.relevos : 0,
        faltas: faltas.map(({ id, cliente, motivo }) => ({ id, cliente, motivo })), descartadas: a.faltas.length - faltas.length });
    }
    return { datos: { asesores } };
  },

  clientes(s, previa, l, ahora, vigente) {
    if (!vigente.equipo) return { motivo: "Falta la lista del equipo para comprobarlos" };
    if (!Array.isArray(s.lista)) return { motivo: "No llegó la lista de clientes" };
    if (!s.lista.length && previa?.lista.length && dia(Date.parse(previa.leida_en)) === dia(ahora)) return { motivo: "La lista de hoy llegó vacía" };
    if (repetidos(s.lista.map((c) => c?.id))) return { motivo: "Hay un cliente repetido" };
    const ids = new Set(vigente.equipo.asesores.map((a) => a.id));
    const lista = [];
    for (const c of s.lista) {
      if (!identificador(c?.id) || !texto(c.nombre, 30) || !/^\d{4}$/.test(c.fin4) || !texto(c.canal, 30) || !Number.isFinite(Date.parse(c.llegada_en))) return { motivo: "Un cliente llegó con datos ilegibles" };
      if (!["espera", "contactado", "no_cliente"].includes(c.estado) || !Array.isArray(c.asesores)) return { motivo: `Estado desconocido en ${c.nombre} · ${c.fin4}` };
      if (c.asesores.some((a) => !ids.has(a))) return { motivo: `${c.nombre} · ${c.fin4} está con alguien que no es del equipo` };
      lista.push({ id: c.id, nombre: c.nombre, fin4: c.fin4, canal: c.canal, llegada_en: c.llegada_en, asesores: [...new Set(c.asesores)], estado: c.estado,
        porque: texto(c.porque) ? c.porque : "Sin motivo registrado", detalle: texto(c.detalle, 160) ? c.detalle : "",
        reloj_en: Number.isFinite(Date.parse(c.reloj_en)) ? c.reloj_en : c.llegada_en, minutos: c.estado === "contactado" && entero(c.minutos) ? c.minutos : null });
    }
    return { datos: { lista } };
  },
};

// Nunca se borra un dato bueno por una lectura dudosa: se conserva el último y se avisa.
export function revisarLectura(l, previa = null, ahora = Date.now()) {
  const no = (m) => ({ estado: "rechazada", motivos: [m], vigente: previa });
  if (l === null || typeof l !== "object" || Array.isArray(l)) return no("No llegó una lectura, llegó otra cosa");
  if (!identificador(l.id)) return no("La lectura no trae un identificador válido");
  if (typeof l.leida_en !== "string" || !/T.*(Z|[+-]\d\d:\d\d)$/.test(l.leida_en) || !Number.isFinite(Date.parse(l.leida_en))) return no("La hora de la lectura no es válida o no dice su zona");
  const t = Date.parse(l.leida_en);
  if (t > ahora + 2 * MIN) return no("La lectura viene del futuro: revisa el reloj del Mac");
  if (t < ahora - 10 * MIN) return no("La lectura es vieja");
  if (previa && t <= Date.parse(previa.leida_en)) return no("Ya hay una lectura más reciente");
  if (traeDatosPersonales(l)) return no("La lectura trae un teléfono o correo completo");

  const vigente = { leida_en: l.leida_en }, avisos = [];
  for (const [nombre, revisar] of Object.entries(SECCIONES)) {
    const s = l[nombre], antes = previa?.[nombre] ?? null;
    if (nombre === "etapas" && s === undefined && !antes) { vigente.etapas = null; continue; } // el embudo aún no tiene fuente: no es una falla
    let r = { motivo: "No se pudo leer" };
    if (s !== null && typeof s === "object" && !s.error) try { r = revisar(s, antes, l, ahora, vigente); } catch { r = { motivo: "Llegó con un formato que no se entiende" }; }
    vigente[nombre] = r.datos ? { ...r.datos, leida_en: l.leida_en } : antes;
    if (r.motivo) avisos.push({ seccion: nombre, motivo: r.motivo });
  }
  vigente.avisos = avisos;
  return { estado: avisos.length ? "revision" : "aceptada", motivos: avisos.map((a) => `${a.seccion}: ${a.motivo}`), vigente };
}

// ---------- tableros: cada número sale de la misma lista que se abre al picarlo ----------
const promedio = (a) => (a.length ? Math.round(suma(a) / a.length) : null);
export function tablero(e) {
  const l = (e?.clientes?.lista ?? []).filter((c) => c.estado !== "no_cliente"), atendidos = l.filter((c) => c.estado === "contactado");
  const tiempo = (a) => promedio(a.filter((c) => c.minutos !== null).map((c) => c.minutos));
  return { llegaron: l.length, atendidos: atendidos.length, sin: l.length - atendidos.length, minutos: tiempo(atendidos),
    canales: [...new Set(l.map((c) => c.canal))].map((n) => ({ n, v: l.filter((c) => c.canal === n).length })).sort((a, b) => b.v - a.v),
    asesores: (e?.equipo?.asesores ?? []).map((a) => ({ ...a, minutos: tiempo(atendidos.filter((c) => c.asesores.at(-1) === a.id)) })).sort((a, b) => b.faltas.length - a.faltas.length || b.recibidos - a.recibidos || a.nombre.localeCompare(b.nombre)) };
}

// ---------- qué necesita atención, lo más urgente primero ----------
export const nombreCliente = (c) => `${c.nombre} · ${c.fin4}`;
const NOMBRES = { bot: "el estado del bot", etapas: "Etapas", equipo: "Equipo", clientes: "Clientes" };
export const hora = (iso) => new Intl.DateTimeFormat("es-MX", { timeZone: "America/Mexico_City", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso));

// Por qué está en pausa un asesor, con los clientes que la causaron.
export function porquePausa(a) {
  const motivos = [...new Set(a.faltas.map((f) => f.motivo))].map((m) => `${m}: ${a.faltas.filter((f) => f.motivo === m).map((f) => f.cliente).join(", ")}`);
  return `${a.nombre} juntó ${a.faltas.length === 1 ? "1 falta" : `${a.faltas.length} faltas`} hoy. ${motivos.length ? `${motivos.join(". ")}. ` : ""}No recibe clientes nuevos el resto del día.`;
}

export function atencion(e, ahora = Date.now()) {
  if (!e) return [{ nivel: 1, titulo: "Aún no hay lecturas", texto: "El Mac todavía no manda información.", ir: "bot" }];
  const r = [], pon = (nivel, titulo, t, ir, extra = {}) => r.push({ nivel, titulo, texto: t, ir, ...extra });
  const minutos = Math.floor((ahora - Date.parse(e.leida_en)) / MIN);
  if (minutos > 5) pon(1, "El Mac no da señal", `Última lectura hace ${minutos} minutos. Lo que ves puede haber cambiado.`, "bot");
  if (e.bot?.sesion === "cerrada") pon(1, "21Online cerró la sesión", `Cambios en espera: ${e.bot.cola}. Renuévala en la Mac, como hasta ahora.`, "bot");
  if (e.bot?.fichas_hora >= 60) pon(1, "El freno está activo", "Llegaron 60 fichas o más en una hora. Revisa si es spam.", "bot");
  for (const c of e.clientes?.lista ?? []) if (c.estado !== "no_cliente" && c.asesores.length > 1) pon(1, "Necesita tu decisión", `${c.asesores.length} asesores atienden a ${nombreCliente(c)}. ¿Quién se queda?`, "clientes-por-decidir", { decidir: c.id });
  const fallas = (e.bot?.tareas_fallidas ?? 0) + (e.bot?.envios_fallidos ?? 0);
  if (fallas) pon(2, fallas === 1 ? "1 gestión falló" : `${fallas} gestiones fallaron`, `Tareas: ${e.bot.tareas_fallidas}. Envíos: ${e.bot.envios_fallidos}.`, "bot");
  for (const a of e.avisos ?? []) if (!(a.seccion === "etapas" && e.bot?.sesion === "cerrada")) pon(2, `No se pudo confirmar ${NOMBRES[a.seccion]}`, `${a.motivo}. ${e[a.seccion] ? `Ves el último dato bueno, de las ${hora(e[a.seccion].leida_en)}.` : "Todavía no hay un dato bueno."}`, "bot");
  const lleva = (c) => Math.floor((ahora - Date.parse(c.reloj_en)) / MIN), de = (c) => e.equipo?.asesores.find((a) => a.id === c.asesores[0])?.nombre;
  const quien = (c) => `${nombreCliente(c)}, ${de(c) ? `con ${de(c)}` : "sin asesor"}${lleva(c) < 0 ? `, se reparte a las ${hora(c.reloj_en)}` : `, lleva ${lleva(c)} min`}`;
  const espera = (e.clientes?.lista ?? []).filter((c) => c.estado === "espera" && c.asesores.length < 2);
  if (espera.length) pon(espera.some((c) => lleva(c) > 20) ? 2 : 3, espera.length === 1 ? "1 cliente sin respuesta" : `${espera.length} clientes sin respuesta`, `${espera.map(quien).join(". ")}.`, "clientes-sin-respuesta");
  const pausados = (e.equipo?.asesores ?? []).filter((a) => a.estado === "pausa");
  if (pausados.length) pon(3, pausados.length === 1 ? "1 asesor en pausa" : `${pausados.length} asesores en pausa`, pausados.map(porquePausa).join(" "), "equipo");
  return r.sort((a, b) => a.nivel - b.nivel);
}

export function resumen(e, tipo = null) {
  const c = (e?.etapas?.conteos ?? []).filter((x) => !tipo || x.tipo === tipo);
  const filas = ETAPAS.map((etapa) => ({ etapa, n: suma(c.filter((x) => x.etapa === etapa).map((x) => x.n)), detenidos: suma(c.filter((x) => x.etapa === etapa).map((x) => x.detenidos)) }));
  const proceso = filas.slice(0, 6);
  return { filas, proceso: suma(proceso.map((f) => f.n)), detenidos: suma(proceso.map((f) => f.detenidos)), ganados: filas[6].n, perdidos: filas[7].n,
    atora: proceso.reduce((a, b) => (b.detenidos > a.detenidos ? b : a)) };
}

// ---------- órdenes de Mario al bot ----------
export const ACCIONES = {
  apagar: "Apagar asesor", prender: "Prender asesor", reiniciar_faltas: "Reiniciar faltas", quitar_falta: "Quitar falta",
  asignar: "Asignar cliente", al_reparto: "Mandar al reparto", ya_atendido: "Ya lo atendió", no_es_cliente: "No es cliente",
};

// Qué datos usa cada acción. Lo demás se descarta.
const CAMPOS = { apagar: ["asesor"], prender: ["asesor"], reiniciar_faltas: ["asesor"], quitar_falta: ["asesor", "falta"], asignar: ["cliente", "asesor"], ya_atendido: ["cliente", "asesor"], al_reparto: ["cliente"], no_es_cliente: ["cliente"] };
export const datosDeOrden = (o) => Object.fromEntries(CAMPOS[o.accion].map((k) => [k, o[k]]));
export const objetoDeOrden = (d) => d.cliente ?? d.asesor; // solo puede haber una orden en camino por cliente o asesor

// Devuelve null si la orden procede, o la razón por la que no.
export function revisarOrden(o, e, ahora = Date.now()) {
  if (o === null || typeof o !== "object") return "La orden no es válida";
  if (typeof o.id !== "string" || !/^[0-9a-f-]{36}$/.test(o.id)) return "La orden no trae identificador";
  if (typeof o.accion !== "string" || !Object.hasOwn(ACCIONES, o.accion)) return "Esa acción no existe";
  if (!texto(o.motivo, 200) || o.motivo.trim().length < 3) return "Escribe el motivo";
  if (traeDatosPersonales({ motivo: o.motivo })) return "Quita el teléfono o correo del motivo";
  const asesor = e?.equipo?.asesores.find((a) => a.id === o.asesor), cliente = e?.clientes?.lista.find((c) => c.id === o.cliente);
  const usa = CAMPOS[o.accion];
  if (usa.includes("asesor") && !asesor) return "No encuentro a ese asesor";
  if (usa.includes("cliente") && !cliente) return "No encuentro a ese cliente";
  // Sin datos frescos no se ordena: un asesor pudo empezar a platicar con el cliente mientras tanto.
  if ((usa.includes("asesor") && ahora - Date.parse(e.equipo.leida_en) > 5 * MIN) || (usa.includes("cliente") && ahora - Date.parse(e.clientes.leida_en) > 5 * MIN)) return "Los datos tienen más de 5 minutos. Espera la siguiente lectura";
  if (o.accion === "apagar" && asesor.estado === "apagado") return `${asesor.nombre} ya está apagado`;
  if (o.accion === "prender" && asesor.estado === "activo") return `${asesor.nombre} ya está activo`;
  if (o.accion === "reiniciar_faltas" && !asesor.faltas.length) return `${asesor.nombre} no tiene faltas hoy`;
  if (o.accion === "quitar_falta" && !asesor.faltas.some((f) => f.id === o.falta)) return "Esa falta ya no existe";
  if (o.accion === "asignar" && asesor.estado !== "activo") return `${asesor.nombre} no está recibiendo clientes`;
  if (o.accion === "al_reparto" && cliente.estado === "contactado") return "Un asesor ya platica con este cliente: no se reasigna";
  return null;
}
