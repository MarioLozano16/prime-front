"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { NuevaVisita, puedeVisitar } from "@/componentes/Cliente";
import { Icono } from "@/componentes/Icono";
import { Foto, Medidas, operacion, Precio, usePropiedades, VerPropiedad } from "@/componentes/Propiedad";
import { useYo } from "@/componentes/Sesion";
import { Boton, claseBoton, Datos, Dialogo, Lista, Pagina } from "@/componentes/ui";
import { abierta, falta, Visita } from "@/componentes/Visita";
import { CITAS, dia as diaDe, diaLargo, hora, hoy, lunes, masDias, mes, titular } from "@/lib/formato";
import { opera } from "@/lib/permisos";
import type { CitaVista, Detalle, Fila, Propiedad } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";

export default function Pagina_() { return <Suspense><Direccion /></Suspense>; }
/** Con ?cita= y ?cliente= se abre directo en esa visita, sin saber su fecha. */
function Direccion() {
  const url = useSearchParams(), cita = Number(url.get("cita")) || null, cliente = Number(url.get("cliente")) || null;
  return <Agenda key={`${cita}-${cliente}`} pide={cita} cliente={cliente} />;
}

function Agenda({ pide, cliente }: { pide: number | null; cliente: number | null }) {
  const yo = useYo(), origen = useDatos<Detalle>(pide && cliente ? `/leads/${cliente}` : null, false), pedida = origen.datos?.citas.find((c) => c.id === pide);
  const [elegido, setElegido] = useState<string | null>(null), [sel, setSel] = useState<number | null>(pide), [asesor, setAsesor] = useState("");
  const [nueva, setNueva] = useState(false), [abre, setAbre] = useState<number | null>(null), [ve, setVe] = useState<Propiedad | null>(null);
  const dia = elegido ?? (pedida ? diaDe(pedida.inicio) : hoy()), desde = lunes(dia);
  const de = useDatos<CitaVista[]>(`/citas?desde=${desde}&hasta=${masDias(desde, 6)}`), leads = useDatos<Fila[]>("/leads"), ps = usePropiedades();
  const ir = (d: string) => { setElegido(d); setSel(null); };
  const semana = de.datos ?? [], visibles = semana.filter((x) => !asesor || String(x.cita.asesorId) === asesor);
  const delDia = visibles.filter((x) => diaDe(x.cita.inicio) === dia).sort((a, b) => a.cita.inicio.localeCompare(b.cita.inicio));
  const actual = delDia.find((x) => x.cita.id === sel) ?? delDia.find((x) => x.cita.estado === "PROPUESTA") ?? delDia[0], casa = (x?: CitaVista) => ps.datos?.find((p) => p.id === x?.cita.propiedadId), p = casa(actual), abiertaEn = semana.find((x) => x.cita.id === abre);
  const asesores = [...new Map([...(leads.datos ?? []).map((l) => [l.asesorId, l.asesor] as const), ...semana.map((x) => [x.cita.asesorId, x.asesor] as const)].filter(([i, n]) => i && n).map(([i, n]) => [String(i), n!] as const)).entries()].sort((a, b) => a[1].localeCompare(b[1], "es"));
  return (
    <Pagina className="ag-agenda" sobre="Cuernavaca · Operación comercial" titulo="Agenda de visitas" accion={<div className="ag-actions">
      {yo.rol !== "ASESOR" && <Lista className="" aria-label="Asesor" vacia="Todos los asesores" opciones={asesores} value={asesor} onChange={(e) => { setAsesor(e.target.value); setSel(null); }} />}
      {opera(yo) && <Boton tono="principal" onClick={() => setNueva(true)}><Icono n="plus" />Nueva visita</Boton>}
    </div>}>
      {origen.error && <p className="nota aviso mb-4">No se pudo abrir la visita del enlace: {origen.error}</p>}
      <div className="ag-pair">
        {actual ? (
          <figure>
            <div className="ag-photo">
              <Foto p={p} alt={p?.titulo} t={64} />
              <div className="ag-caption"><span className="ag-label">{p ? <>{operacion(p)} &nbsp;·&nbsp; ID {p.clave}</> : "Visita"}</span>{p && <button type="button" className="ag-expand" aria-label={`Ver ${p.titulo}`} onClick={() => setVe(p)}><Icono n="expand" t={16} /></button>}</div>
              <div className="ag-legend"><h2>{p?.titulo ?? actual.propiedad ?? actual.cita.lugar}</h2>{p && <Medidas p={p} />}</div>
            </div>
            <div className="ag-foot">{p ? <><div><div className="eyebrow">{p.operacion === "RENTA" ? "Renta mensual" : "Precio de venta"}</div><Precio p={p} /></div><Boton onClick={() => setVe(p)}>Ver ficha <Icono n="arrow-up-right" t={16} /></Boton></>
              : <><div className="min-w-0"><div className="eyebrow">Lugar</div><p className="break-words">{actual.cita.lugar}</p></div><Link href={`/clientes/${actual.cita.leadId}`} className={claseBoton()}>Ver prospecto <Icono n="arrow-up-right" t={16} /></Link></>}</div>
          </figure>
        ) : <div className="panel ag-noitems ag-mainempty"><Icono n="house" t={32} /><h2>Sin visita seleccionada</h2><Link href="/propiedades" className={claseBoton()}>Ver propiedades</Link></div>}
        <article className="panel">
          <div className="ag-line"><h2>{mes(dia)}</h2><div className="ag-nav">
            <Boton className="small" aria-label="Semana anterior" onClick={() => ir(masDias(dia, -7))}><Icono n="chevron-left" t={17} /></Boton>
            <Boton className="small" onClick={() => ir(hoy())}>Hoy</Boton>
            <Boton className="small" aria-label="Semana siguiente" onClick={() => ir(masDias(dia, 7))}><Icono n="chevron-right" t={17} /></Boton>
          </div></div>
          <div className="ag-week">{Array.from({ length: 7 }, (_, i) => masDias(desde, i)).map((d) => {
            const n = visibles.filter((x) => diaDe(x.cita.inicio) === d && x.cita.estado !== "CANCELADA").length;
            return <button key={d} type="button" aria-label={`${titular(d)}, ${n} ${n === 1 ? "visita" : "visitas"}`} aria-pressed={d === dia} onClick={() => ir(d)}>{titular(d).slice(0, 3)}<b>{Number(d.slice(8))}</b><i className={n ? "ag-busy" : ""} /></button>;
          })}</div>
          <div className="ag-date"><b>{titular(dia)}</b><span role="status">{delDia.length} {delDia.length === 1 ? "visita" : "visitas"}</span></div>
          <Datos de={de}>{() => delDia.length ? delDia.map((x) => {
            const c = x.cita, este = x === actual, viva = abierta(c);
            return (
              <div key={c.id} className={`ag-slot ${este ? "ag-picked" : ""}`}>
                <button type="button" className="ag-meeting" aria-pressed={este} onClick={() => setSel(c.id)}>
                  <time>{hora(c.inicio)}</time><Foto p={casa(x)} t={20} /><span className="ag-who"><b>{x.cliente}</b><small>{c.lugar} · {x.asesor ?? "Sin asesor"}</small></span>
                  <span className={`ag-badge ${c.estado === "PROPUESTA" ? "ag-pending" : c.estado === "CANCELADA" || c.estado === "NO_LLEGO" ? "ag-malo" : ""}`}>{CITAS[c.estado]}</span>
                </button>
                {este && <>
                  {c.estado === "PROPUESTA" && falta(c) && <p className="ag-falta">Falta confirmar: {falta(c)}</p>}
                  <div className="ag-row-actions"><Link className={claseBoton()} href={`/bandeja?cliente=${c.leadId}`}><Icono n="message-circle" t={16} />Conversación</Link>
                    <Boton tono={viva && opera(yo) ? "principal" : "normal"} onClick={() => setAbre(c.id)}><Icono n={c.estado === "PROPUESTA" ? "check" : "calendar-clock"} t={16} />{!opera(yo) || !viva ? "Ver detalle" : c.estado === "PROPUESTA" ? "Confirmar visita" : "Gestionar visita"}</Boton></div>
                </>}
              </div>
            );
          }) : <div className="ag-noitems"><Icono n="calendar-days" t={24} /><p className="ag-emptymsg">No hay visitas {asesor && "de este asesor "}el {diaLargo(dia)}.</p>{asesor && <Boton className="small" onClick={() => setAsesor("")}>Ver todos los asesores</Boton>}</div>}</Datos>
        </article>
      </div>
      {nueva && <Datos de={leads}>{(ls) => <NuevaVisita leads={ls.filter((l) => puedeVisitar(l) && (!asesor || String(l.asesorId) === asesor))} dia={dia} alCerrar={() => setNueva(false)} />}</Datos>}
      {abiertaEn && <Dialogo titulo={`Visita de ${abiertaEn.cliente}`} alCerrar={() => setAbre(null)}><Visita cita={abiertaEn.cita} /><Link href={`/clientes/${abiertaEn.cita.leadId}`} className="enlace mt-3">Abrir ficha del prospecto <Icono n="arrow-up-right" t={15} /></Link></Dialogo>}
      {ve && <VerPropiedad p={ve} alCerrar={() => setVe(null)} />}
    </Pagina>
  );
}
