"use client";
import Link from "next/link";
import { useState } from "react";
import { Asistente } from "@/componentes/Asistente";
import { Icono } from "@/componentes/Icono";
import { PausaGlobal } from "@/componentes/PausaGlobal";
import { useYo } from "@/componentes/Sesion";
import { Boton, claseBoton, Datos, Dialogo, Pagina, Vacio } from "@/componentes/ui";
import { api } from "@/lib/api";
import { AGENTE, cuando, dia, legible, momento, rango, usd } from "@/lib/formato";
import { configura } from "@/lib/permisos";
import type { Actividad, Inteligencia, Limite } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";

const miles = (n: number | null) => (n === null ? "Sin dato" : n.toLocaleString("es-MX"));
const costo = (n: number) => usd(n).replace("US", "");
/** «2026-12-01» tal cual, o el día de Cuernavaca si llega con hora. */
const fecha = (t: string) => (t.length === 10 ? t : dia(t));

export default function Centro() {
  const yo = useYo(), de = useDatos<Inteligencia>("/inteligencia");
  const [pausa, setPausa] = useState(false), [gasto, setGasto] = useState(false), [todo, setTodo] = useState(false), [ve, setVe] = useState<Actividad | null>(null);
  const activo = de.datos?.agente.estado !== "PAUSA", c = de.datos?.consumo;
  return (
    <Pagina className="iaPage" sobre="Dirección · Operación comercial" titulo="Centro de Inteligencia" accion={<div className="row iaHead">
      {configura(yo) && de.datos && <Boton onClick={() => setPausa(true)}><Icono n={activo ? "pause" : "play"} t={16} />{activo ? "Pausar agente" : "Reactivar agente"}</Boton>}
      <Link href="/inteligencia/agente" className={claseBoton("principal")}><Icono n="sliders-horizontal" t={17} />Configurar agente</Link>
    </div>}>
      <div className="iaGrid">
        <Asistente />
        <div className="iaRail"><Datos de={de}>{({ agente: a, consumo, actividad }) => <>
          <section className="panel iaState">
            <div className="iaBetween"><h2>Agente de WhatsApp</h2><span className={`iaStatus ${AGENTE[a.estado]?.clase ?? "malo"}`}>{AGENTE[a.estado]?.texto ?? a.estado}</span></div>
            {a.detalle && <p className="muted mt-2 text-sm">{a.detalle}</p>}
            <div className="iaStats"><div>Conversaciones<b>{a.conversaciones}</b></div><div>En visita<b>{a.enVisita}</b></div><div>Sin asesor<b>{a.sinAsesor}</b></div></div>
          </section>
          <Consumo c={consumo} alVer={() => setGasto(true)} />
          <section className="panel iaTrail">
            <div className="iaBetween"><h2>Actividad reciente</h2>{actividad.length > 0 && <button type="button" onClick={() => setTodo(true)}>Ver todo <Icono n="arrow-up-right" t={15} /></button>}</div>
            {actividad.map((x) => <Accion key={x.id} x={x} alVer={() => setVe(x)} />)}
            {!actividad.length && <Vacio>El agente todavía no ha hecho nada.</Vacio>}
          </section>
        </>}</Datos></div>
      </div>
      <nav className="iaMas" aria-label="Más de Inteligencia">{[...(configura(yo) ? [["/inteligencia/asistente", "users-round", "Asistente interno"], ["/inteligencia/piloto", "message-circle", "Piloto institucional"]] : []), ["/reportes", "file-text", "Reportes"], ["/ajustes?ver=prompts", "notebook-pen", "Instrucciones"], ["/ajustes?ver=reglas", "settings-2", "Límites y reparto"], ["/ajustes?ver=auditoria", "history", "Auditoría"]].map(([r, i, t]) => <Link key={r} href={r} className={claseBoton()}><Icono n={i} t={16} />{t}</Link>)}</nav>
      {pausa && <PausaGlobal activo={activo} alCerrar={() => setPausa(false)} />}
      {gasto && c && (
        <Dialogo titulo="Consumo del mes" alCerrar={() => setGasto(false)}>
          <div className="iaNote"><Icono n="info" /> Del {rango(fecha(c.desde), fecha(c.hasta))}, en {c.moneda}. Calculado con los tokens de cada llamada.</div>
          {c.porModelo.length ? <div className="iaBill"><b>Modelo</b><b>Entrada</b><b>Salida</b><b>Importe</b>{c.porModelo.map((m) => <Renglon key={m.modelo} m={m} />)}</div> : <Vacio>Sin consumo este mes.</Vacio>}
          <p className="muted text-sm">Entrada y salida se expresan en tokens.</p>
          <p className="mt-3">Mes: <b>{costo(c.total)}</b>{c.topeMes != null && <> de un tope de <b>{costo(c.topeMes)}</b></>}. Hoy: <b>{costo(c.hoy)}</b> de un tope de <b>{costo(c.topeDia)}</b>.</p>
          <Link href="/ajustes?ver=reglas" className={`mt-4 ${claseBoton()}`}>Ver límites</Link>
        </Dialogo>
      )}
      {todo && !ve && <Historial alVer={setVe} alCerrar={() => setTodo(false)} />}
      {ve && <Detalle x={ve} alHistorial={() => { setVe(null); setTodo(true); }} alCerrar={() => { setVe(null); setTodo(false); }} />}
    </Pagina>
  );
}
const Renglon = ({ m }: { m: Inteligencia["consumo"]["porModelo"][number] }) => <><span className="break-words">{m.modelo}</span><span>{miles(m.tokensEntrada)}</span><span>{miles(m.tokensSalida)}</span><strong>{costo(m.costo)}</strong></>;

const grave = (l: Limite) => (l === "ALCANZADO" ? "alto" : l === "CERCA" ? "cerca" : "");
/** La barra compara el mes con su tope; si el servidor todavía no manda tope mensual, compara el día. */
function Consumo({ c, alVer }: { c: Inteligencia["consumo"]; alVer: () => void }) {
  const mes = c.topeMes != null, gasto = mes ? c.total : c.hoy, tope = c.topeMes ?? c.topeDia, uso = tope > 0 ? Math.round((gasto / tope) * 100) : 100, peor: Limite = c.limiteMes === "ALCANZADO" || c.limite === "ALCANZADO" ? "ALCANZADO" : c.limiteMes === "CERCA" || c.limite === "CERCA" ? "CERCA" : "OK";
  const partes = mes && c.porModelo.length ? c.porModelo.map((m) => m.costo) : [gasto]; // con tope del mes, un tramo por modelo, como en la maqueta
  return (
    <section className="panel iaBudget">
      <div className="iaBetween"><h2>Consumo de IA</h2><button type="button" onClick={alVer}>Ver detalle <Icono n="arrow-up-right" t={15} /></button></div>
      <div className="iaBetween iaAmount"><div><b>{costo(gasto)}</b> de {costo(tope)} {c.moneda} {mes ? "este mes" : "hoy"}</div><span>{uso} %</span></div>
      <div className={`iaMeter ${grave((mes ? c.limiteMes : c.limite) ?? "OK")}`} aria-hidden="true" >{partes.map((n, i) => <i key={i} style={{ "--uso": `${tope > 0 ? Math.min(100, (n / tope) * 100) : 100}%` } as React.CSSProperties} />)}</div>
      <div className="iaSplit">{c.porModelo.map((m) => <span key={m.modelo}>{m.modelo} <b>{costo(m.costo)}</b></span>)}</div>
      <p className="muted mt-2 text-sm">{mes ? <>Hoy: {costo(c.hoy)} de {costo(c.topeDia)}</> : <>Este mes: {costo(c.total)}</>}</p>
      {peor !== "OK" && <p className={`mt-2 text-sm font-semibold ${peor === "ALCANZADO" ? "text-red" : "text-bronze"}`}>{peor === "ALCANZADO" ? `Llegó al tope ${c.limiteMes === "ALCANZADO" ? "del mes" : "de hoy"}: contestan las reglas fijas.` : `Está cerca del tope ${c.limiteMes === "CERCA" ? "del mes" : "de hoy"}.`}</p>}
    </section>
  );
}

const ICONOS: [RegExp, string][] = [[/visita/, "calendar-clock"], [/propiedad/, "house"], [/reparto|asign|asesor/, "users-round"], [/humano/, "headset"], [/direccion|baja/, "triangle-alert"], [/resumen/, "file-text"], [/calificar/, "tags"], [/historial/, "history"]];
function Accion({ x, alVer }: { x: Actividad; alVer: () => void }) {
  return <button type="button" className={`iaEvent ${x.ok ? "" : "fallo"}`} onClick={alVer}><span><Icono n={x.ok ? ICONOS.find(([r]) => r.test(x.herramienta))?.[1] ?? "clipboard-check" : "triangle-alert"} t={17} /></span><div><b>{x.titulo}</b><small>{x.cliente ?? "Sin prospecto"}{!x.ok && " · No se pudo"}</small></div><time dateTime={x.en}>{momento(x.en)}</time></button>;
}
function Detalle({ x, alHistorial, alCerrar }: { x: Actividad; alHistorial: () => void; alCerrar: () => void }) {
  const dato = (t: string, v: string) => <div>{t}<b>{v}</b></div>;
  return (
    <Dialogo titulo="Detalle de actividad" alCerrar={alCerrar}>
      <div className="eyebrow">{cuando(x.en)}{!x.ok && " · No se pudo"}</div>
      <h2 className="my-3">{x.titulo}</h2>{x.cliente && <p>{x.cliente}</p>}
      <p className="muted my-3 max-h-60 overflow-y-auto whitespace-pre-wrap break-words">{x.resultado}</p>
      {x.modelo && <div className="iaNote"><Icono n="sparkles" /> {x.modelo}</div>}
      {x.motivoModelo && <div className="my-4"><b>Selección del modelo</b><p className="muted mt-1.5">{x.motivoModelo}</p></div>}
      {x.criterio && <div className="my-4"><b>Regla del sistema</b><p className="muted mt-1.5">{x.criterio}</p></div>}
      <div className="iaData">{dato("Herramienta", legible(x.herramienta))}{dato("Duración", x.duracionMs === null ? "Sin dato" : `${(x.duracionMs / 1000).toFixed(1)} s`)}{dato("Entrada", x.tokensEntrada === null ? "Sin dato" : `${miles(x.tokensEntrada)} tokens`)}{dato("Salida", x.tokensSalida === null ? "Sin dato" : `${miles(x.tokensSalida)} tokens`)}{x.costoUsd !== null && dato("Costo", `${costo(x.costoUsd)} USD`)}</div>
      <p className="muted mt-3 text-[13px]">Duración, tokens y costo son del turno completo.</p>
      <div className="jlchoice"><Boton onClick={alHistorial}>Historial</Boton>{x.leadId && <Link href={`/clientes/${x.leadId}`} className={claseBoton("principal")}>Abrir ficha</Link>}</div>
    </Dialogo>
  );
}
function Historial({ alVer, alCerrar }: { alVer: (x: Actividad) => void; alCerrar: () => void }) {
  const de = useDatos<Actividad[]>("/inteligencia/actividad", false);
  const [mas, setMas] = useState<Actividad[]>([]), [fin, setFin] = useState(false), [error, setError] = useState<string | null>(null), [ocupado, setOcupado] = useState(false);
  async function pedir(antes: number) {
    setOcupado(true); setError(null);
    try { const xs = await api<Actividad[]>(`/inteligencia/actividad?antes=${antes}`); setMas((m) => [...m, ...xs]); setFin(xs.length < 50); } catch (e) { setError((e as Error).message); } finally { setOcupado(false); }
  }
  return (
    <Dialogo titulo="Historial de acciones" alCerrar={alCerrar}>
      <Datos de={de}>{(xs) => {
        const todas = [...xs, ...mas];
        return <>
          {todas.map((x) => <Accion key={x.id} x={x} alVer={() => alVer(x)} />)}
          {!todas.length && <Vacio>Sin acciones registradas.</Vacio>}
          {error && <p role="alert" className="nota alerta mt-3">{error}</p>}
          {xs.length >= 50 && !fin && <Boton className="mt-4 w-full" disabled={ocupado} onClick={() => void pedir(todas.at(-1)!.id)}>{ocupado ? "Un momento…" : "Ver anteriores"}</Boton>}
        </>;
      }}</Datos>
    </Dialogo>
  );
}
