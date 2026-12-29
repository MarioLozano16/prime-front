"use client";
import { useState } from "react";
import { Cifra } from "@/componentes/interno/Resumen";
import { useYo } from "@/componentes/Sesion";
import { Boton, Campo, Datos, Dialogo, Entrada, Etiqueta, Formulario, Lista, Tarjeta, Vacio, valor } from "@/componentes/ui";
import { api } from "@/lib/api";
import { type Anuncio, type Control as C, type Demanda, type Entradas, ENTRADAS, INTERRUPTORES, type Medio, parte, type Persona, promueve } from "@/lib/asignaciones";
import { cuando, diaCorto } from "@/lib/formato";
import { configura } from "@/lib/permisos";
import { useDatos } from "@/lib/usar";

export function Medios() {
  const [dias, setDias] = useState("30"), de = useDatos<Medio[]>(`/asignaciones/historico?dias=${dias}`);
  return <Tarjeta titulo="Por dónde entran"><p className="mb-3 text-muted">21Online solo puede dárselo a quien captó la propiedad si el prospecto trae la propiedad ligada. Aquí se ve por qué medio llega con ella.</p><div className="mb-3 max-w-xs"><Campo etiqueta="Periodo"><Lista value={dias} onChange={(e) => setDias(e.target.value)} opciones={[["30", "Últimos 30 días"], ["90", "Últimos 90 días"], ["365", "Último año"]]} /></Campo></div>
    <Datos de={de}>{(xs) => !xs.length ? <Vacio>No hay prospectos en ese periodo.</Vacio> : <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Medios de contacto"><table className="w-full text-left text-sm"><thead><tr>{["Medio", "Prospectos", "Con propiedad", "Con captador conocido", "Hoy los tiene su captador"].map((t, i) => <th key={t} className={`py-2 pr-3 ${i ? "text-right" : ""}`}>{t}</th>)}</tr></thead>
      <tbody>{xs.map((m) => <tr key={m.medio} className="border-t border-line"><td className="py-2 pr-3">{m.medio}</td>{[m.total, parte(m.con_propiedad, m.total), parte(m.con_captador, m.total), parte(m.con_su_captador, m.con_captador)].map((x, i) => <td key={i} className="py-2 pr-3 text-right tabular-nums">{x}</td>)}</tr>)}</tbody></table></div>}</Datos></Tarjeta>;
}

export function Anuncios() {
  const de = useDatos<Anuncio[]>("/asignaciones/anuncios"), [x, setX] = useState<Anuncio | null>(null);
  return <Tarjeta titulo="Anuncios"><p className="mb-3 text-muted">Digan una vez qué propiedad promueve cada anuncio y Salvia sabrá cuál le interesa a quien escriba desde ahí. No la liga en 21Online.</p>
    <Datos de={de}>{(xs) => !xs.length ? <Vacio>Nadie ha escrito desde un anuncio, o los avisos de Zernio están apagados.</Vacio> : <ul className="divide-y divide-line">{xs.map((a) => <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><span className="min-w-0 flex-1 basis-60"><b className="break-words">{a.nombre ?? a.id}</b><span className="block break-words text-sm text-muted">{a.personas === 1 ? "1 persona" : `${a.personas} personas`} · {cuando(a.ultimo)}{a.plataforma && ` · ${a.plataforma}`}{a.campana && ` · Campaña: ${a.campana}`}{a.captador && ` · La captó ${a.captador}`}{(a.desde || a.hasta) && ` · Vale ${[a.desde && `desde el ${diaCorto(a.desde)}`, a.hasta && `hasta el ${diaCorto(a.hasta)}`].filter(Boolean).join(" ")}`}</span>
      {!a.revisado && a.parece && <span className="block text-sm">Se parece a la <b>{a.parece}</b>: confírmenlo</span>}{a.varias && <span className="block break-words text-sm">Promueve {a.varias.replaceAll(",", ", ")}: no se sabe cuál le interesa a cada quien</span>}{a.retiradas && <span className="block break-words text-sm">Ya no está disponible: {a.retiradas.replaceAll(",", ", ")}. Conviene quitar el anuncio</span>}{a.sin_uso && <span className="block text-sm">En dos meses nadie ha escrito por aquí</span>}</span>
      <span className="flex flex-wrap items-center gap-2">{a.vencido && <Etiqueta>Terminó</Etiqueta>}<Etiqueta tono={a.retiradas ? "alerta" : a.propiedad ? "bien" : a.revisado ? "normal" : "aviso"}>{a.propiedad ?? (a.revisado ? "Promueve varias" : "Sin revisar")}</Etiqueta><Boton className="small" aria-label={`Cambiar la propiedad de ${a.nombre ?? a.id}`} onClick={() => setX(a)}>Cambiar</Boton></span></li>)}</ul>}</Datos>
    {x && <Dialogo titulo={x.nombre ?? x.id} alCerrar={() => setX(null)}><Formulario boton="Guardar" listo="Guardado" alListo={() => setX(null)} alEnviar={(f) => api(`/asignaciones/anuncios/${encodeURIComponent(x.id)}`, "PUT", promueve(valor(f, "clave"), valor(f, "plataforma"), valor(f, "desde"), valor(f, "hasta")))}>
      <Campo etiqueta="Clave de la propiedad" ayuda="Si promueve varias, sepárenlas con comas; si no saben cuáles, déjenla vacía."><Entrada name="clave" maxLength={400} defaultValue={x.propiedad ?? x.varias?.replaceAll(",", ", ") ?? (x.revisado ? "" : x.parece ?? "")} /></Campo>
      <Campo etiqueta="Dónde se publica"><Entrada name="plataforma" maxLength={40} defaultValue={x.plataforma ?? ""} placeholder="Facebook, Instagram…" /></Campo>
      <div className="grid gap-3 sm:grid-cols-2"><Campo etiqueta="Vale desde"><Entrada type="date" name="desde" defaultValue={x.desde ?? ""} /></Campo><Campo etiqueta="Vale hasta"><Entrada type="date" name="hasta" defaultValue={x.hasta ?? ""} /></Campo></div></Formulario></Dialogo>}</Tarjeta>;
}

export function Demandas() {
  const de = useDatos<Demanda[]>("/asignaciones/anuncios/demanda");
  return <Tarjeta titulo="Propiedades que mueven gente"><p className="mb-3 text-muted">Últimos 90 días. Los anuncios de varias propiedades no se cuentan para ninguna, y una misma persona puede salir en las dos últimas columnas.</p>
    <Datos de={de}>{(xs) => !xs.length ? <Vacio>Todavía no hay prospectos ligados a una propiedad.</Vacio> : <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Propiedades que mueven gente"><table className="w-full text-left text-sm"><thead><tr>{["Propiedad", "Escribieron por ella", "De ellas, por anuncio", "Prospectos en 21Online"].map((t, i) => <th key={t} className={`py-2 pr-3 ${i ? "text-right" : ""}`}>{t}</th>)}</tr></thead>
      <tbody>{xs.map((x) => <tr key={x.clave} className="border-t border-line"><td className="py-2 pr-3">{x.titulo} <span className="text-muted">· {x.clave}</span>{x.estado !== "ACTIVA" && <span className="block text-muted">Ya no está disponible</span>}</td>{[x.personas, x.anuncios ? `${x.por_anuncio} (${x.anuncios === 1 ? "1 anuncio" : `${x.anuncios} anuncios`})` : x.por_anuncio, x.prospectos].map((y, i) => <td key={i} className="py-2 pr-3 text-right tabular-nums">{y}</td>)}</tr>)}</tbody></table></div>}</Datos></Tarjeta>;
}

export function Solicitudes() {
  const de = useDatos<Entradas>("/asignaciones/entradas");
  return <Tarjeta titulo="Solicitudes para Fuentes de leads"><p className="mb-3 text-muted">Quien pide una propiedad en un formulario antes de escribir por WhatsApp. Cada solicitud se manda una sola vez y luego se comprueba en 21Online.</p>
    <Datos de={de}>{(x) => <>{x.falta && <p className="mb-3"><Etiqueta tono="aviso">No se manda nada</Etiqueta> {x.falta}.</p>}{!x.solicitudes.length ? <Vacio>No hay solicitudes.</Vacio> : <ul className="divide-y divide-line">{x.solicitudes.map((s) => { const [t, tono] = ENTRADAS[s.estado] ?? [s.estado, "normal"]; return <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><span className="min-w-0 flex-1 basis-60"><b>{s.propiedad}</b> · ···{s.telefono}<span className="block text-sm text-muted">{cuando(s.creada_en)}{s.detalle && ` · ${s.detalle}`}</span></span><Etiqueta tono={tono}>{t}</Etiqueta></li>; })}</ul>}</>}</Datos></Tarjeta>;
}

export function Equipo() {
  const de = useDatos<Persona[]>("/asignaciones/equipo"), [p, setP] = useState<Persona | null>(null);
  return <Tarjeta titulo="Quién participa en el reparto"><p className="mb-3 text-muted">No depende de tener cuenta en Salvia. Las personas y su estado salen de 21Online; aquí solo se anota quién participa y sus ausencias.</p>
    <Datos de={de}>{(xs) => !xs.length ? <Vacio>Todavía no se ha leído al equipo de 21Online.</Vacio> : <ul className="divide-y divide-line">{xs.map((x) => <li key={x.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><span className="min-w-0"><b>{x.nombre}</b>{x.ausente_desde && <span className="block text-sm text-muted">Ausente del {diaCorto(x.ausente_desde)}{x.ausente_hasta ? ` al ${diaCorto(x.ausente_hasta)}` : ", sin fecha de regreso"}</span>}</span>
      <span className="flex flex-wrap items-center gap-2"><Etiqueta tono={!x.activo ? "alerta" : x.participa === null ? "aviso" : x.participa ? "bien" : "normal"}>{!x.activo ? "Inactivo en 21Online" : x.participa === null ? "Sin decidir" : x.participa ? "Participa" : "No participa"}</Etiqueta><Boton className="small" aria-label={`Cambiar a ${x.nombre}`} onClick={() => setP(x)}>Cambiar</Boton></span></li>)}</ul>}</Datos>
    {p && <Dialogo titulo={p.nombre} alCerrar={() => setP(null)}><Formulario boton="Guardar" listo="Guardado" alListo={() => setP(null)} alEnviar={(f) => api(`/asignaciones/equipo/${p.id}`, "PUT", { participa: valor(f, "participa") === "" ? null : valor(f, "participa") === "si", ausenteDesde: valor(f, "desde") || null, ausenteHasta: valor(f, "hasta") || null, motivo: valor(f, "motivo") || null })}>
      <Campo etiqueta="Recibe clientes nuevos"><Lista name="participa" defaultValue={p.participa === null ? "" : p.participa ? "si" : "no"} opciones={[["", "Sin decidir"], ["si", "Sí"], ["no", "No"]]} /></Campo><div className="grid gap-3 sm:grid-cols-2"><Campo etiqueta="Ausente desde"><Entrada type="date" name="desde" defaultValue={p.ausente_desde ?? ""} /></Campo><Campo etiqueta="Ausente hasta"><Entrada type="date" name="hasta" defaultValue={p.ausente_hasta ?? ""} /></Campo></div><Campo etiqueta="Motivo"><Entrada name="motivo" maxLength={200} defaultValue={p.motivo ?? ""} /></Campo></Formulario></Dialogo>}</Tarjeta>;
}

export function Control() {
  const yo = useYo(), de = useDatos<C>(configura(yo) ? "/asignaciones/control" : null), [clave, setClave] = useState<string | null>(null);
  if (!configura(yo)) return <Vacio>Solo Dirección puede ver esta parte.</Vacio>;
  return <Datos de={de}>{(c) => {
    const v = Object.fromEntries(c.valores.map((x) => [x.clave, x])), sube = clave !== null && v[clave].valor !== "si";
    return <div className="flex flex-col gap-4"><Tarjeta titulo="Interruptores"><ul className="divide-y divide-line">{Object.entries(INTERRUPTORES).map(([k, t]) => <li key={k} className="flex flex-wrap items-center justify-between gap-3 py-3"><span className="min-w-0 flex-1 basis-60"><b>{t}</b><span className="block text-sm text-muted">{v[k]?.nota}{k === "ejecucion" && !c.ejecucionServidor && ". Bloqueado: 21Online no ofrece una conexión autorizada para asignar"}</span></span><Etiqueta tono={v[k]?.valor === "si" ? k === "emergencia" ? "alerta" : "bien" : "normal"}>{v[k]?.valor === "si" ? "Encendido" : "Apagado"}</Etiqueta>
      <Boton className="small" disabled={k === "ejecucion" && !c.ejecucionServidor} aria-label={`${v[k]?.valor === "si" ? "Apagar" : "Encender"}: ${t}`} onClick={() => setClave(k)}>{v[k]?.valor === "si" ? "Apagar" : "Encender"}</Boton></li>)}</ul>{c.paroFijo && <p className="mt-3">Además, el servidor lo tiene detenido.</p>}</Tarjeta>
      <div className="grid grid-cols-2 gap-3"><Cifra t="Consultas a 21Online este mes" n={c.leidoEsteMes.toLocaleString("es-MX")} nota={`de ${Number(v.api_mes?.valor ?? 0).toLocaleString("es-MX")}`} /><Cifra t="Una decisión caduca en" n={`${v.caducidad_minutos?.valor} min`} /></div>
      <Tarjeta titulo="Cambios">{!c.cambios.length ? <Vacio>Nadie ha cambiado nada.</Vacio> : <ul className="flex flex-col gap-2 text-sm">{c.cambios.map((x, i) => <li key={i}><span className="text-muted">{cuando(x.en)} · {x.quien}</span><span className="block break-words">{INTERRUPTORES[x.clave] ?? x.clave.replaceAll("_", " ")}: {x.antes} → {x.despues}. {x.motivo}</span></li>)}</ul>}</Tarjeta>
      {clave && <Dialogo titulo={`${sube ? "Encender" : "Apagar"}: ${INTERRUPTORES[clave]}`} alCerrar={() => setClave(null)}><Formulario boton="Sí, continuar" listo="Listo" alListo={() => setClave(null)} alEnviar={(f) => api(`/asignaciones/control/${clave}`, "PUT", { valor: sube ? "si" : "no", motivo: valor(f, "motivo") })}><p>{v[clave].nota}.</p><Campo etiqueta="Motivo"><Entrada name="motivo" required maxLength={300} /></Campo></Formulario></Dialogo>}</div>;
  }}</Datos>;
}
