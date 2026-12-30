"use client";
import Link from "next/link";
import { useState } from "react";
import { Cifra } from "@/componentes/interno/Resumen";
import { Boton, Campo, claseBoton, Datos, Dialogo, Entrada, Etiqueta, Formulario, Lista, Orden, Pagina, Tarjeta, Vacio, valor } from "@/componentes/ui";
import { api } from "@/lib/api";
import { type Cambio, CATEGORIAS, CERTEZAS, type Comparacion, ETIQUETAS, type Filtro, FUENTES, type Incidencia, type Lista as L, ORIGENES, pedir, PRIORIDADES, QUIENES, type Resumen, SEGUIMIENTO, SIN_FILTRO, TIPOS } from "@/lib/calidad";
import { cuando } from "@/lib/formato";
import { useDatos } from "@/lib/usar";

export default function Calidad() {
  const de = useDatos<Resumen>("/calidad/resumen"), [f, setF] = useState<Filtro>(SIN_FILTRO), xs = useDatos<L>(pedir(f)), [x, setX] = useState<Incidencia | null>(null);
  const pon = (y: Partial<Filtro>) => setF({ ...f, pagina: 0, ...y }), reglas = (xs.datos?.reglas ?? []).filter((r) => !f.categoria || r.categoria === f.categoria);
  return (
    <Pagina sobre="Administración" titulo="Calidad de datos" nota="Lo que conviene revisar en propiedades, clientes, prospectos y equipo. Salvia solo lo señala: no corrige, no une y no borra nada."
      accion={<Orden icono="refresh-cw" listo="Revisión terminada" hace={() => api("/calidad/revisar", "POST")}>Revisar ahora</Orden>}>
      <Datos de={de}>{(r) => !r.revision ? <Vacio>Todavía no se ha hecho la primera revisión. Se hace sola cada seis horas, o pueden pedirla ahora.</Vacio> : <>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><Cifra t="Prioridad alta" n={r.alta} /><Cifra t="Prioridad media" n={r.media} /><Cifra t="Prioridad baja" n={r.baja} /><Cifra t="En revisión" n={r.en_revision} nota="Ya las tomó alguien" /></div>
        {r.tipos && <><h2 className="mb-2 mt-4 text-base font-semibold">Qué son en realidad</h2><div className="grid grid-cols-2 gap-3 lg:grid-cols-6">{TIPOS.map(([k, t, nota]) => <Cifra key={k} t={t} n={r.tipos![k] ?? 0} nota={nota} />)}</div>
          <p className="muted mt-3 text-sm">{(r.alta + r.media + r.baja).toLocaleString("es-MX")} casos en {(r.registros ?? 0).toLocaleString("es-MX")} registros distintos: un mismo registro puede tener varios.</p></>}
        <p className="muted my-3 text-sm">Última revisión: {cuando(r.revision.en)}, {r.revision.nuevas} {r.revision.nuevas === 1 ? "nueva" : "nuevas"} y {r.revision.cerradas} {r.revision.cerradas === 1 ? "que se arregló" : "que se arreglaron"}.</p>
        {r.revision.sin_revisar && <p className="nota aviso mb-3">No se pudo revisar por falta de información: {r.revision.sin_revisar}. Sus casos anteriores siguen como estaban.</p>}
      </>}</Datos>
      <Tarjeta titulo="Casos"><div className="mb-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Campo etiqueta="Dónde"><Lista vacia="Todo" opciones={CATEGORIAS} value={f.categoria} onChange={(e) => pon({ categoria: e.target.value, regla: "" })} /></Campo>
        <Campo etiqueta="Prioridad"><Lista vacia="Todas" opciones={Object.entries(PRIORIDADES).map(([k, [t]]) => [k, t])} value={f.prioridad} onChange={(e) => pon({ prioridad: e.target.value })} /></Campo>
        <Campo etiqueta="Qué pasa"><Lista vacia="Cualquier cosa" opciones={reglas.map((r) => [r.regla, `${r.que} (${r.total})`])} value={f.regla} onChange={(e) => pon({ regla: e.target.value })} /></Campo>
        <Campo etiqueta="Seguimiento"><Lista opciones={[["ABIERTAS", "Pendientes"], ...Object.entries(SEGUIMIENTO)]} value={f.estado} onChange={(e) => pon({ estado: e.target.value })} /></Campo>
        <Campo etiqueta="Qué hacer"><Lista vacia="Todo" opciones={Object.entries(ETIQUETAS).map(([k, [t]]) => [k, t])} value={f.etiqueta ?? ""} onChange={(e) => pon({ etiqueta: e.target.value })} /></Campo></div>
        <details className="mb-3"><summary className="cursor-pointer py-2 text-sm font-semibold">Más filtros</summary><div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Campo etiqueta="Origen"><Lista vacia="Todos" opciones={ORIGENES} value={f.origen ?? ""} onChange={(e) => pon({ origen: e.target.value })} /></Campo>
          <Campo etiqueta="Qué tan seguro es"><Lista vacia="Todos" opciones={CERTEZAS} value={f.certeza ?? ""} onChange={(e) => pon({ certeza: e.target.value })} /></Campo>
          <Campo etiqueta="Quién lo corrige"><Lista vacia="Todos" opciones={QUIENES} value={f.quien ?? ""} onChange={(e) => pon({ quien: e.target.value })} /></Campo>
          <Campo etiqueta="Fuente del dato"><Lista vacia="Los dos" opciones={FUENTES} value={f.fuente ?? ""} onChange={(e) => pon({ fuente: e.target.value })} /></Campo>
          <Campo etiqueta="Asesora"><Lista vacia="Todas" opciones={(xs.datos?.asesoras ?? []).map((a) => [a.llave, `${a.nombre} (${a.total})`])} value={f.asesora ?? ""} onChange={(e) => pon({ asesora: e.target.value })} /></Campo>
          <Campo etiqueta="Detectado desde"><Entrada type="date" value={f.desde ?? ""} onChange={(e) => pon({ desde: e.target.value })} /></Campo>
          <Campo etiqueta="Detectado hasta"><Entrada type="date" value={f.hasta ?? ""} onChange={(e) => pon({ hasta: e.target.value })} /></Campo></div></details>
        <Datos de={xs}>{(l) => !l.filas.length ? <Vacio>{l.total ? "Esta hoja ya no tiene casos." : "No hay casos con estos filtros."}</Vacio> : <ul className="divide-y divide-line">{l.filas.map((i) => <li key={i.id}><button type="button" aria-haspopup="dialog" className="flex w-full flex-wrap items-center justify-between gap-3 py-3 text-left" onClick={() => setX(i)}>
          <span className="min-w-0 flex-1 basis-60"><b className="break-words">{i.titulo}</b><span className="block break-words text-sm">{i.que}</span><span className="block break-words text-sm text-muted">{i.evidencia}</span></span>
          <span className="flex flex-wrap items-center gap-2">{i.etiqueta && ETIQUETAS[i.etiqueta] && <Etiqueta tono={ETIQUETAS[i.etiqueta][1]}>{ETIQUETAS[i.etiqueta][0]}</Etiqueta>}{i.estado !== "POR_REVISAR" && <Etiqueta>{SEGUIMIENTO[i.estado]}</Etiqueta>}<Etiqueta tono={PRIORIDADES[i.prioridad]?.[1]}>{PRIORIDADES[i.prioridad]?.[0]}</Etiqueta></span></button></li>)}</ul>}</Datos>
        {xs.datos && (xs.datos.total > xs.datos.hoja || f.pagina > 0) && <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><Boton disabled={!f.pagina} onClick={() => setF({ ...f, pagina: f.pagina - 1 })}>Anteriores</Boton><span className="muted text-sm" role="status">Hoja {f.pagina + 1} de {Math.max(1, Math.ceil(xs.datos.total / xs.datos.hoja))} · {xs.datos.total} en total</span><Boton disabled={(f.pagina + 1) * xs.datos.hoja >= xs.datos.total} onClick={() => setF({ ...f, pagina: f.pagina + 1 })}>Siguientes</Boton></div>}
      </Tarjeta>
      {x && <Caso x={x} alCerrar={() => setX(null)} />}
    </Pagina>
  );
}

function Caso({ x, alCerrar }: { x: Incidencia; alCerrar: () => void }) {
  const de = useDatos<Cambio[]>(`/calidad/${x.id}/historia`, false), dos = useDatos<Comparacion>(`/calidad/${x.id}/comparar`, false);
  return <Dialogo titulo={x.titulo} alCerrar={alCerrar}><div className="flex flex-col gap-3">
    <p><b>{x.que}.</b> {x.explicacion}</p><p><b>Lo que se ve:</b> {x.evidencia}</p>
    {x.porque && <p><b>Por qué pasa:</b> {x.porque}</p>}
    <Datos de={dos}>{(d) => d.filas.length ? <div><table className="w-full table-fixed text-left text-sm"><caption className="sr-only">Lo que dice 21Online y lo que guarda Salvia</caption><thead><tr className="text-muted"><th scope="col" className="py-1 pr-2">Dato</th><th scope="col" className="py-1 pr-2">21Online</th><th scope="col" className="py-1">Salvia</th></tr></thead>
      <tbody className="divide-y divide-line">{d.filas.map((r) => <tr key={r.dato}><th scope="row" className="break-words py-1.5 pr-2 align-top font-normal text-muted">{r.dato}</th><td className="break-words py-1.5 pr-2 align-top">{r.alla ?? "—"}</td><td className="break-words py-1.5 align-top">{r.igual === null && r.aqui === null ? <span className="text-muted">Solo está en 21Online</span> : r.aqui ?? "—"}{r.igual === false && <b className="block text-red">Distinto</b>}</td></tr>)}</tbody></table>
      {d.leido && <p className="muted mt-1 text-sm">21Online se leyó por última vez: {cuando(d.leido)}</p>}</div> : <p className="muted text-sm">No hay datos para comparar.</p>}</Datos>
    {x.legitimo && <p><b>¿Puede ser correcto?</b> {x.legitimo}</p>}
    <p><b>Qué hacer:</b> {x.etiqueta === "CASO_VALIDO" ? "Nada." : x.accion}</p>
    {x.donde && <p><b>Dónde se corrige:</b> {x.donde}. <b>Quién:</b> {QUIENES[x.quien ?? ""] ?? "Oficina"}.</p>}
    {x.origen && <p className="flex flex-wrap items-center gap-2">{x.etiqueta && ETIQUETAS[x.etiqueta] && <Etiqueta tono={ETIQUETAS[x.etiqueta][1]}>{ETIQUETAS[x.etiqueta][0]}</Etiqueta>}<span className="text-sm text-muted">{ORIGENES[x.origen]} · {CERTEZAS[x.certeza ?? ""] ?? "Sin comprobar"}{x.comprobada_en && ` · última comprobación ${cuando(x.comprobada_en)}`}</span></p>}
    <p className="muted break-words text-sm">{CATEGORIAS[x.categoria]} · {x.registro} · desde el {cuando(x.desde)}{x.revisada_por && x.revisada_en && ` · la revisó ${x.revisada_por}, ${cuando(x.revisada_en)}`}{x.resuelta_en && ` · resuelta ${cuando(x.resuelta_en)}`}</p>
    {x.categoria === "PROSPECTO" && x.ficha !== null && <Link href={`/clientes/${x.ficha}`} className={claseBoton()}>Abrir su ficha</Link>}
    <Formulario boton="Guardar" listo="Guardado" alListo={alCerrar} alEnviar={(f) => api(`/calidad/${x.id}`, "PUT", { estado: valor(f, "estado"), nota: valor(f, "nota") || null })}>
      <Campo etiqueta="Seguimiento" ayuda="Si se arregla el dato, el caso se cierra solo. «No es problema» no vuelve a salir mientras no cambie lo que se ve."><Lista name="estado" defaultValue={x.estado} opciones={SEGUIMIENTO} /></Campo>
      <Campo etiqueta="Nota (necesaria si no es problema)"><Entrada name="nota" maxLength={300} /></Campo></Formulario>
    <Datos de={de}>{(cs) => cs.length > 0 && <ul className="flex flex-col gap-2 text-sm" aria-label="Historial">{cs.map((c, i) => <li key={i}><span className="text-muted">{cuando(c.en)} · {c.quien}</span><span className="block break-words">{SEGUIMIENTO[c.antes]} → {SEGUIMIENTO[c.despues]}{c.nota && `. ${c.nota}`}</span></li>)}</ul>}</Datos>
  </div></Dialogo>;
}
