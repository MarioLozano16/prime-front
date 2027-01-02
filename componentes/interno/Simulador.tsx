"use client";
import { useEffect, useRef, useState } from "react";
import { Aviso, Boton, Campo, Circulo, Datos, Etiqueta, Interruptor, Lista, Orden, Tarjeta, Vacio } from "@/componentes/ui";
import { api } from "@/lib/api";
import { cuando, usd } from "@/lib/formato";
import { type AccesoVista, type Catalogo, type MensajeInterno, VIAS } from "@/lib/interno";
import type { Asesor } from "@/lib/tipos";
import { useAccion, useDatos } from "@/lib/usar";

const PRUEBAS = ["Busco casa en Burgos de hasta 4 millones con alberca", "Dame el enlace de la segunda", "¿Quién captó la 900101?", "Compara la primera y la segunda", "Prepárame la ficha de la 900101", "¿Quién está de guardia hoy?", "¿Qué requiere mi atención hoy?"];
const LIGA = /(https?:\/\/[^\s*]+)/g;
/** Negritas de WhatsApp y enlaces; el texto nunca se interpreta como HTML. */
export function Texto({ t }: { t: string }) {
  return <span className="whitespace-pre-wrap break-words">{t.split(LIGA).map((x, i) => i % 2 ? <a key={i} href={x} target="_blank" rel="noreferrer" className="break-all underline">{x}</a> : x.split(/\*([^*\n]+)\*/g).map((y, j) => j % 2 ? <b key={`${i}-${j}`}>{y}</b> : y))}</span>;
}
export function Mensajes({ xs, vacio }: { xs: MensajeInterno[]; vacio: string }) {
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => { if (caja.current) caja.current.scrollTop = caja.current.scrollHeight; }, [xs.length]);
  return <div className="eq-demo" ref={caja} tabIndex={0} role="log" aria-label="Mensajes">{xs.map((m) => <div key={m.id} className={`eq-msg ${m.autor === "PERSONA" ? "" : "eq-reply"}`}><Texto t={m.texto} /><small className="mt-1 block opacity-75">{cuando(m.en)}{m.envio && ` · ${m.envio.toLowerCase()}`}{m.error && ` · ${m.error}`}</small></div>)}{!xs.length && <Vacio>{vacio}</Vacio>}</div>;
}
export function Tecnico({ m }: { m: MensajeInterno }) {
  return <div className="flex flex-col gap-2 text-sm"><p>{VIAS[m.via ?? ""] ?? "Sin dato"}{m.modelo && ` · ${m.modelo}`} · {m.ms ?? 0} ms · {m.entrada + m.salida} tokens · {usd(m.costo)}</p>
    {m.trazas.map((t, i) => <details key={i} className="rounded-[10px] border border-line px-3 py-2"><summary className="cursor-pointer break-all">{t.herramienta} <Etiqueta tono={t.ok ? "bien" : "alerta"}>{t.ok ? "Bien" : "No"}</Etiqueta>{t.ms !== undefined && ` ${t.ms} ms`}</summary>{t.argumentos !== undefined && <pre className="mt-2 whitespace-pre-wrap break-all text-xs">{JSON.stringify(t.argumentos, null, 1)}</pre>}<p className="mt-2 break-words text-muted">{t.resultado}</p></details>)}
    {!m.trazas.length && <p className="text-muted">No usó herramientas.</p>}</div>;
}
export function Simulador() {
  const [reales, setReales] = useState(false), [quien, setQuien] = useState("rol:ASESOR"), [asesor, setAsesor] = useState(""), [texto, setTexto] = useState(""), [permisos, setPermisos] = useState<string[] | null>(null);
  const de = useDatos<MensajeInterno[]>(`/asistente/simulador?reales=${reales}`), cat = useDatos<Catalogo>("/asistente/permisos", false), ac = useDatos<AccesoVista[]>("/asistente/accesos", false), as = useDatos<Asesor[]>(reales ? "/asesores" : null, false), { hacer, ocupado, error } = useAccion();
  const ofrece = useDatos<string[]>(`/asistente/simulador/herramientas?${quien.startsWith("acceso:") ? `accesoId=${quien.slice(7)}` : `rol=${quien.slice(4)}`}`, false);
  const ultimo = de.datos?.filter((m) => m.autor === "ASISTENTE").at(-1);
  const enviar = () => texto.trim() && void hacer(async () => {
    const [tipo, id] = quien.split(":"), r = await api<{ permisos: string[] }>("/asistente/simulador", "POST", { texto: texto.trim(), reales, ...(tipo === "acceso" ? { accesoId: Number(id) } : { rol: id, asesorId: Number(asesor) || null }) });
    setPermisos(r.permisos); setTexto(""); await de.recargar();
  });
  return <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
    <section className="panel min-w-0 overflow-hidden" aria-label="Simulador">
      <div className="flex flex-wrap items-center justify-between gap-2 p-4 sm:px-5"><div><h2>Simulador</h2><p className="text-sm text-muted">{reales ? "Datos reales, solo consulta" : "Datos de ejemplo"} · Nada sale por WhatsApp</p></div><Orden className="small" hace={() => api(`/asistente/simulador/reiniciar?reales=${reales}`, "POST")} listo="Conversación borrada">Empezar de nuevo</Orden></div>
      <Datos de={de}>{(xs) => <Mensajes xs={xs} vacio="Escriba como lo haría una persona del equipo." />}</Datos>
      {ocupado && <p role="status" className="px-5 pb-2 text-sm text-muted">Pensando…</p>}
      <div className="iFoot">{error && <div className="mb-3"><Aviso>{error}</Aviso></div>}<form className="iComposer" onSubmit={(e) => { e.preventDefault(); enviar(); }}>
        <textarea rows={1} aria-label="Mensaje de prueba" placeholder="Escriba un mensaje…" maxLength={2000} className="!pl-2" value={texto} onChange={(e) => setTexto(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia("(pointer: fine)").matches) { e.preventDefault(); enviar(); } }} />
        <Circulo type="submit" className="isend" icono="send" t={18} titulo="Enviar" disabled={ocupado || !texto.trim()} /></form></div>
    </section>
    <div className="flex min-w-0 flex-col gap-4">
      <Tarjeta titulo="Quién pregunta">
        <Campo etiqueta="Persona o rol"><Lista value={quien} onChange={(e) => setQuien(e.target.value)} opciones={[...(cat.datos?.roles ?? []).map((r) => [`rol:${r.rol}`, `Rol: ${r.nombre}`]), ...(ac.datos ?? []).map((a) => [`acceso:${a.acceso.id}`, `${a.acceso.nombre} ${a.acceso.apellidos}`.trim()])]} /></Campo>
        <Interruptor checked={reales} onChange={(e) => setReales(e.target.checked)}>Usar los datos reales de Salvia</Interruptor>
        {reales && quien.startsWith("rol:") && <Campo etiqueta="Como el asesor"><Lista vacia="Ninguno" value={asesor} onChange={(e) => setAsesor(e.target.value)} opciones={(as.datos ?? []).map((a) => [String(a.id), a.nombre])} /></Campo>}
        <div className="mt-3 flex flex-wrap gap-2">{PRUEBAS.map((p) => <Boton key={p} className="small" onClick={() => setTexto(p)}>{p}</Boton>)}</div>
        {ofrece.datos && <details className="mt-3"><summary className="cursor-pointer">Herramientas a su alcance ({ofrece.datos.length})</summary><ul className="ml-5 mt-2 list-disc text-sm text-muted">{ofrece.datos.map((h) => <li key={h}>{h}</li>)}</ul></details>}
      </Tarjeta>
      <Tarjeta titulo="Última respuesta por dentro">{ultimo ? <Tecnico m={ultimo} /> : <Vacio>Todavía no hay respuestas.</Vacio>}{permisos && cat.datos && <details className="mt-3"><summary className="cursor-pointer">Permisos aplicados ({permisos.length})</summary><p className="mt-2 text-sm text-muted">{cat.datos.permisos.filter((p) => permisos.includes(p.clave)).map((p) => p.nombre).join(", ") || "Ninguno"}</p></details>}</Tarjeta>
    </div>
  </div>;
}
