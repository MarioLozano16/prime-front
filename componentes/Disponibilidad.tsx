"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import { diaLargo, hora, hoy, masDias } from "@/lib/formato";
import { configura } from "@/lib/permisos";
import type { Disponible } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";
import { Icono } from "./Icono";
import { useYo } from "./Sesion";
import { Boton, Campo, Datos, Dialogo, Entrada, Etiqueta, Formulario, Interruptor, Orden, Vacio, valor } from "./ui";

/** Quién está, quién está en un descanso y qué tiene en su calendario. Un descanso no quita la guardia. */
export function Disponibilidad() {
  const yo = useYo(), [dia, setDia] = useState(() => hoy()), de = useDatos<Disponible[]>(`/asignaciones/disponibilidad?dia=${dia}`);
  const [pausa, setPausa] = useState<Disponible | null>(null), [enlace, setEnlace] = useState<Disponible | null>(null), [sin, setSin] = useState(false);
  return <>
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <Boton className="small" aria-label="Día anterior" onClick={() => setDia(masDias(dia, -1))}><Icono n="chevron-left" t={17} /></Boton><b role="status" className="min-w-40 text-center text-sm">{diaLargo(dia)}</b>
      <Boton className="small" aria-label="Día siguiente" onClick={() => setDia(masDias(dia, 1))}><Icono n="chevron-right" t={17} /></Boton>{dia !== hoy() && <Boton className="small" onClick={() => setDia(hoy())}>Hoy</Boton>}
    </div>
    <p className="muted mb-4 text-sm">Durante un descanso no recibe clientes nuevos. Conserva su guardia y los clientes que ya tiene.</p>
    <Datos de={de}>{(xs) => !xs.length ? <Vacio>No hay nadie que reciba clientes ni tenga guardia este día.</Vacio> : <ul className="panel divide-y divide-line px-4">{xs.map((x) => (
      <li key={`${x.id}-${x.inicio}`} className="flex flex-wrap items-start justify-between gap-3 py-3">
        <span className="min-w-0 flex-1 basis-60 text-sm"><b className="block break-words text-base">{x.nombre}</b>
          <span className="muted block">{x.inicio && x.fin ? `Guardia de ${x.inicio.slice(0, 5)} a ${x.fin.slice(0, 5)}${x.origen === "21ONLINE" ? " · de 21Online" : ""}` : "Sin guardia este día"}</span>
          {x.pausas.map((p) => <span key={p.id} className="flex flex-wrap items-center gap-x-2">{p.motivo}: {hora(p.desde)} a {p.hasta ? hora(p.hasta) : "su regreso"}{(!p.hasta || Date.parse(p.hasta) > Date.now()) && <Orden tono="texto" aria-label={`${Date.parse(p.desde) > Date.now() ? "Quitar descanso de" : "Ya regresó"} ${x.nombre}`} listo="Listo" hace={async () => { await api(`/asignaciones/pausas/${p.id}`, "DELETE"); await de.recargar(); }}>{Date.parse(p.desde) > Date.now() ? "Quitar" : "Ya regresó"}</Orden>}</span>)}
          {x.citas.map((c, i) => <span key={i} className="muted block break-words">{hora(c.inicio)} a {hora(c.fin)}: {c.titulo}</span>)}
          {x.calendario && (x.error || x.atrasado || !x.leido_en) && <span className="block">{x.error ?? (x.leido_en ? "Su calendario de 21Online no se ha actualizado en horas" : "Su calendario de 21Online todavía no se lee")}</span>}</span>
        <span className="flex flex-wrap items-center gap-2">{dia === hoy() && <Etiqueta tono={x.impide ? "aviso" : "bien"}>{x.impide ?? "Puede recibir"}</Etiqueta>}{dia >= hoy() && <Boton className="small" aria-label={`Anotar descanso de ${x.nombre}`} onClick={() => { setSin(false); setPausa(x); }}>Descanso</Boton>}
          {configura(yo) && <Boton className="small" aria-label={`Calendario de ${x.nombre}`} onClick={() => setEnlace(x)}>Calendario</Boton>}</span>
      </li>))}</ul>}</Datos>
    {pausa && <Dialogo titulo={`Descanso de ${pausa.nombre}`} alCerrar={() => setPausa(null)}><Formulario boton="Guardar" listo="Descanso anotado" alListo={() => { setPausa(null); void de.recargar(); }} alEnviar={(f) => api("/asignaciones/pausas", "POST", { asesorId: pausa.id, desde: `${dia}T${valor(f, "desde")}`, hasta: sin ? null : `${dia}T${valor(f, "hasta")}`, motivo: valor(f, "motivo") })}>
      <div className="grid gap-3 sm:grid-cols-2"><Campo etiqueta="Sale"><Entrada type="time" name="desde" required /></Campo>{!sin && <Campo etiqueta="Regresa"><Entrada type="time" name="hasta" required /></Campo>}</div>
      <Interruptor checked={sin} onChange={(e) => setSin(e.target.checked)}>No se sabe a qué hora regresa</Interruptor>{sin && <p>No recibirá clientes nuevos hasta que alguien marque «Ya regresó».</p>}<Campo etiqueta="Motivo"><Entrada name="motivo" required maxLength={200} placeholder="Comida, trámite…" /></Campo></Formulario></Dialogo>}
    {enlace && <Dialogo titulo={`Calendario de ${enlace.nombre}`} alCerrar={() => setEnlace(null)}><Formulario boton="Guardar" listo="Guardado" alListo={() => { setEnlace(null); void de.recargar(); }} alEnviar={(f) => api(`/asignaciones/calendarios/${enlace.id}`, "PUT", { url: valor(f, "url") || null })}>
      <p>Es el enlace que esa persona genera en 21Online, en «Conectar calendario». Solo trae sus propias citas. Es privado: Salvia no lo vuelve a mostrar.</p><Campo etiqueta="Enlace de suscripción" ayuda={enlace.calendario ? "Ya hay uno guardado. Vacío, se quita." : undefined}><Entrada name="url" type="password" maxLength={1000} required={!enlace.calendario} /></Campo></Formulario></Dialogo>}
  </>;
}
