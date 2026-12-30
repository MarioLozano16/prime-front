"use client";
import { useState } from "react";
import { Cifra } from "@/componentes/interno/Resumen";
import { useYo } from "@/componentes/Sesion";
import { Aviso, Campo, Datos, Dialogo, Entrada, Etiqueta, Formulario, Lista, Orden, Pestanas, Tarjeta, Vacio, valor } from "@/componentes/ui";
import { api } from "@/lib/api";
import { acierto, type Caso, CLASES, type Detalle, estado, EVIDENCIAS, FILTROS, type Panorama, PROPIEDAD, QUE_HACER } from "@/lib/asignaciones";
import { cuando, diaCorto, plano } from "@/lib/formato";
import { configura } from "@/lib/permisos";
import { categoria, explica, MOTIVOS, REVISIONES } from "@/lib/supervision";
import { useDatos } from "@/lib/usar";

const Estado = ({ k }: { k: string }) => { const [t, tono] = estado(k); return <Etiqueta tono={tono}>{t}</Etiqueta>; };
export function Casos() {
  const [dias, setDias] = useState("7"), [filtro, setFiltro] = useState("todos"), [busca, setBusca] = useState(""), [id, setId] = useState<number | null>(null), de = useDatos<Panorama>(`/asignaciones?dias=${dias}`);
  return <><Datos de={de}>{(p) => {
    const a = acierto(p.resumen), pasa = FILTROS.find(([x]) => x === filtro)![2], ve = p.casos.filter((c) => pasa(c) && plano([c.cliente, c.actual, c.toca, c.propiedad].join(" ")).includes(plano(busca)));
    return <div className="flex flex-col gap-4">
      {p.detenido ? <Aviso>Está puesto el paro de emergencia: no se compara nada.</Aviso> : !p.encendida && <Aviso>La comparación está apagada. Dirección la enciende en «Control»; solo observa y no cambia nada en 21Online.</Aviso>}
      {p.sinGuardia.length > 0 && <Aviso>Faltan guardias en Salvia para {p.sinGuardia.slice(0, 5).map(diaCorto).join(", ")}{p.sinGuardia.length > 5 && ` y ${p.sinGuardia.length - 5} días más`}. Esos días no se podrá saber a quién le tocan los clientes.</Aviso>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><Cifra t="Prospectos comparados" n={p.resumen.total} /><Cifra t="Llegaron bien desde el inicio" n={a.texto} nota={a.nota} /><Cifra t="Por corregir en 21Online" n={p.resumen.por_corregir} nota={p.resumen.minutos_en_corregir === null ? undefined : `Se corrigen en ${p.resumen.minutos_en_corregir} min`} /><Cifra t="Sin poder comprobar" n={p.resumen.sin_determinar} nota="No se cuentan como error de nadie" /></div>
      {p.clases?.length ? <Tarjeta titulo="Cómo llegaron"><ul className="divide-y divide-line">{Object.entries(CLASES).map(([k, t]) => [t, p.clases!.find((x) => x.clase === k)?.total ?? 0] as const).filter(([, n]) => n).map(([t, n]) => <li key={t} className="flex justify-between gap-3 py-2"><span className="min-w-0">{t}</span><b className="tabular-nums">{n}</b></li>)}</ul></Tarjeta> : null}
      {p.vinculos?.length ? <Tarjeta titulo="Origen y propiedad"><p className="mb-3 text-muted">Una consulta general no pide ninguna propiedad: no tenerla no es un error.</p><ul className="divide-y divide-line">{p.vinculos.map((v) => <li key={`${v.estado}${v.como}`} className="flex justify-between gap-3 py-2"><span className="min-w-0">{PROPIEDAD[v.estado] ?? v.estado}{v.como && <span className="block text-sm text-muted">{v.como}</span>}</span><b className="tabular-nums">{v.total}</b></li>)}</ul></Tarjeta> : null}
      <Tarjeta titulo="Prospectos"><div className="mb-3 grid gap-3 sm:grid-cols-2"><Campo etiqueta="Periodo"><Lista value={dias} onChange={(e) => setDias(e.target.value)} opciones={[["1", "Últimas 24 horas"], ["7", "Últimos 7 días"], ["30", "Últimos 30 días"], ["90", "Últimos 90 días"]]} /></Campo><Campo etiqueta="Buscar"><Entrada type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Cliente, asesora o clave" /></Campo></div>
        <Pestanas etiqueta="Qué prospectos ver" activa={filtro} alElegir={setFiltro} opciones={FILTROS.map(([x, t, f]) => ({ id: x, texto: `${t} (${p.casos.filter(f).length})` }))} />
        {!ve.length ? <Vacio>{p.casos.length ? "Ninguno con ese filtro." : "Todavía no hay prospectos comparados."}</Vacio> : <ul className="mt-3 divide-y divide-line">{ve.map((c) => <Renglon key={c.id} c={c} abrir={() => setId(c.id)} />)}</ul>}
      </Tarjeta>
    </div>;
  }}</Datos>{id !== null && <Dialogo titulo="Cómo se decidió" alCerrar={() => setId(null)}><Uno id={id} noAsigna={de.datos?.noAsigna ?? null} /></Dialogo>}</>;
}
function Renglon({ c, abrir }: { c: Caso; abrir: () => void }) {
  return <li><button type="button" onClick={abrir} className="flex w-full flex-wrap items-start justify-between gap-x-4 gap-y-2 py-3 text-left">
    <span className="min-w-0 flex-1 basis-60"><b className="break-words">{c.cliente}</b>{c.telefono && <span className="text-muted"> ···{c.telefono}</span>}<span className="block text-sm text-muted">{[c.canal, c.propiedad, cuando(c.entro_en)].filter(Boolean).join(" · ")}</span></span>
    <span className="min-w-0 flex-1 basis-60 text-sm">Lo tiene <b>{c.actual ?? "nadie"}</b>{c.toca && c.toca !== c.actual && <span className="block">Le toca a <b>{c.toca}</b></span>}{c.porque && !c.acerto && <span className="block text-muted">{c.porque}</span>}</span><Estado k={c.estado} /></button></li>;
}
/** Lo que concluye Salvia y, aparte, lo que concluye una persona. Nada de esto sale de Salvia. */
function Revision({ c, id }: { c: Detalle; id: number }) {
  const [t, tono, haz, futura] = categoria(c.categoria), [que, setQue] = useState("REVISADA"), pide = ["OBSERVACION", "EXCEPCION"].includes(que);
  return <><div className="rounded-[10px] bg-soft px-4 py-3"><Etiqueta tono={tono}>{t}</Etiqueta><p className="mt-2">{explica(c)}</p>{!!c.motivos && <ul className="mt-2 list-disc pl-5 text-sm">{c.motivos.split(",").map((m) => <li key={m}>{MOTIVOS[m] ?? m}</li>)}</ul>}</div>
    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm"><dt className="text-muted">Simulación</dt><dd>{c.toca && c.toca !== c.actual ? `Pasaría de ${c.actual ?? "nadie"} a ${c.toca}. ${c.motivo ?? ""}` : "No propone ningún cambio"}</dd><dt className="text-muted">Qué conviene hacer</dt><dd>{haz}</dd><dt className="text-muted">Más adelante</dt><dd>{futura}</dd><dt className="text-muted">Certeza</dt><dd>{{ ALTA: "Alta", MEDIA: "Media", BAJA: "Baja" }[c.certeza ?? ""] ?? "Sin dato"}</dd>{c.lead_key && <><dt className="text-muted">Prospecto en 21Online</dt><dd className="break-all">{c.lead_key}</dd></>}</dl>
    {!!c.revisiones?.length && <ul className="text-sm">{c.revisiones.map((r) => <li key={r.en}><b>{REVISIONES[r.que] ?? r.que}</b>{r.nota && `: ${r.nota}`} <span className="text-muted">· {r.quien}, {cuando(r.en)}</span></li>)}</ul>}
    <Formulario boton="Guardar revisión" listo="Quedó anotado" alEnviar={(f) => api(`/asignaciones/${id}/revision`, "POST", { que, nota: valor(f, "nota") || null })}><Campo etiqueta="Qué concluyen" ayuda="Solo se guarda en Salvia. No cambia a la asesora ni avisa a nadie."><Lista value={que} onChange={(e) => setQue(e.target.value)} opciones={REVISIONES} /></Campo><Campo etiqueta={pide ? "Nota" : "Nota (opcional)"}><Entrada name="nota" maxLength={500} required={pide} /></Campo></Formulario></>;
}
export function Uno({ id, noAsigna }: { id: number; noAsigna: string | null }) {
  const yo = useYo(), de = useDatos<Detalle>(`/asignaciones/${id}`);
  return <Datos de={de}>{(c) => <div className="flex flex-col gap-4">
    <div className="flex flex-wrap items-center justify-between gap-2"><b>{c.cliente}</b><Estado k={c.estado} /></div><p>{c.detalle}</p>{c.categoria && <Revision c={c} id={id} />}
    {c.clase && <div><b>{CLASES[c.clase] ?? c.clase}</b>{c.porque && <p className="text-muted">{c.porque}</p>}</div>}
    <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm"><dt className="text-muted">Llegó</dt><dd>{cuando(c.entro_en)}{c.canal && `, por ${c.canal}`}</dd><dt className="text-muted">Ya era cliente de</dt><dd>{c.anterior ?? "Nadie, que se sepa"}{c.anterior_como && <span className="block text-muted">{c.anterior_como}</span>}</dd><dt className="text-muted">De guardia</dt><dd>{c.guardia?.length ? c.guardia.join(", ") : "Sin capturar"}{c.guardia_dia && <span className="block text-muted">{diaCorto(c.guardia_dia)}</span>}</dd><dt className="text-muted">21Online se lo dio a</dt><dd>{c.inicial ?? "Nadie"}</dd><dt className="text-muted">Lo tiene ahora</dt><dd>{c.actual ?? "Nadie"}</dd><dt className="text-muted">Le toca a</dt><dd>{c.toca ?? c.decision?.quien ?? "Sin decidir"}</dd><dt className="text-muted">Propiedad que pidió</dt><dd>{c.propiedad ? `${c.propiedad}. ${c.propiedad_de ?? ""}` : "No se sabe"}</dd><dt className="text-muted">Ligada en 21Online</dt><dd>{c.propiedad_21 ?? "Ninguna"}</dd><dt className="text-muted">La captó</dt><dd>{c.captador ?? "No se ve"}</dd><dt className="text-muted">Conversación</dt><dd>21Online no informa quién la tiene ni si ya contestaron</dd></dl>
    {QUE_HACER[c.estado] && <Aviso><b>Qué sigue:</b> {QUE_HACER[c.estado]}</Aviso>}
    {c.decision && <><h3>Por qué</h3><ol className="list-decimal pl-5">{c.decision.pasos.map((p, i) => <li key={i}>{p}</li>)}</ol>{c.decision.descartados.length > 0 && <ul className="list-disc pl-5 text-sm text-muted">{c.decision.descartados.map((d, i) => <li key={i}>{d.quien}: {d.porque}</li>)}</ul>}{c.decision.faltan.length > 0 && <Aviso>{c.decision.faltan.join(". ")}</Aviso>}</>}
    <Formulario boton="Guardar propiedad" listo="Se volvió a decidir" alEnviar={(f) => api(`/asignaciones/${id}/propiedad`, "POST", { clave: valor(f, "clave"), evidencia: valor(f, "evidencia") })}><div className="grid gap-3 sm:grid-cols-2"><Campo etiqueta="Clave de la propiedad que pidió"><Entrada name="clave" required maxLength={40} /></Campo><Campo etiqueta="Cómo se sabe"><Entrada name="evidencia" required maxLength={300} placeholder="Lo escribió en su mensaje" /></Campo></div></Formulario>
    {c.propiedades.length > 0 && <ul className="text-sm">{c.propiedades.map((p, i) => <li key={i}>{p.clave}: {EVIDENCIAS[p.que] ?? p.que}. {p.evidencia}</li>)}</ul>}
    <h3>Historia</h3><ul className="flex flex-col gap-2 text-sm">{c.historia.map((h, i) => <li key={i}><span className="text-muted">{cuando(h.en)} · {h.quien}</span><span className="block break-words">{h.texto}</span></li>)}</ul>
    <div className="flex flex-wrap gap-2">{c.revisada_por ? <p className="text-muted">Revisada por {c.revisada_por}</p> : c.categoria ? null : <Orden listo="Quedó revisada" hace={() => api(`/asignaciones/${id}/revisada`, "POST")}>Marcar como revisada</Orden>}<Orden icono="refresh-cw" listo="Se volvió a evaluar" hace={() => api(`/asignaciones/${id}/reevaluar`, "POST")}>Volver a evaluar</Orden>{configura(yo) && c.estado === "EJECUCION_NO_DISPONIBLE" && !noAsigna && <Orden tono="principal" listo="Se pidió la asignación" hace={() => api(`/asignaciones/${id}/asignar`, "POST")}>Asignar en 21Online</Orden>}</div>
    {c.estado === "EJECUCION_NO_DISPONIBLE" && noAsigna && <p className="text-sm text-muted">{noAsigna}. Hay que cambiar a la asesora en el Pipeline de 21Online; aquí se confirma solo.</p>}
  </div>}</Datos>;
}
