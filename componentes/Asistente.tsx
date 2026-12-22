"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { cuando, hoy, titular } from "@/lib/formato";
import type { Consulta, Propuesta, Tema } from "@/lib/tipos";
import { useAccion } from "@/lib/usar";
import { Icono } from "./Icono";
import { useYo } from "./Sesion";
import { Aviso, Boton, Circulo } from "./ui";

type Hilo = { id: number; pregunta: string; tema?: Tema; r?: Consulta; error?: string };
const PRIMERA = { pregunta: "¿Qué necesita mi atención hoy?", tema: "ATENCION" as Tema };
const SUGERENCIAS: [string, string, string, Tema][] = [["calendar-days", "Visitas de hoy", "¿Cómo va la agenda de hoy?", "VISITAS"], ["users-round", "Sin asignar", "¿Qué prospectos siguen sin asesor?", "SIN_ASESOR"], ["chart-pie", "Consumo de IA", "¿Cuánto se ha gastado este mes?", "CONSUMO"]];

/** Las consultas rápidas las responde el sistema sin costo; lo que se escribe lo responde la IA. Aquí nada se ejecuta sin que Dirección lo confirme. */
export function Asistente() {
  const yo = useYo();
  const [hilos, setHilos] = useState<Hilo[]>([]), [texto, setTexto] = useState(""), [ocupado, setOcupado] = useState(false);
  const caja = useRef<HTMLDivElement>(null), arranco = useRef(false), numero = useRef(0), vigente = useRef(0);
  async function preguntar(pregunta: string, tema?: Tema, desdeCero = false) {
    const id = ++numero.current, tanda = desdeCero ? ++vigente.current : vigente.current, antes = desdeCero ? [] : hilos;
    setOcupado(true); setHilos([...antes.filter((h) => !(h.error && h.pregunta === pregunta)), { id, pregunta, tema }]);
    const pon = (x: Partial<Hilo>) => { if (tanda === vigente.current) setHilos((hs) => hs.map((h) => (h.id === id ? { ...h, ...x } : h))); };
    try { pon({ r: await api<Consulta>("/inteligencia/consultas", "POST", { texto: pregunta, ...(tema ? { tema } : {}), previo: antes.flatMap((h) => (h.r ? [{ pregunta: h.pregunta, respuesta: h.r.texto }] : [])).slice(-6) }) }); }
    catch (e) { pon({ error: (e as Error).message }); }
    finally { if (tanda === vigente.current) setOcupado(false); }
  }
  useEffect(() => { if (!arranco.current) { arranco.current = true; void Promise.resolve().then(() => preguntar(PRIMERA.pregunta, PRIMERA.tema, true)); } });
  useEffect(() => { const c = caja.current; if (c && hilos.length > 1) c.scrollTop = c.scrollHeight; }, [hilos]);
  const rapidas = <div className="iaHints">{SUGERENCIAS.map(([i, t, p, tema]) => <button key={tema} type="button" disabled={ocupado} onClick={() => void preguntar(p, tema)}><Icono n={i} t={15} />{t}</button>)}</div>;
  return (
    <section className="panel iaDesk" aria-label="Asistente de Dirección">
      <div className="iaBar"><span className="iaStar"><Icono n="sparkles" t={23} /></span><div><h2>Asistente de Dirección</h2><small>{titular(hoy())} · Solo consulta</small></div><Circulo icono="rotate-ccw" t={17} titulo="Reiniciar consulta" onClick={() => void preguntar(PRIMERA.pregunta, PRIMERA.tema, true)} /></div>
      <div id="iaChat" ref={caja} tabIndex={0} role="log" aria-label="Consulta">{hilos.map((h) => (
        <div key={h.id} className="contents">
          <div className="iaQ">{h.pregunta}</div>
          <div className="iaA">
            {h.r && <>
              <div className="iaSignature"><Icono n={h.r.origen === "IA" ? "sparkles" : "clipboard-list"} t={17} />JL Prime <small>· {h.r.origen === "IA" ? `IA${h.r.modelo ? ` · ${h.r.modelo}` : ""}` : "Respuesta del sistema, sin IA"}</small></div>
              <p>{h.r.texto}</p>
              {h.r.registros.map((x) => <Link key={`${x.tipo}${x.id}`} className="iaJump" href={x.tipo === "CITA" ? `/agenda?cita=${x.id}${x.leadId ? `&cliente=${x.leadId}` : ""}` : `/clientes/${x.leadId ?? x.id}`}><Icono n={x.tipo === "CITA" ? "calendar-days" : "contact"} /><div><b>{x.titulo}</b><small>{x.detalle}</small></div><Icono n="arrow-up-right" t={17} /></Link>)}
              {h.r.propuesta && <PorConfirmar p={h.r.propuesta} />}
            </>}
            {h.error && <div role="alert" className="nota aviso"><span className="min-w-0 flex-1 basis-52">{h.error}{!h.tema && <><br />Las consultas rápidas siguen disponibles aquí abajo.</>}</span>{(h.tema || !yo.demo) && <Boton className="small" disabled={ocupado} onClick={() => void preguntar(h.pregunta, h.tema)}>Reintentar</Boton>}</div>}
            {!h.r && !h.error && <p role="status" className="muted">Consultando…</p>}
          </div>
        </div>
      ))}</div>
      <div className="iaBottom">
        {rapidas}
        <form className="iaComposer" onSubmit={(e) => { e.preventDefault(); const t = texto.trim(); if (t && !ocupado) { setTexto(""); void preguntar(t); } }}>
          <input aria-label="Consulta para la IA" maxLength={500} placeholder="Pregunte por su operación comercial…" value={texto} onChange={(e) => setTexto(e.target.value)} />
          <button type="submit" disabled={ocupado || !texto.trim()} title="Consultar a la IA" aria-label="Consultar a la IA"><Icono n="arrow-up" t={21} /></button>
        </form>
      </div>
    </section>
  );
}

/** Solo aparece si el servidor propone algo. El servidor vuelve a revisar permisos y vigencia al confirmar. */
function PorConfirmar({ p }: { p: Propuesta }) {
  const { hacer, ocupado, error } = useAccion(), [fin, setFin] = useState<string | null>(null);
  const responder = (como: "confirmar" | "cancelar") => () => void hacer(async () => setFin((await api<{ estado: string; texto: string }>(`/inteligencia/propuestas/${p.id}/${como}`, "POST")).texto));
  return (
    <section className="mt-3 rounded-[10px] border border-line bg-panel p-4" aria-label={`Propuesta: ${p.titulo}`}>
      <h3>{p.titulo}</h3><p className="my-2">{p.resumen}</p>
      {fin !== null ? <p role="status" className="nota">{fin}</p> : <>
        <p className="muted mb-3 text-[13px]">No se ha hecho nada todavía. Vence: {cuando(p.venceEn)}.</p>
        <div className="flex flex-wrap gap-2"><Boton tono="principal" disabled={ocupado} onClick={responder("confirmar")}>{ocupado ? "Un momento…" : "Confirmar"}</Boton><Boton disabled={ocupado} onClick={responder("cancelar")}>Cancelar</Boton></div>
      </>}
      {error && <div className="mt-3"><Aviso>{error}</Aviso></div>}
    </section>
  );
}
