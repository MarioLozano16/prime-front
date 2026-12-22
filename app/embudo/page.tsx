"use client";
import Link from "next/link";
import { useState } from "react";
import { Marcas } from "@/componentes/Marcas";
import { Datos, Etiqueta, Lista, Pagina } from "@/componentes/ui";
import { dinero, ETAPAS, hace, TIPOS } from "@/lib/formato";
import type { Fila } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";

const TOPE = 40;
export default function Embudo() {
  const de = useDatos<Fila[]>("/leads");
  const [tipo, setTipo] = useState("");
  return (
    <Pagina titulo="Embudo" nota="Para cambiar de etapa, abre al cliente." accion={<div className="w-full sm:w-60"><Lista aria-label="Tipo de cliente" vacia="Todos los tipos" opciones={TIPOS} value={tipo} onChange={(e) => setTipo(e.target.value)} /></div>}>
      <Datos de={de}>{(todos) => <>
        {todos.length >= 500 && <p className="text-suave">Se cuentan los 500 clientes más recientes.</p>}
        <div tabIndex={0} role="region" aria-label="Etapas" className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-3 lg:mx-0 lg:snap-none lg:px-0">
          {Object.entries(ETAPAS).map(([etapa, t]) => {
            const xs = todos.filter((l) => l.etapa === etapa && (!tipo || l.tipo === tipo));
            return (
              <section key={etapa} aria-label={t} className="w-[78vw] max-w-[290px] flex-none snap-start rounded-[20px] bg-tarjeta p-3">
                <h2 className="flex justify-between px-1 pb-3">{t}<span className="tabular-nums text-oro">{xs.length}</span></h2>
                <ul className="flex flex-col gap-2">
                  {xs.slice(0, TOPE).map((l) => (
                    <li key={l.id}><Link href={`/clientes/${l.id}`} className="flex flex-col gap-1 rounded-xl bg-alta p-3 hover:brightness-110">
                      <b className="break-words">{l.cliente}</b>
                      <span className="break-words text-[15px] text-suave">{[l.asesor ?? "Sin asesor", l.zona, l.presupuesto !== null && dinero(l.presupuesto)].filter(Boolean).join(" · ")}</span>
                      {(l.prueba || l.temperatura) && <span className="flex flex-wrap gap-1.5"><Marcas l={l} /></span>}
                      <span className="flex items-center justify-between gap-2 text-sm text-suave">En la etapa {hace(l.etapaEn)}{l.detenido && <Etiqueta tono="alerta">Detenido</Etiqueta>}</span>
                    </Link></li>
                  ))}
                  {!xs.length && <li className="px-1 pb-2 text-suave">Nadie</li>}
                  {xs.length > TOPE && <li><Link href={`/clientes?etapa=${etapa}`} className="inline-flex min-h-11 items-center px-1 font-bold text-oro">Ver los {xs.length}</Link></li>}
                </ul>
              </section>
            );
          })}
        </div>
      </>}</Datos>
    </Pagina>
  );
}
