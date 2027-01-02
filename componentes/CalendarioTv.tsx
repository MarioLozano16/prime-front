"use client";
import Script from "next/script";
import { useState } from "react";
import { Icono } from "@/componentes/Icono";
import { Boton, claseBoton, Datos, Dialogo } from "@/componentes/ui";
import { aFecha, previa, type Ajustes, type Dia } from "@/lib/televisiones";
import { useDatos } from "@/lib/usar";

type Vista = { acento: string; luz: string };
/** Los mismos archivos que usa la televisión: lo que se ve aquí es lo que se verá allá. */
type Temas = { deDia: (tema: string, dia: string) => Vista; escena: (v: Vista) => SVGElement };
const temas = () => (window as unknown as { TemasTV?: Temas }).TemasTV;
const MESES = Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(2024, i, 15)).toLocaleDateString("es-MX", { month: "long", timeZone: "UTC" }));

/** El año completo, día por día, con lo que está guardado. */
export function CalendarioTv({ a, nombre, hoy, alProgramar }: { a: Ajustes; nombre: (t: string) => string; hoy: string; alProgramar: (dia: string) => void }) {
  const [anio, setAnio] = useState(Number(hoy.slice(0, 4))), [listo, setListo] = useState(false), [dia, setDia] = useState<Dia | null>(null), de = useDatos<Dia[]>(`/televisiones/ambiente/${anio}`);
  return <section aria-label="Calendario anual">
    <Script src="/tv/js/escenas.js" /><Script src="/tv/js/temas.js" onReady={() => setListo(true)} />
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div><h3>Calendario del año</h3><p className="muted text-sm">Así se verá cada día con lo guardado. Toquen un día para verlo o programarle algo.</p></div>
      <div className="flex items-center gap-2"><Boton aria-label="Año anterior" disabled={anio <= 2026} onClick={() => setAnio(anio - 1)}><Icono n="chevron-left" t={16} /></Boton><b className="tabular-nums" aria-live="polite">{anio}</b><Boton aria-label="Año siguiente" disabled={anio >= 2099} onClick={() => setAnio(anio + 1)}><Icono n="chevron-right" t={16} /></Boton></div></div>
    <Datos de={de}>{(dias) => <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2 xl:grid-cols-3">{MESES.map((m, i) => {
      const son = dias.filter((x) => Number(x.dia.slice(5, 7)) === i + 1), hueco = (new Date(`${son[0]?.dia ?? "2024-01-01"}T12:00:00Z`).getUTCDay() + 6) % 7;
      const fechas = [...new Map(son.filter((x) => x.tema !== "normal").map((x) => [x.tema + (x.titulo ?? ""), x])).values()];
      return <div key={m}><h4 className="mb-1 font-semibold first-letter:uppercase">{m}</h4>
        <div className="grid grid-cols-7 gap-1">{["L", "M", "M", "J", "V", "S", "D"].map((x, k) => <span key={k} aria-hidden className="text-center text-xs text-muted">{x}</span>)}
          {son.map((x, k) => { const v = listo ? temas()?.deDia(x.tema, x.dia) : undefined; return <button key={x.dia} type="button" aria-haspopup="dialog" aria-current={x.dia === hoy ? "date" : undefined} aria-label={`${aFecha(x.dia)}: ${nombre(x.tema)}`} onClick={() => setDia(x)}
            className={`aspect-square min-h-9 rounded-md text-sm tabular-nums ${x.dia === hoy ? "outline-2 outline-offset-1 outline-current" : ""}`} style={{ gridColumnStart: k ? undefined : hueco + 1, background: v?.luz ?? "#1d1a12", color: v?.acento ?? "#d9c58b", boxShadow: x.tema === "normal" ? undefined : `inset 0 -3px ${v?.acento ?? "#d9c58b"}` }}>{k + 1}</button>; })}</div>
        <p className="mt-1 text-sm text-muted">{fechas.length ? fechas.map((x) => nombre(x.tema)).filter((x, k, xs) => xs.indexOf(x) === k).join(" · ") : "Ambiente de la casa, distinto cada día"}</p></div>; })}</div>}</Datos>
    {dia && <Dialogo titulo={aFecha(dia.dia)} alCerrar={() => setDia(null)}><Muestra dia={dia} listo={listo} /><p className="mt-3"><b>{nombre(dia.tema)}</b>{dia.titulo && ` · ${dia.titulo}`}{dia.mensaje && <span className="muted block">{dia.mensaje}</span>}</p>
      <div className="mt-4 flex flex-wrap gap-2"><a className={claseBoton("principal")} href={previa(a, { ...dia })} target="_blank" rel="noreferrer"><Icono n="monitor" t={16} />Ver la pantalla ese día</a><Boton onClick={() => { setDia(null); alProgramar(dia.dia); }}><Icono n="plus" t={16} />Programar algo ese día</Boton></div></Dialogo>}
  </section>;
}

/** El fondo de ese día, dibujado por el mismo código de la televisión. */
function Muestra({ dia, listo }: { dia: Dia; listo: boolean }) {
  const v = listo ? temas()?.deDia(dia.tema, dia.dia) : undefined;
  return <div aria-hidden className="aspect-video overflow-hidden rounded-xl [&>svg]:size-full [&>svg]:opacity-60" style={{ background: v ? `radial-gradient(ellipse at top, ${v.luz}, #09090a)` : "#09090a" }} ref={(el) => { if (el && v) el.replaceChildren(temas()!.escena(v)); }} />;
}
