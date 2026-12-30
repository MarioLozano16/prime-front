"use client";
import { Cifra } from "@/componentes/interno/Resumen";
import { Datos, Etiqueta, Tarjeta } from "@/componentes/ui";
import { COMO, type EstadoGeneral as E, POLITICA, RECURSOS, SUCESOS, trajo } from "@/lib/estado";
import { cuando, diaCorto, legible, usd } from "@/lib/formato";
import { useDatos } from "@/lib/usar";

const n = (x: number) => x.toLocaleString("es-MX");
/** Cómo está cada conexión según lo último que hizo, no según si tiene la llave puesta. */
export function EstadoGeneral() {
  const de = useDatos<E>("/integraciones/estado");
  return <Datos de={de}>{({ piezas, consumo21: c, ia, sucesos }) => <div className="mb-4 flex flex-col gap-4">
    <Tarjeta titulo="Cómo está cada conexión"><ul className="divide-y divide-line">{piezas.map((p) => { const [t, tono] = COMO[p.estado]; return <li key={p.nombre} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 py-3">
      <div className="min-w-0 flex-1 basis-60"><b>{p.nombre}</b><p className="break-words text-sm text-muted">{p.detalle}{p.registros !== null && ` · ${n(p.registros)} registros`}{p.duracionMs !== null && ` · tardó ${p.duracionMs < 1000 ? `${p.duracionMs} ms` : `${n(Math.round(p.duracionMs / 1000))} s`}`}</p>
        {p.lectura?.recibidos != null && <p className="text-sm text-muted">Última lectura: {trajo(p.lectura)}{p.lectura.completa && ` · completa ${cuando(p.lectura.completa)}`}</p>}
        {p.falla && <p className="break-words text-sm text-red">Última falla: {p.falla}{p.reintentos ? ` (${p.reintentos} ${p.reintentos === 1 ? "vez" : "veces seguidas"})` : ""}</p>}{p.accion && <p className="text-sm"><b>Qué hacer:</b> {p.accion}</p>}</div>
      <div className="sm:text-right"><Etiqueta tono={tono}>{t}</Etiqueta>{p.bien && <small className="mt-1 block text-muted">Bien: {cuando(p.bien)}</small>}</div></li>; })}</ul></Tarjeta>
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <Tarjeta titulo="Consultas a 21Online este mes" accion={<Etiqueta tono={c.nivel === "BIEN" ? "bien" : c.nivel === "CERCA" ? "aviso" : "alerta"}>{c.porciento}% usado</Etiqueta>}><div className="grid grid-cols-2 gap-3"><Cifra t="Van" n={n(c.van)} nota={`de ${n(c.tope)}`} /><Cifra t="Quedan" n={n(c.restante)} /><Cifra t="Hoy" n={n(c.hoy)} /><Cifra t="Al cierre serían" n={c.alCierre === null ? "Sin dato" : n(c.alCierre)} nota={c.alCierre === null ? "Falta un día completo" : "Si sigue el ritmo de estos días"} /></div>
        {c.pausa && <p className="nota aviso mt-3">21Online pidió esperar. Se reanuda solo: {cuando(c.pausa)}.</p>}{c.politica && <p className="mt-3 text-sm">{POLITICA[c.politica]}{c.promedio != null && ` Al día usa unas ${n(c.promedio)}.`}{c.reinicio && ` La cuenta empieza de nuevo el ${diaCorto(c.reinicio)}.`}</p>}
        {!!c.recursos?.length && <ul className="mt-2 divide-y divide-line">{c.recursos.map((r) => <li key={r.recurso} className="flex justify-between gap-3 py-2 text-sm"><span>{RECURSOS[r.recurso] ?? r.recurso}{r.fallidas > 0 && <span className="text-red"> · {n(r.fallidas)} {r.fallidas === 1 ? "falló" : "fallaron"}</span>}{r.reintentos > 0 && <span className="text-muted"> · {n(r.reintentos)} repetidas</span>}</span><b className="tabular-nums">{n(r.lecturas)}</b></li>)}</ul>}
        <p className="mt-2 text-sm text-muted">Lo cuenta Salvia. La cifra oficial la tiene 21Online.</p></Tarjeta>
      <Tarjeta titulo="Gasto de IA este mes"><div className="grid grid-cols-2 gap-3"><Cifra t="Hoy" n={usd(ia.hoy)} nota={`de ${usd(ia.topeDia)}`} /><Cifra t="Este mes" n={usd(ia.mes)} nota={`de ${usd(ia.topeMes)}`} /></div><p className="mt-3 text-sm text-muted">Al cierre serían unos {usd(ia.alCierre)}.</p>{ia.usos.length > 0 && <ul className="mt-2 divide-y divide-line">{ia.usos.map((u) => <li key={u.uso} className="flex justify-between gap-3 py-2 text-sm"><span>{legible(u.uso)} · {n(u.llamadas)}</span><b>{usd(u.costo)}</b></li>)}</ul>}</Tarjeta>
    </div>
    {sucesos.length > 0 && <Tarjeta titulo="Lo que pasó al leer 21Online"><ul className="divide-y divide-line">{sucesos.map((s, i) => <li key={i} className="py-2 text-sm"><b>{SUCESOS[s.que]}: {s.tipo.toLowerCase()}</b><span className="block text-muted">{cuando(s.en)} · {s.detalle}</span></li>)}</ul></Tarjeta>}
  </div>}</Datos>;
}
