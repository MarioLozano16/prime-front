"use client";
import Link from "next/link";
import { useState } from "react";
import { Cifra } from "@/componentes/interno/Resumen";
import { Boton, Campo, claseBoton, Datos, Dialogo, Entrada, Etiqueta, Formulario, Lista, Orden, Pagina, Tarjeta, Vacio, valor } from "@/componentes/ui";
import { api } from "@/lib/api";
import { type Cambio, CATEGORIAS, type Filtro, type Incidencia, type Lista as L, pedir, PRIORIDADES, type Resumen, SEGUIMIENTO, SIN_FILTRO } from "@/lib/calidad";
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
        <p className="muted my-3 text-sm">Última revisión: {cuando(r.revision.en)}, {r.revision.nuevas} {r.revision.nuevas === 1 ? "nueva" : "nuevas"} y {r.revision.cerradas} {r.revision.cerradas === 1 ? "que se arregló" : "que se arreglaron"}.</p>
        {r.revision.sin_revisar && <p className="nota aviso mb-3">No se pudo revisar por falta de información: {r.revision.sin_revisar}. Sus casos anteriores siguen como estaban.</p>}
      </>}</Datos>
      <Tarjeta titulo="Casos"><div className="mb-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Campo etiqueta="Dónde"><Lista vacia="Todo" opciones={CATEGORIAS} value={f.categoria} onChange={(e) => pon({ categoria: e.target.value, regla: "" })} /></Campo>
        <Campo etiqueta="Prioridad"><Lista vacia="Todas" opciones={Object.entries(PRIORIDADES).map(([k, [t]]) => [k, t])} value={f.prioridad} onChange={(e) => pon({ prioridad: e.target.value })} /></Campo>
        <Campo etiqueta="Qué pasa"><Lista vacia="Cualquier cosa" opciones={reglas.map((r) => [r.regla, `${r.que} (${r.total})`])} value={f.regla} onChange={(e) => pon({ regla: e.target.value })} /></Campo>
        <Campo etiqueta="Seguimiento"><Lista opciones={[["ABIERTAS", "Pendientes"], ...Object.entries(SEGUIMIENTO)]} value={f.estado} onChange={(e) => pon({ estado: e.target.value })} /></Campo></div>
        <Datos de={xs}>{(l) => !l.filas.length ? <Vacio>{l.total ? "Esta hoja ya no tiene casos." : "No hay casos con estos filtros."}</Vacio> : <ul className="divide-y divide-line">{l.filas.map((i) => <li key={i.id}><button type="button" aria-haspopup="dialog" className="flex w-full flex-wrap items-center justify-between gap-3 py-3 text-left" onClick={() => setX(i)}>
          <span className="min-w-0 flex-1 basis-60"><b className="break-words">{i.titulo}</b><span className="block break-words text-sm">{i.que}</span><span className="block break-words text-sm text-muted">{i.evidencia}</span></span>
          <span className="flex flex-wrap items-center gap-2">{i.estado !== "POR_REVISAR" && <Etiqueta>{SEGUIMIENTO[i.estado]}</Etiqueta>}<Etiqueta tono={PRIORIDADES[i.prioridad]?.[1]}>{PRIORIDADES[i.prioridad]?.[0]}</Etiqueta></span></button></li>)}</ul>}</Datos>
        {xs.datos && (xs.datos.total > xs.datos.hoja || f.pagina > 0) && <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><Boton disabled={!f.pagina} onClick={() => setF({ ...f, pagina: f.pagina - 1 })}>Anteriores</Boton><span className="muted text-sm" role="status">Hoja {f.pagina + 1} de {Math.max(1, Math.ceil(xs.datos.total / xs.datos.hoja))} · {xs.datos.total} en total</span><Boton disabled={(f.pagina + 1) * xs.datos.hoja >= xs.datos.total} onClick={() => setF({ ...f, pagina: f.pagina + 1 })}>Siguientes</Boton></div>}
      </Tarjeta>
      {x && <Caso x={x} alCerrar={() => setX(null)} />}
    </Pagina>
  );
}

function Caso({ x, alCerrar }: { x: Incidencia; alCerrar: () => void }) {
  const de = useDatos<Cambio[]>(`/calidad/${x.id}/historia`, false);
  return <Dialogo titulo={x.titulo} alCerrar={alCerrar}><div className="flex flex-col gap-3">
    <p><b>{x.que}.</b> {x.explicacion}</p><p><b>Lo que se ve:</b> {x.evidencia}</p><p><b>Qué hacer:</b> {x.accion}</p>
    <p className="muted break-words text-sm">{CATEGORIAS[x.categoria]} · {x.registro} · desde el {cuando(x.desde)}{x.revisada_por && x.revisada_en && ` · la revisó ${x.revisada_por}, ${cuando(x.revisada_en)}`}{x.resuelta_en && ` · resuelta ${cuando(x.resuelta_en)}`}</p>
    {x.categoria === "PROSPECTO" && x.ficha !== null && <Link href={`/clientes/${x.ficha}`} className={claseBoton()}>Abrir su ficha</Link>}
    <Formulario boton="Guardar" listo="Guardado" alListo={alCerrar} alEnviar={(f) => api(`/calidad/${x.id}`, "PUT", { estado: valor(f, "estado"), nota: valor(f, "nota") || null })}>
      <Campo etiqueta="Seguimiento" ayuda="Si se arregla el dato, el caso se cierra solo. «No es problema» no vuelve a salir mientras no cambie lo que se ve."><Lista name="estado" defaultValue={x.estado} opciones={SEGUIMIENTO} /></Campo>
      <Campo etiqueta="Nota (necesaria si no es problema)"><Entrada name="nota" maxLength={300} /></Campo></Formulario>
    <Datos de={de}>{(cs) => cs.length > 0 && <ul className="flex flex-col gap-2 text-sm" aria-label="Historial">{cs.map((c, i) => <li key={i}><span className="text-muted">{cuando(c.en)} · {c.quien}</span><span className="block break-words">{SEGUIMIENTO[c.antes]} → {SEGUIMIENTO[c.despues]}{c.nota && `. ${c.nota}`}</span></li>)}</ul>}</Datos>
  </div></Dialogo>;
}
