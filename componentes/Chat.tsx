"use client";
import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { CANALES, dia, envio, hora, hoy, nombre, titular } from "@/lib/formato";
import type { Detalle, Mensaje } from "@/lib/tipos";
import { useAccion } from "@/lib/usar";
import { Turno, Ventanas, type Ventana } from "./Cliente";
import { Icono } from "./Icono";
import { useYo } from "./Sesion";
import { Avatar, Aviso, Boton, Circulo, Dialogo, Vacio } from "./ui";

const borradores = new Map<number, string>(); // lo que se deja a medias al cambiar de conversación

export function Chat({ d, aviso, alReintentar }: { d: Detalle; aviso?: string | null; alReintentar?: () => void }) {
  const yo = useYo(), l = d.lead, id = l.id;
  const caja = useRef<HTMLDivElement>(null), abajo = useRef(true), campo = useRef<HTMLTextAreaElement>(null);
  const [texto, setTexto] = useState(() => borradores.get(id) ?? ""), [ventana, abrir] = useState<Ventana>(null), [rapidas, setRapidas] = useState(false);
  const { hacer, ocupado, error } = useAccion();
  const escribir = (t: string) => { setTexto(t); borradores.set(id, t); };
  const ultimo = d.mensajes.at(-1)?.id;
  useEffect(() => { if (abajo.current && caja.current) caja.current.scrollTop = caja.current.scrollHeight; }, [ultimo]);
  const enviar = () => texto.trim() && hacer(async () => {
    // Pudo cambiar mientras se escribía: baja, reasignación o canal caído. El servidor vuelve a revisar.
    const ahora = await api<Detalle>(`/leads/${id}`);
    if (!ahora.puedeEscribir) throw new Error(ahora.porQueNo ?? "Ya no se le puede escribir a este prospecto");
    await api(`/leads/${id}/mensajes`, "POST", { texto: texto.trim() });
    abajo.current = true; escribir("");
  });
  return (
    <section className="iChat" aria-label={`Conversación con ${l.cliente}`}>
      <div className="iChatHead">
        <Link href="/bandeja" className="iMobile circleBtn" aria-label="Volver a la lista"><Icono n="chevron-left" t={22} /></Link>
        <Avatar de={l.cliente} id={id} />
        <Link href={`/clientes/${id}`} className="iWho min-w-0"><strong className="truncate">{l.cliente}</strong><small><Icono n="message-circle" t={15} />{nombre(CANALES, l.canal)}</small></Link>
        <Link href={`/clientes/${id}`} className="circleBtn" title="Abrir ficha" aria-label="Abrir ficha"><Icono n="contact-round" t={19} /></Link>
        <Circulo icono="ellipsis" t={21} titulo="Acciones" aria-haspopup="dialog" onClick={() => abrir("acciones")} />
      </div>
      {aviso && <div role="alert" className="nota alerta m-3"><span className="min-w-0 flex-1">{aviso} Lo que ve puede estar atrasado.</span><Boton className="small" onClick={alReintentar}>Reintentar</Boton></div>}
      <Mensajes xs={d.mensajes} caja={caja} alMover={(e) => { const c = e.currentTarget; abajo.current = c.scrollHeight - c.scrollTop - c.clientHeight < 60; }} />
      <Turno l={l} />
      <div className="iFoot">
        {error && <div className="mb-3"><Aviso>{error}</Aviso></div>}
        {d.puedeEscribir ? <>
          <form className="iComposer" onSubmit={(e) => { e.preventDefault(); void enviar(); }}>
            <Circulo icono="message-square-quote" t={20} titulo="Respuestas rápidas" aria-haspopup="dialog" onClick={() => setRapidas(true)} />
            <textarea ref={campo} rows={1} aria-label={`Escribir a ${l.cliente}`} placeholder="Escriba un mensaje…" maxLength={4000} value={texto} onChange={(e) => escribir(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia("(pointer: fine)").matches) { e.preventDefault(); void enviar(); } }} />
            <button type="submit" className="circleBtn isend" disabled={ocupado || !texto.trim()} title={l.prueba ? "Enviar (simulado)" : "Enviar por WhatsApp"} aria-label={l.prueba ? "Enviar (simulado)" : "Enviar por WhatsApp"}><Icono n="send" /></button>
          </form>
          {l.prueba && <small>Prospecto ficticio: el mensaje se guarda, pero no se envía.</small>}
        </> : <p className="muted text-sm"><b className="text-ink">No puede escribirle ahora.</b> {d.porQueNo}</p>}
      </div>
      <Ventanas l={l} citas={d.citas} abre={ventana} abrir={abrir} />
      {rapidas && (
        <Dialogo titulo="Respuestas rápidas" alCerrar={() => setRapidas(false)}>
          <div className="jlviews">{[`Gracias por su mensaje. Le atiende ${yo.nombre}, de CENTURY 21 JL Prime.`, "Voy a verificar la disponibilidad y le confirmo por este medio.", "¿Qué otro horario le convendría para la visita?"].map((t) => (
            <button key={t} type="button" onClick={() => { escribir(t); setRapidas(false); setTimeout(() => campo.current?.focus()); }}>{t}</button>
          ))}</div>
        </Dialogo>
      )}
    </section>
  );
}

export function Mensajes({ xs, caja, alMover, className = "iMessages", children }: { xs: Mensaje[]; caja?: React.Ref<HTMLDivElement>; alMover?: React.UIEventHandler<HTMLDivElement>; className?: string; children?: React.ReactNode }) {
  return (
    <div ref={caja} tabIndex={0} role="log" aria-label="Mensajes" className={className} onScroll={alMover}>
      {xs.map((m, i) => {
        const d = dia(m.en);
        return <Fragment key={m.id}>{(i === 0 || dia(xs[i - 1].en) !== d) && <div className="iDay">{d === hoy() ? "Hoy" : titular(d)}</div>}<Globo m={m} /></Fragment>;
      })}
      {!xs.length && !children && <Vacio>Todavía no hay mensajes.</Vacio>}
      {children}
    </div>
  );
}
function Globo({ m }: { m: Mensaje }) {
  const e = envio(m.estado), suyo = m.autor === "CLIENTE";
  return (
    <div className={`iBubble ${suyo ? "" : "mine"} ${e?.fallo ? "falla" : ""}`}>
      {suyo ? <span className="sr-only">Cliente: </span> : <div className="iLabel"><Icono n={m.autor === "BOT" ? "sparkles" : "user-round"} t={15} />{m.autor === "BOT" ? "Agente JL Prime" : m.quien ?? "Oficina"}</div>}
      {m.texto}
      <span className="iMsgMeta">{m.canal !== "WHATSAPP" && `${nombre(CANALES, m.canal)} · `}{hora(m.en)}{e && !e.fallo && <span className="inline-flex items-center gap-1" title={e.texto}><Icono n={m.estado === "LEIDA" || m.estado === "ENTREGADA" ? "check-check" : m.estado === "ENVIADA" ? "check" : "clock-3"} t={15} className={m.estado === "LEIDA" ? "" : "opacity-60"} /><span className={m.estado === "SIMULADA" || m.estado === "PENDIENTE" ? "" : "sr-only"}>{e.texto}</span></span>}</span>
      {e?.fallo && <div className="fallo"><Icono n="triangle-alert" t={15} /><span>{e.texto}{m.error && m.estado !== "SIN_CANAL" && `. ${m.error}`}</span></div>}
    </div>
  );
}
