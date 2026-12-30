"use client";
import Link from "next/link";
import { useState } from "react";
import { Cifra } from "@/componentes/interno/Resumen";
import { Icono } from "@/componentes/Icono";
import { useYo } from "@/componentes/Sesion";
import { Area, Aviso, Boton, Campo, claseBoton, Datos, Dialogo, Entrada, Etiqueta, Formulario, Pestanas, Tarjeta, Vacio, valor } from "@/componentes/ui";
import { api } from "@/lib/api";
import type { Panorama } from "@/lib/asignaciones";
import { cuando, diaLargo, dia, hace, hora } from "@/lib/formato";
import { configura } from "@/lib/permisos";
import { avance, CATEGORIAS, categoria, conclusiones, CORTES, csv, deCuantos, DIFERENCIAS, enCsv, INDICADORES, type Informe, MOTIVOS, OPCIONES, REVISIONES, type Supervision as Datos14 } from "@/lib/supervision";
import { useDatos } from "@/lib/usar";
import { Uno } from "./Casos";

const fecha = (t: string) => `${diaLargo(dia(t))}, ${hora(t)}`, num = (n: number) => n.toLocaleString("es-MX");
function bajar(nombre: string, texto: string) { const u = URL.createObjectURL(new Blob([texto], { type: "text/csv;charset=utf-8" })), a = document.createElement("a"); a.href = u; a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); }
const Tabla = ({ de, cabeza, filas }: { de: string; cabeza: string[]; filas: (string | number)[][] }) => <div className="overflow-x-auto" role="region" aria-label={de} tabIndex={0}><table className="w-full text-sm"><thead><tr>{cabeza.map((c, i) => <th key={c} scope="col" className={`py-2 pr-3 font-semibold ${i ? "text-right" : "text-left"}`}>{c}</th>)}</tr></thead>
  <tbody>{filas.map((f) => <tr key={String(f[0])} className="border-t border-line">{f.map((x, i) => <td key={i} className={`py-2 pr-3 ${i ? "text-right tabular-nums" : ""}`}>{x}</td>)}</tr>)}</tbody></table></div>;
const Lineas = ({ xs }: { xs: [string, number][] }) => <ul className="divide-y divide-line">{xs.map(([t, n]) => <li key={t} className="flex justify-between gap-3 py-2"><span className="min-w-0">{t}</span><b className="tabular-nums">{n}</b></li>)}</ul>;

const VISTAS = [["resumen", "Cómo va"], ["casos", "Casos"], ["analisis", "Por canal y asesora"], ["informes", "Informes"]];
export function Supervision() {
  const de = useDatos<Datos14>("/asignaciones/supervision"), [vista, setVista] = useState("resumen");
  return <Datos de={de}>{(d) => !d.campana ? <Empezar d={d} /> : <div className="flex flex-col gap-4">
    <Pestanas etiqueta="Partes de la supervisión" activa={vista} alElegir={setVista} opciones={VISTAS.map(([id, texto]) => ({ id, texto }))} />
    {vista === "resumen" ? <><Estado d={d} /><Reporte i={d.informe!} /><Diferencias d={d} /></> : vista === "casos" ? <Lista desde={d.campana.inicio} hasta={d.campana.fin} /> : vista === "analisis" ? <Analisis d={d} /> : <Informes d={d} />}
  </div>}</Datos>;
}
function Empezar({ d }: { d: Datos14 }) {
  const yo = useYo();
  return <div className="flex flex-col gap-4"><Tarjeta titulo="Supervisión de reparto · 14 días"><p className="mb-4">Durante 14 días Salvia compara cada prospecto nuevo con a quién le tocaba y guarda el resultado. Solo observa: no cambia nada en 21Online ni escribe a nadie.</p>
    {configura(yo) ? <Formulario boton="Empezar los 14 días" listo="Empezó la supervisión" alEnviar={(f) => api("/asignaciones/supervision/iniciar", "POST", { configuradaEn: new Date(valor(f, "en")).toISOString(), configuracion: valor(f, "configuracion") })}>
      <Campo etiqueta="Cuándo se cambió el reparto en 21Online"><Entrada name="en" type="datetime-local" required /></Campo><Campo etiqueta="Cómo quedó configurado"><Area name="configuracion" required maxLength={600} /></Campo></Formulario> : <Vacio>Dirección todavía no la empieza.</Vacio>}</Tarjeta><Diferencias d={d} /></div>;
}
function Estado({ d }: { d: Datos14 }) {
  const c = d.campana!, a = avance(c), activa = c.estado === "ACTIVA", i = d.informe!;
  const datos: [string, React.ReactNode][] = [["Empezó", fecha(c.inicio)], ["Termina", fecha(c.fin)], ["Última lectura de 21Online", d.leido ? hace(d.leido) : "Sin dato"], ["Último prospecto", d.ultimo ? cuando(d.ultimo) : "Todavía ninguno"], ["Lectura de 21Online", d.lectura ? "Funcionando" : "Atrasada"], ["Horas con datos", `${i.cobertura} %`], ["Modo", d.ejecucion ? "El robot también corrige: ver «Robot»" : "Observación: solo mira y anota"], ["Lecturas de 21Online este mes", `${num(d.consumo.mes)} de ${num(d.consumo.presupuesto)}; a este paso, ${num(d.consumo.proyeccion)}`]];
  return <Tarjeta titulo="Supervisión de reparto · 14 días"><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><Etiqueta tono={activa ? "bien" : "normal"}>{activa ? "En curso" : "Terminada"}</Etiqueta><b>{activa ? `Día ${a.van + 1} de 14 · ${a.faltan === 1 ? "falta 1 día" : `faltan ${a.faltan} días`}` : "Se completaron los 14 días"}</b></div>
    <progress className="h-2.5 w-full accent-green" max={100} value={a.por} aria-label="Avance de los 14 días">{a.por} %</progress><p className="muted mb-3 text-sm">{a.por} % del periodo</p>
    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm">{datos.map(([k, v]) => <div key={k} className="contents"><dt className="text-muted">{k}</dt><dd className="break-words">{v}</dd></div>)}</dl>
    {!d.lectura && activa && <Aviso>21Online no se ha leído en los últimos 45 minutos. Ese rato se anota como tiempo sin datos.</Aviso>}
    {!!d.huecos?.length && <details className="mt-3 text-sm"><summary className="cursor-pointer py-2">Ratos sin datos ({d.huecos.length})</summary><ul>{d.huecos.map((h) => <li key={h.desde}>{cuando(h.desde)} a {h.hasta ? cuando(h.hasta) : "ahora"}: {h.motivo}</li>)}</ul></details>}
    <details className="mt-1 text-sm"><summary className="cursor-pointer py-2">Configuración que se evalúa</summary><p>{c.configuracion}</p><p className="muted">Vigente desde el {fecha(c.configurada_en)}. Reglas, versión {c.version}.</p></details>
    <Link href="/ajustes?ver=integraciones" className={`${claseBoton()} mt-3`}>Ver integraciones</Link></Tarjeta>;
}
/** El mismo formato para lo que va y para los informes guardados. */
function Reporte({ i }: { i: Informe }) {
  const r = i.resumen, cifras: [string, number, string?][] = [["Prospectos nuevos", r.total, r.manuales ? `Aparte, ${r.manuales} dados de alta a mano` : undefined], ["Evaluados", r.evaluados], ["Correctos comprobados", r.correctas], ["Incorrectos comprobados", r.incorrectas], ["Posibles errores", r.posibles, "Falta evidencia"], ["Pendientes", r.pendientes, "Acaban de llegar"], ["Sin determinar", r.no_determinados, "No son error de nadie"], ["Sin asesora", r.sin_responsable], ["Con propiedad", r.con_propiedad], ["Sin propiedad", r.total - r.con_propiedad], ["A la captadora", r.captadora], ["A la guardia", r.guardia], ["Conservaron asesora", r.conservados], ["Posibles duplicados", r.duplicados], ["Con falla de lectura", r.sincronizacion], ["Automatizables", r.automatizables], ["Prevenibles desde Marketing", r.prevenibles]];
  return <><Tarjeta titulo="En pocas palabras"><ul className="flex list-disc flex-col gap-1.5 pl-5">{conclusiones(i).map((t) => <li key={t}>{t}</li>)}</ul></Tarjeta>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{cifras.map(([t, n, nota]) => <Cifra key={t} t={t} n={n} nota={nota} />)}</div>
    <Tarjeta titulo="Indicadores"><dl className="divide-y divide-line">{i.indicadores.map((x) => <div key={x.clave} className="flex flex-wrap justify-between gap-x-4 py-2"><dt>{INDICADORES[x.clave]?.[0] ?? x.clave}<span className="block text-sm text-muted">{INDICADORES[x.clave]?.[1]}</span></dt><dd className="font-semibold tabular-nums">{deCuantos(x)}</dd></div>)}</dl></Tarjeta>
    {i.categorias.length > 0 && <Tarjeta titulo="En qué quedó cada uno"><Lineas xs={i.categorias.map((x) => [categoria(x.categoria)[0], x.total])} />{i.motivos.length > 0 && <><h3 className="mt-4">Además</h3><Lineas xs={i.motivos.map((x) => [MOTIVOS[x.motivo] ?? x.motivo, x.total])} /></>}</Tarjeta>}
    <Tarjeta titulo={i.recomendacion.definitiva ? "Recomendación" : "Recomendación preliminar"}><p><b>Opción {i.recomendacion.opcion}. {OPCIONES[i.recomendacion.opcion]}</b></p><p>{i.recomendacion.porque}</p><p className="muted mt-2 text-sm">Incorrectos comprobados: {i.recomendacion.incorrectasPorDia} al día, {i.recomendacion.incorrectasPorSemana} a la semana, {i.recomendacion.incorrectasPorMes} al mes si sigue igual. La decisión es de Dirección; nada se activa solo.</p></Tarjeta></>;
}
const Antes = ({ i }: { i: Informe }) => <Tarjeta titulo="Antes y después del cambio"><Tabla de="Antes y después" cabeza={["", "14 días antes", "Desde que empezó"]} filas={([["Prospectos", "total"], ["Con propiedad ligada", "con_propiedad"], ["Con captadora conocida", "con_captadora"], ["Hoy los tiene su captadora", "con_su_captadora"], ["Hoy sin asesora", "sin_asesora"]] as const).map(([t, k]) => [t, i.antes[k], i.despues[k]])} /><p className="muted mt-2 text-sm">Compara lo que 21Online muestra hoy. De los anteriores no se sabe quién fue la primera asesora: no miden si se repartieron bien.</p></Tarjeta>;
const Canales = ({ i }: { i: Informe }) => <Tarjeta titulo="Por canal">{i.canales.length ? <Tabla de="Por canal" cabeza={["Canal", "Total", "Con propiedad", "Sin propiedad", "Ya eran clientes", "Correctos", "Incorrectos", "Posibles", "Sin determinar", "Captadora", "Guardia", "Sin asesora", "Prevenibles"]} filas={i.canales.map((c) => [c.canal, c.total, c.con_propiedad, c.total - c.con_propiedad, c.conservados, c.correctas, c.incorrectas, c.posibles, c.no_determinados, c.captadora, c.guardia, c.sin_responsable, c.prevenibles])} /> : <Vacio>Todavía no hay prospectos.</Vacio>}<p className="muted mt-2 text-sm">Es el canal que registra 21Online. No dice de qué campaña viene, y un WhatsApp no se atribuye a Facebook sin prueba.</p></Tarjeta>;
function Analisis({ d }: { d: Datos14 }) {
  return <><Canales i={d.informe!} /><Tarjeta titulo="Por asesora">{d.asesoras?.length ? <Tabla de="Por asesora" cabeza={["Asesora", "Recibidos", "Por captación", "Por guardia", "Ya eran suyos", "Comprobados", "Incidencias", "Cambios", "Por revisar", "Propiedades"]} filas={d.asesoras.map((a) => [a.nombre, a.recibidos, a.captacion, a.guardia, a.conservados, a.verificados, a.incidencias, a.cambios, a.por_revisar, a.propiedades])} /> : <Vacio>Todavía no hay prospectos.</Vacio>}<p className="muted mt-2 text-sm">Sirve para mejorar el reparto, no para calificar a nadie: una incidencia casi siempre viene de la configuración o de un dato que falta.</p></Tarjeta>
    {!!d.precision?.revisados && <Tarjeta titulo="Cuánto acierta la supervisión"><Lineas xs={[["Casos revisados por una persona", d.precision.revisados], ["Incidencias confirmadas", d.precision.confirmadas], ["Falsos positivos", d.precision.falsos], ["Incidencias que no vio", d.precision.no_vistas], ["Excepciones comerciales", d.precision.excepciones]]} /></Tarjeta>}<Antes i={d.informe!} /></>;
}
function Diferencias({ d }: { d: Datos14 }) {
  if (!d.comparacion.length) return null;
  return <Tarjeta titulo="Diferencias por revisar"><p className="muted mb-2 text-sm">El calendario de guardias que reparte es el de 21Online y su API no lo entrega: aquí solo se ve el de Salvia.</p>{d.comparacion.map((x) => <details key={x.que} className="border-t border-line"><summary className="cursor-pointer py-2.5">{DIFERENCIAS[x.que]?.[0] ?? x.que}{x.que !== "SIN_EQUIPO" && ` (${x.total})`}</summary><p className="pb-3 text-sm">{DIFERENCIAS[x.que]?.[1]} {x.que !== "SIN_EQUIPO" && x.son.join(" · ")}{x.total > x.son.length && ` y ${x.total - x.son.length} más`}</p></details>)}</Tarjeta>;
}
function Lista({ desde, hasta }: { desde: string; hasta: string }) {
  const [dias] = useState(() => Math.min(90, Math.ceil((Date.now() - Date.parse(desde)) / 86_400_000) + 1)), de = useDatos<Panorama>(`/asignaciones?dias=${dias}`), [cual, setCual] = useState("atender"), [id, setId] = useState<number | null>(null);
  return <><Datos de={de}>{(p) => {
    const todos = p.casos.filter((c) => Date.parse(c.entro_en) >= Date.parse(desde) && Date.parse(c.entro_en) < Date.parse(hasta) && c.estado !== "CANCELADO"), bien = (k?: string | null) => categoria(k)[1] === "bien", falta = (c: (typeof todos)[number]) => ["alerta", "aviso"].includes(categoria(c.categoria)[1]) && !c.revision, ve = cual === "atender" ? todos.filter(falta) : cual === "todos" ? todos : todos.filter((c) => c.categoria === cual);
    const hay = Object.keys(CATEGORIAS).filter((k) => todos.some((c) => c.categoria === k));
    return <Tarjeta titulo="Casos"><div className="mb-3"><Pestanas etiqueta="Qué casos ver" activa={cual} alElegir={setCual} opciones={[{ id: "atender", texto: `Por atender (${todos.filter(falta).length})` }, { id: "todos", texto: `Todos (${todos.length})` }, ...hay.map((k) => ({ id: k, texto: `${categoria(k)[0]} (${todos.filter((c) => c.categoria === k).length})` }))]} /></div>
      {p.casos.length >= 500 && <Aviso>Se muestran los 500 más recientes; los informes sí cuentan a todos.</Aviso>}
      {!ve.length ? <Vacio>{todos.length ? "Ninguno por ahora." : "Todavía no llega ningún prospecto."}</Vacio> : <ul className="divide-y divide-line">{ve.map((c) => { const [t, tono] = categoria(c.categoria); return <li key={c.id}><button type="button" aria-haspopup="dialog" onClick={() => setId(c.id)} className="flex w-full flex-wrap items-start justify-between gap-x-4 gap-y-2 py-3 text-left">
        <span className="min-w-0 flex-1 basis-60"><b className="break-words">{c.cliente}</b><span className="block text-sm text-muted">{[c.canal, c.propiedad, cuando(c.entro_en)].filter(Boolean).join(" · ")}</span></span><span className="min-w-0 flex-1 basis-52 text-sm">Lo tiene <b>{c.actual ?? "nadie"}</b>{!bien(c.categoria) && c.toca && c.toca !== c.actual && <span className="block">Le tocaría a <b>{c.toca}</b></span>}{c.revision && <span className="block text-muted">{REVISIONES[c.revision]}</span>}</span><Etiqueta tono={tono}>{t}</Etiqueta></button></li>; })}</ul>}
      {todos.length > 0 && <Boton className="mt-3" onClick={() => bajar("supervision-casos.csv", csv([["Llegó", "Canal", "Propiedad", "Primera asesora vista", "Asesora actual", "Le tocaría a", "Resultado", "Motivos", "Certeza", "Revisión"], ...todos.map((c) => [c.entro_en, c.canal, c.propiedad, c.inicial, c.actual, c.toca, categoria(c.categoria)[0], (c.motivos ?? "").split(",").filter(Boolean).map((m) => MOTIVOS[m] ?? m).join("; "), c.certeza, c.revision && REVISIONES[c.revision]])]))}><Icono n="arrow-down-right" t={16} />Descargar CSV, sin nombres de clientes</Boton>}</Tarjeta>;
  }}</Datos>{id !== null && <Dialogo titulo="Detalle del caso" alCerrar={() => setId(null)}><Uno id={id} noAsigna={de.datos?.noAsigna ?? null} /></Dialogo>}</>;
}
function Informes({ d }: { d: Datos14 }) {
  const listos = (d.cortes ?? []).filter((c) => c.en), [cual, setCual] = useState(listos.at(-1)?.corte ?? null), de = useDatos<Informe>(cual ? `/asignaciones/supervision/informes/${cual}` : null, false);
  return <><Tarjeta titulo="Informes" className="print:hidden"><p className="muted mb-2 text-sm">Se hacen solos y se quedan guardados, aunque nadie tenga Salvia abierta. No se mandan a nadie.</p><ul className="divide-y divide-line">{(d.cortes ?? []).map((c) => <li key={c.corte} className="flex flex-wrap items-center justify-between gap-3 py-2.5"><span><b>{CORTES[c.corte]}</b><span className="block text-sm text-muted">{c.en ? `Listo desde el ${fecha(c.en)}` : `Sale el ${fecha(c.toca)}`}</span></span>{c.en ? <Boton aria-pressed={cual === c.corte} onClick={() => setCual(c.corte)}>Ver informe</Boton> : <Etiqueta>Programado</Etiqueta>}</li>)}</ul></Tarjeta>
    {cual && <Datos de={de}>{(i) => <><div className="flex flex-wrap gap-2 print:hidden"><Boton onClick={() => bajar(`supervision-${cual}.csv`, enCsv(i))}><Icono n="arrow-down-right" t={16} />Descargar CSV</Boton><Boton onClick={() => window.print()}><Icono n="file-text" t={16} />Imprimir o guardar en PDF</Boton></div><h2>Informe de {CORTES[cual]}</h2><p className="muted text-sm">Del {fecha(i.inicio)} al {fecha(i.hasta)}. Horas con datos: {i.cobertura} %. Lecturas de 21Online en el mes: {num(i.consumo.mes)} de {num(i.consumo.presupuesto)}.</p><Reporte i={i} /><Canales i={i} /><Antes i={i} /></>}</Datos>}</>;
}
