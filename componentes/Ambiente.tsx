"use client";
import { useState } from "react";
import { CalendarioTv } from "@/componentes/CalendarioTv";
import { Icono } from "@/componentes/Icono";
import { Area, Aviso, Boton, Campo, claseBoton, Datos, Dialogo, Entrada, Etiqueta, Formulario, Interruptor, Lista, notificar, Orden, Pestanas, Tarjeta, Vacio, valor } from "@/componentes/ui";
import { api } from "@/lib/api";
import { cuando } from "@/lib/formato";
import { diaMes, PARTES, previa, type Ajuste, type Ajustes, type Ambiente as Tipo, type Evento, type Fiesta } from "@/lib/televisiones";
import { useAccion, useDatos } from "@/lib/usar";

const MODOS = [{ id: "AUTO", texto: "Automático" }, { id: "MANUAL", texto: "Tema fijo" }, { id: "NORMAL", texto: "Sin festividades" }];
const Muestra = ({ a, x, children }: { a: Ajustes; x: Parameters<typeof previa>[1]; children: string }) => <a className={claseBoton()} href={previa(a, x)} target="_blank" rel="noreferrer"><Icono n="monitor" t={16} />{children}</a>;

export function Ambiente() {
  const de = useDatos<Tipo>("/televisiones/ambiente");
  return <Tarjeta titulo="Ambiente de las pantallas" className="mt-4"><Datos de={de}>{(d) => <Editor d={d} />}</Datos></Tarjeta>;
}

/** Lo que se cambia se queda aquí hasta guardar: un sondeo no lo borra, y si alguien más guardó antes, la API lo dice. */
function Editor({ d }: { d: Tipo }) {
  const [mio, setMio] = useState<{ version: number; a: Ajustes } | null>(null), [fiesta, setFiesta] = useState<Fiesta | null>(null), [evento, setEvento] = useState<number | null>(null), [para, setPara] = useState(""), { hacer, ocupado, error } = useAccion();
  const a = mio?.a ?? d.ajustes, pon = (x: Partial<Ajustes>) => setMio({ version: mio?.version ?? d.version, a: { ...a, ...x } });
  const temas = [...Object.entries(d.temas), ...d.fiestas.map((f) => [f.clave, f.nombre])], nombre = (t: string) => temas.find(([k]) => k === t)?.[1] ?? t;
  const manda = async (x: Ajustes, version: number) => { await api("/televisiones/ambiente", "PUT", { version, ajustes: { ...x, mensajes: x.mensajes.map((m) => m.trim()).filter(Boolean) } }); setMio(null); notificar("Guardado: las pantallas cambian en unos segundos"); };
  const fija = d.fiestas.find((f) => f.clave === a.tema), muestra = a.modo === "MANUAL" ? { tema: a.tema ?? "normal", titulo: a.titulo || fija?.fabrica.titulo, mensaje: a.mensaje || fija?.fabrica.mensaje } : a.modo === "NORMAL" ? { tema: "normal" } : d.hoy;
  return <div className="flex flex-col gap-5">
    <p><b>Ahora: {nombre(d.hoy.tema)}.</b> {[d.hoy.titulo, d.hoy.hasta && `hasta el ${diaMes(d.hoy.hasta)}`].filter(Boolean).join(" · ")} <span className="muted block text-sm">Es solo decoración: no cambia guardias, horarios ni días cerrados.{d.en && ` Último cambio: ${cuando(d.en)}, por ${d.quien}.`}</span></p>
    <Pestanas etiqueta="Tema de la pantalla" opciones={MODOS} activa={a.modo} alElegir={(m) => pon({ modo: m as Ajustes["modo"] })} />
    {a.modo === "MANUAL" && <div className="grid gap-4 sm:grid-cols-2">
      <Campo etiqueta="Tema"><Lista value={a.tema ?? ""} vacia="Elijan uno" opciones={temas} onChange={(e) => pon({ tema: e.target.value || null })} /></Campo>
      <Campo etiqueta="Último día (opcional)" ayuda="Después vuelve solo al automático."><Entrada type="date" value={a.hasta ?? ""} onChange={(e) => pon({ hasta: e.target.value || null })} /></Campo>
      <Campo etiqueta="Título (opcional)"><Entrada maxLength={60} value={a.titulo ?? ""} placeholder={fija?.fabrica.titulo ?? ""} onChange={(e) => pon({ titulo: e.target.value || null })} /></Campo>
      <Campo etiqueta="Mensaje (opcional)"><Entrada maxLength={140} value={a.mensaje ?? ""} placeholder={fija?.fabrica.mensaje ?? ""} onChange={(e) => pon({ mensaje: e.target.value || null })} /></Campo></div>}
    <div className="grid gap-4 sm:grid-cols-2">
      <Campo etiqueta="Cantidad de adornos"><Lista value={a.intensidad} opciones={{ SIN: "Sin adornos, solo colores", SUTIL: "Sutil", MEDIA: "Media", ALTA: "Alta" }} onChange={(e) => pon({ intensidad: e.target.value as Ajustes["intensidad"] })} /></Campo>
      <Interruptor checked={a.animaciones} onChange={(e) => pon({ animaciones: e.target.checked })}>Adornos con movimiento</Interruptor></div>
    <Campo etiqueta="Mensajes de la oficina" ayuda="Uno por renglón, hasta 12. Se turnan abajo de la pantalla. Los ve cualquiera que pase: nada privado."><Area value={a.mensajes.join("\n")} onChange={(e) => pon({ mensajes: e.target.value.split("\n").slice(0, 12).map((m) => m.slice(0, 140)) })} /></Campo>
    <fieldset><legend className="mb-1 font-semibold">Qué se ve en la pantalla</legend><div className="grid gap-x-4 sm:grid-cols-2 lg:grid-cols-3">{d.partes.map((p) => <Interruptor key={p} checked={!a.oculta.includes(p)} onChange={(e) => pon({ oculta: e.target.checked ? a.oculta.filter((x) => x !== p) : [...a.oculta, p] })}>{PARTES[p] ?? p}</Interruptor>)}</div></fieldset>
    <details><summary className="min-h-11 cursor-pointer py-2 font-semibold">Festividades</summary><ul className="divide-y divide-line">{d.fiestas.map((f) => {
      const x = a.fiestas[f.clave] ?? f.fabrica, dias = f.movil && !x.desde ? f.esteAnio : x.desde && x.hasta ? [x.desde, x.hasta] : null;
      return <Renglon key={f.clave} titulo={f.nombre} nota={`${dias ? `${diaMes(dias[0])} al ${diaMes(dias[1])}` : ""}${f.movil && !x.desde ? " este año" : ""}`} activo={x.activa} abrir={() => setFiesta(f)} />;
    })}</ul></details>
    <section><div className="flex flex-wrap items-center justify-between gap-2"><h3>Eventos de la oficina</h3><Boton disabled={a.eventos.length >= 60} onClick={() => { setPara(""); setEvento(-1); }}><Icono n="plus" t={16} />Agregar evento</Boton></div>
      {!a.eventos.length ? <Vacio>Aquí van aniversarios, cumpleaños, reconocimientos o metas. Ninguno viene capturado.</Vacio> : <ul className="divide-y divide-line">{a.eventos.map((e, i) => <Renglon key={i} titulo={e.nombre} nota={`${nombre(e.tema)} · ${diaMes(e.desde)}${e.hasta === e.desde ? "" : ` al ${diaMes(e.hasta)}`} de ${e.hasta.slice(0, 4)}`} activo={e.activo} abrir={() => setEvento(i)} />)}</ul>}</section>
    <CalendarioTv a={a} nombre={nombre} hoy={d.dia} alProgramar={(x) => { setPara(x); setEvento(-1); }} />
    {mio && <p className="nota aviso" role="status">Hay cambios sin guardar: las pantallas siguen como estaban.</p>}{error && <Aviso>{error}</Aviso>}
    <div className="flex flex-wrap gap-2">
      <Boton tono="principal" disabled={!mio || ocupado} onClick={() => void hacer(() => manda(a, mio!.version))}><Icono n="check" t={16} />{ocupado ? "Un momento…" : "Guardar ambiente"}</Boton>
      <Muestra a={a} x={muestra}>Vista previa</Muestra>
      {mio ? <Boton onClick={() => setMio(null)}>Descartar cambios</Boton> : d.ajustes.modo !== "NORMAL" && <Orden icono="rotate-ccw" hace={() => manda({ ...d.ajustes, modo: "NORMAL" }, d.version)}>Volver a la pantalla normal</Orden>}</div>
    {fiesta && <DeFiesta f={fiesta} x={a.fiestas[fiesta.clave] ?? fiesta.fabrica} a={a} alCerrar={() => setFiesta(null)} alPoner={(x) => { const { [fiesta.clave]: _, ...otras } = a.fiestas; pon({ fiestas: x ? { ...otras, [fiesta.clave]: x } : otras }); setFiesta(null); }} />}
    {evento !== null && <DeEvento e={a.eventos[evento]} para={para} temas={temas} alCerrar={() => setEvento(null)} alPoner={(x) => { const xs = a.eventos.filter((_, i) => i !== evento); pon({ eventos: x ? (evento < 0 ? [...xs, x] : a.eventos.map((y, i) => (i === evento ? x : y))) : xs }); setEvento(null); }} />}
  </div>;
}

const Renglon = ({ titulo, nota, activo, abrir }: { titulo: string; nota: string; activo: boolean; abrir: () => void }) => <li><button type="button" aria-haspopup="dialog" onClick={abrir} className="flex min-h-14 w-full flex-wrap items-center gap-3 py-2 text-left">
  <span className="min-w-0 flex-1 basis-40"><b className="block break-words">{titulo}</b><span className="block text-sm text-muted">{nota}</span></span><Etiqueta tono={activo ? "bien" : "normal"}>{activo ? "Activa" : "Apagada"}</Etiqueta><Icono n="chevron-right" t={16} /></button></li>;
const Prioridad = ({ de }: { de: number }) => <Campo etiqueta="Prioridad (0 a 100)" ayuda="Si coinciden varias, se ve la más alta. En empate, primero los eventos de la oficina y luego lo que dura menos."><Entrada name="prioridad" type="number" min={0} max={100} required defaultValue={de} /></Campo>;

function DeFiesta({ f, x, a, alPoner, alCerrar }: { f: Fiesta; x: Ajuste; a: Ajustes; alPoner: (x: Ajuste | null) => void; alCerrar: () => void }) {
  const anio = new Date().getFullYear(), fecha = (t: string | null) => (t ? `${anio}-${t}` : "");
  return <Dialogo titulo={f.nombre} alCerrar={alCerrar}><Formulario boton="Listo" alEnviar={async (v) => {
    const desde = valor(v, "desde").slice(5) || null, hasta = valor(v, "hasta").slice(5) || null; if (!desde !== !hasta) throw new Error("Falta la fecha de inicio o la de fin.");
    alPoner({ activa: v.has("activa"), desde, hasta, prioridad: Number(valor(v, "prioridad")), titulo: valor(v, "titulo") === f.fabrica.titulo ? null : valor(v, "titulo") || null, mensaje: valor(v, "mensaje") === f.fabrica.mensaje ? null : valor(v, "mensaje") || null }); }}>
    <Interruptor name="activa" defaultChecked={x.activa}>Mostrarla en las pantallas</Interruptor>
    <div className="grid grid-cols-2 gap-3"><Campo etiqueta="Empieza"><Entrada name="desde" type="date" required={!f.movil} defaultValue={fecha(x.desde)} /></Campo><Campo etiqueta="Termina"><Entrada name="hasta" type="date" required={!f.movil} defaultValue={fecha(x.hasta)} /></Campo></div>
    <p className="muted text-sm">{f.movil ? "Con las fechas vacías se calcula sola cada año." : "Se repite cada año; solo cuentan el día y el mes."}</p>
    <Campo etiqueta="Título"><Entrada name="titulo" maxLength={60} defaultValue={x.titulo ?? f.fabrica.titulo ?? ""} /></Campo><Campo etiqueta="Mensaje"><Entrada name="mensaje" maxLength={140} defaultValue={x.mensaje ?? f.fabrica.mensaje ?? ""} /></Campo><Prioridad de={x.prioridad} />
  </Formulario><div className="mt-3 flex flex-wrap gap-2"><Muestra a={a} x={{ tema: f.clave, titulo: x.titulo ?? f.fabrica.titulo, mensaje: x.mensaje ?? f.fabrica.mensaje }}>Ver este tema</Muestra><Boton onClick={() => alPoner(null)}>Dejarla como venía</Boton></div></Dialogo>;
}

function DeEvento({ e, para, temas, alPoner, alCerrar }: { e?: Evento; para: string; temas: string[][]; alPoner: (x: Evento | null) => void; alCerrar: () => void }) {
  return <Dialogo titulo={e ? "Evento" : "Agregar evento"} alCerrar={alCerrar}><Formulario boton="Listo" alEnviar={async (v) => {
    const desde = valor(v, "desde"), hasta = valor(v, "hasta") || desde; if (hasta < desde) throw new Error("El evento termina antes de empezar.");
    alPoner({ nombre: valor(v, "nombre"), tema: valor(v, "tema"), mensaje: valor(v, "mensaje") || null, desde, hasta, prioridad: Number(valor(v, "prioridad")), activo: v.has("activo") }); }}>
    <Campo etiqueta="Nombre" ayuda="Es el título que se ve en la pantalla."><Entrada name="nombre" required maxLength={60} defaultValue={e?.nombre} /></Campo><Campo etiqueta="Tema"><Lista name="tema" required opciones={temas} defaultValue={e?.tema ?? "evento"} /></Campo>
    <Campo etiqueta="Mensaje (opcional)"><Entrada name="mensaje" maxLength={140} defaultValue={e?.mensaje ?? ""} /></Campo>
    <div className="grid grid-cols-2 gap-3"><Campo etiqueta="Empieza"><Entrada name="desde" type="date" required defaultValue={e?.desde ?? para} /></Campo><Campo etiqueta="Termina"><Entrada name="hasta" type="date" defaultValue={e?.hasta ?? para} /></Campo></div>
    <Prioridad de={e?.prioridad ?? 80} /><Interruptor name="activo" defaultChecked={e?.activo ?? true}>Mostrarlo en las pantallas</Interruptor></Formulario>{e && <div className="mt-3"><Boton tono="peligro" onClick={() => alPoner(null)}><Icono n="x" t={16} />Quitar evento</Boton></div>}</Dialogo>;
}
