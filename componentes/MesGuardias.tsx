"use client";
import { useState } from "react";
import { diaLargo, hoy, lunes, masDias, mes, titular } from "@/lib/formato";
import type { Cobertura, DiaGuardias } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";
import { Icono } from "./Icono";
import { Boton, Datos } from "./ui";

const primero = (d: string) => d.slice(0, 8) + "01";
/** Cómo se ve un día. El color nunca va solo: el nombre del botón y la lista de abajo dicen lo mismo con palabras. */
export function cobertura(d: DiaGuardias): [string, string] {
  return d.cerrado ? ["Cerrado", "bg-soft text-muted"] : !d.personas ? ["Sin guardia", "bg-rose text-red"] : d.huecos.length ? ["Con huecos", "bg-sand text-bronze"] : ["Completo", "bg-sage text-green"];
}
/** Qué falta ese día, en palabras. */
export const falta = (d: DiaGuardias) => [...(d.cerrado ? [] : !d.personas ? [d.turnos ? "Nadie puede cubrirlo" : "Sin guardia"] : d.huecos.map((h) => `Nadie de ${h.desde.slice(0, 5)} a ${h.hasta.slice(0, 5)}`)), ...d.avisos];

export function MesGuardias({ alVer }: { alVer: (dia: string) => void }) {
  const [m, setM] = useState(() => primero(hoy())), sigue = primero(masDias(m, 32)), fin = masDias(sigue, -1);
  const de = useDatos<Cobertura>(`/guardias/cobertura?desde=${m}&hasta=${fin}`);
  return <>
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <Boton className="small" aria-label="Mes anterior" onClick={() => setM(primero(masDias(m, -1)))}><Icono n="chevron-left" t={17} /></Boton>
      <b role="status" className="min-w-32 text-center text-sm">{mes(m)}</b>
      <Boton className="small" aria-label="Mes siguiente" onClick={() => setM(sigue)}><Icono n="chevron-right" t={17} /></Boton>
      {m !== primero(hoy()) && <Boton className="small" onClick={() => setM(primero(hoy()))}>Este mes</Boton>}
    </div>
    <Datos de={de}>{(c) => {
      const revisar = c.dias.filter((d) => d.fecha >= hoy() && falta(d).length), vacio = c.dias.every((d) => !d.turnos);
      return <>
        <ul aria-label="Cobertura de los próximos días" className="mb-4 grid gap-3 sm:grid-cols-3">{c.proximos.map((p) => (
          <li key={p.dias} className="panel p-4"><b className="block">Próximos {p.dias} días</b><span>{p.completos} de {p.abiertos} completos</span>
            {p.incompletos + p.vacios > 0 && <span className="muted block text-sm">{[p.incompletos && `${p.incompletos} con huecos`, p.vacios && `${p.vacios} sin guardia`].filter(Boolean).join(" · ")}</span>}</li>
        ))}</ul>
        <p className="muted mb-4 text-sm">{c.ultima ? `La última guardia capturada es la del ${diaLargo(c.ultima)} de ${c.ultima.slice(0, 4)}.` : "No hay ninguna guardia capturada de hoy en adelante."}</p>
        {vacio && <p className="nota aviso mb-4">Sin guardias capturadas en {mes(m).toLowerCase()}.</p>}
        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {["L", "M", "M", "J", "V", "S", "D"].map((x, i) => <span key={i} aria-hidden="true" className="muted text-center text-xs">{x}</span>)}
          {c.dias.map((d, i) => {
            const [texto, color] = cobertura(d);
            return (
              <button key={d.fecha} type="button" title={texto} aria-label={`${diaLargo(d.fecha)}: ${texto}. Ver la semana`} onClick={() => alVer(d.fecha)} aria-current={d.fecha === hoy() ? "date" : undefined}
                style={i ? undefined : { gridColumnStart: (Date.parse(d.fecha) - Date.parse(lunes(d.fecha))) / 86400000 + 1 }}
                className={`flex min-h-12 min-w-0 flex-col items-center justify-center rounded-[10px] border p-1 text-sm sm:min-h-16 ${color} ${d.fecha === hoy() ? "border-green" : "border-transparent"}`}>
                <b>{Number(d.fecha.slice(8))}</b><span className="hidden text-xs sm:block">{texto}</span>
              </button>
            );
          })}
        </div>
        {!vacio && revisar.length > 0 && <section className="panel mt-4 p-4">
          <h3>Por revisar</h3>
          <ul aria-label="Días por revisar">{revisar.map((d) => (
            <li key={d.fecha} className="border-b border-line py-2 text-sm last:border-0"><b>{titular(d.fecha)}</b>{falta(d).map((x) => <span key={x} className="muted block break-words">{x}</span>)}</li>
          ))}</ul>
        </section>}
      </>;
    }}</Datos>
  </>;
}
