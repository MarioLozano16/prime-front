"use client";
import Link from "next/link";
import { useState } from "react";
import { Cifra } from "@/componentes/interno/Resumen";
import { Boton, Campo, Datos, Dialogo, Entrada, Etiqueta, Lista, Pagina, Pestanas, Tarjeta, Vacio } from "@/componentes/ui";
import { descargar, escribirCsv } from "@/lib/csv";
import { type Asunto, atrasada, contra, type Direccion as D, type Grupo, NIVELES, type Pendiente, PERIODOS, type Por, type Que, type Registro, resumen, TIPOS_21, TRAMOS, type Va, VA } from "@/lib/direccion";
import type { Resumen as Calidad } from "@/lib/calidad";
import { cuando, dia, diaCorto, hoy, hace, mes } from "@/lib/formato";
import type { Cobertura } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";

const n = (x: number) => x.toLocaleString("es-MX");
type Abre = (que: Que, titulo: string) => void;
export default function Direccion() {
  const [por, setPor] = useState<Por>("semana"), [f, setF] = useState({ desde: hoy().slice(0, 8) + "01", hasta: hoy(), canal: "", asesora: "", operacion: "" }), [abre, setAbre] = useState<{ que: Que; titulo: string } | null>(null);
  const pon = (k: string) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }), mal = por === "rango" && (!f.desde || !f.hasta || f.desde > f.hasta);
  const q = new URLSearchParams({ por, ...(por === "rango" && { desde: f.desde, hasta: f.hasta }), ...(f.canal && { canal: f.canal }), ...(f.asesora && { asesora: f.asesora }), ...(f.operacion && { operacion: f.operacion }) }).toString();
  const de = useDatos<D>(mal ? null : `/direccion?${q}`), d = de.datos;
  return (
    <Pagina sobre="Dirección" titulo="Lo que pasa en 21Online" nota="Sale de lo que 21Online tiene registrado. No dice si a alguien ya lo atendieron: eso solo se ve en su Bandeja." accion={d && !mal && <><Boton className="small" onClick={() => descargar(`tablero-${d.desde}.csv`, escribirCsv(resumen(d, [f.canal, f.asesora === "ninguna" ? "Sin responsable" : d.equipo.find((p) => p.llave === f.asesora)?.nombre, f.operacion && (f.operacion === "RENTA" ? "Renta" : "Venta")].filter(Boolean).join(", "))))}>Descargar para Excel</Boton><Boton className="small" onClick={() => print()}>Imprimir o PDF</Boton></>}>
      <Pestanas etiqueta="Periodo" activa={por} alElegir={(x) => setPor(x as Por)} opciones={Object.entries(PERIODOS).map(([id, p]) => ({ id, texto: p.nombre }))} />
      <div className="my-4 grid grid-cols-2 items-end gap-3 sm:flex sm:flex-wrap">
        {por === "rango" && <><Campo etiqueta="Desde"><Entrada type="date" max={hoy()} value={f.desde} onChange={pon("desde")} /></Campo><Campo etiqueta="Hasta"><Entrada type="date" max={hoy()} value={f.hasta} onChange={pon("hasta")} /></Campo></>}
        <Campo etiqueta="Por dónde llegó"><Lista vacia="Todos" value={f.canal} onChange={pon("canal")} opciones={(d?.medios ?? []).map((x) => [x, x])} /></Campo>
        <Campo etiqueta="Asesora"><Lista vacia="Todas" value={f.asesora} onChange={pon("asesora")} opciones={[["ninguna", "Sin responsable"], ...(d?.equipo ?? []).map((p): [string, string] => [p.llave, p.nombre])]} /></Campo>
        <Campo etiqueta="Operación"><Lista vacia="Todas" value={f.operacion} onChange={pon("operacion")} opciones={{ VENTA: "Venta", RENTA: "Renta" }} /></Campo>
      </div>
      <Prioridades />
      <Operacion />
      <Pendientes />
      {mal ? <Vacio>La primera fecha debe ir antes que la segunda.</Vacio> : <Datos de={de}>{(x) => <Tablero d={x} abre={(que, titulo) => setAbre({ que, titulo })} />}</Datos>}
      {abre && <Registros q={q} {...abre} alCerrar={() => setAbre(null)} />}
    </Pagina>
  );
}

/** Lo que no puede esperar, en orden. Es lo mismo que contesta Centurionsito a «¿qué necesita mi atención hoy?». */
function Prioridades() {
  const de = useDatos<Pendiente[]>("/direccion/prioridades"), [tope, setTope] = useState(8);
  return <section aria-label="Lo que necesita su atención" className="mb-4"><Tarjeta titulo="Lo que necesita su atención"><Datos de={de}>{(xs) => !xs.length ? <Vacio>No hay nada urgente por ahora.</Vacio> : <>
    <ul className="divide-y divide-line">{xs.slice(0, tope).map((x, i) => <li key={`${x.sobre}${x.quien}${x.desde}${i}`} className="py-3">
      <span className="flex flex-wrap items-center gap-2"><Etiqueta tono={NIVELES[x.nivel][1]}>{NIVELES[x.nivel][0]}</Etiqueta>{x.ruta ? <Link className="enlace min-w-0 break-words font-bold" href={x.ruta}>{x.que}</Link> : <b className="min-w-0 break-words">{x.que}</b>}</span>
      <span className="mt-1 block break-words text-sm">{[x.quien, x.asesor && `Lo atiende ${x.asesor}`, x.desde && hace(x.desde), x.cierra && `Se le puede escribir hasta ${cuando(x.cierra)}`].filter(Boolean).join(" · ")}</span>
      {x.dice && <span className="block break-words text-sm text-muted">«{x.dice}»</span>}<span className="block break-words text-sm text-muted">{x.hacer}</span></li>)}</ul>
    {xs.length > tope && <Boton className="mt-3" onClick={() => setTope(xs.length)}>Ver los {n(xs.length)}</Boton>}
  </>}</Datos></Tarjeta></section>;
}
/** Cómo va cada cosa en este momento. Lo que no consta se dice «No se sabe». */
function Operacion() {
  const de = useDatos<Asunto[]>("/direccion/operacion");
  return <section aria-label="Cómo va la operación" className="mb-4"><Tarjeta titulo="Cómo va la operación"><Datos de={de}>{(xs) => <ul className="divide-y divide-line">{xs.map((x) => { const hay = (Object.keys(VA) as Va[]).filter((k) => x.cuantos[k]); return <li key={x.nombre} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
    <span className="min-w-0 flex-1 basis-60"><Link className="enlace font-bold" href={x.ruta}>{x.nombre}</Link><span className="block break-words text-sm text-muted">{x.nota}</span></span>
    <span className="flex flex-wrap gap-2">{hay.length ? hay.map((k) => <Etiqueta key={k} tono={VA[k][1]}>{VA[k][0]}: {n(x.cuantos[k]!)}</Etiqueta>) : <span className="text-sm text-muted">Nada por ahora</span>}</span></li>; })}</ul>}</Datos></Tarjeta></section>;
}
/** Lo que alguien tiene que resolver, sin importar el periodo. Si una parte no responde, las demás se ven. */
function Pendientes() {
  const c = useDatos<Calidad>("/calidad/resumen"), g = useDatos<Cobertura>(`/guardias/cobertura?desde=${hoy()}&hasta=${hoy()}`), k = useDatos<{ clientes: number }>("/coincidencias/pendientes"), mes = g.datos?.proximos.find((p) => p.dias === 30), faltan = mes ? mes.incompletos + mes.vacios : 0;
  const xs: [string, string, string, string][] = [
    ["Datos por revisar", c.datos ? (c.datos.revision ? n(c.datos.alta + c.datos.media + c.datos.baja) : "Sin revisar") : c.error ? "No se pudo leer" : "…", c.datos?.revision ? `${n(c.datos.alta)} de prioridad alta` : "", "/calidad"],
    ["Días sin guardia completa", mes ? n(faltan) : g.error ? "No se pudo leer" : "…", mes ? `En los próximos 30 días, de ${n(mes.abiertos)} abiertos` : "", "/asesores?ver=guardias"],
    ["Clientes con propiedades por ofrecer", k.datos ? n(k.datos.clientes) : k.error ? "No se pudo leer" : "…", k.datos ? "Coincidencias sin revisar" : "", "/clientes"],
  ];
  return <ul aria-label="Lo que hay que resolver" className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">{xs.map(([t, x, nota, ruta]) => <li key={ruta}><Link href={ruta} className="flex h-full flex-col rounded-[10px] *:w-full *:flex-1 hover:ring-1 hover:ring-acento"><Cifra t={t} n={x} nota={nota || undefined} /></Link></li>)}</ul>;
}

/** Quiénes forman una cifra. Se puede bajar para trabajarla en Excel. */
function Registros({ q, que, titulo, alCerrar }: { q: string; que: Que; titulo: string; alCerrar: () => void }) {
  const de = useDatos<Registro[]>(`/direccion/registros?${q}&que=${que}`, false), [tope, setTope] = useState(50);
  return <Dialogo titulo={titulo} alCerrar={alCerrar}><Datos de={de}>{(xs) => !xs.length ? <Vacio>No hay registros.</Vacio> : <>
    <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><span className="text-sm text-muted">{xs.length === 1000 ? "Los 1,000 más recientes" : `${n(xs.length)} ${xs.length === 1 ? "registro" : "registros"}`}</span>
      <Boton className="small" onClick={() => descargar(`prospectos-${hoy()}.csv`, escribirCsv([["Nombre", "Llegó", "Por dónde", "Asesora", "Propiedad", "Etapa en 21Online"], ...xs.map((x) => [x.nombre, x.entro && dia(x.entro), x.medio, x.asesora, x.propiedad, x.etapa])]))}>Descargar para Excel</Boton></div>
    <ul className="divide-y divide-line">{xs.slice(0, tope).map((x, i) => <li key={i} className="py-2.5 text-sm">{x.id ? <Link className="enlace" href={`/clientes/${x.id}`}>{x.nombre}</Link> : <b>{x.nombre}</b>}<span className="block text-muted">{[x.entro && cuando(x.entro), x.medio ?? "Sin medio", x.asesora ?? "Sin responsable", x.propiedad ? `Propiedad ${x.propiedad}` : "Sin propiedad", x.etapa].filter(Boolean).join(" · ")}</span></li>)}</ul>
    {xs.length > tope && <Boton className="mt-3" onClick={() => setTope(tope + 100)}>Mostrar más</Boton>}
  </>}</Datos></Dialogo>;
}
function Tablero({ d, abre }: { d: D; abre: Abre }) {
  const Toca = ({ t, n: x, nota, que }: { t: string; n: React.ReactNode; nota?: string; que: Que }) => <button type="button" className="flex min-w-0 flex-col rounded-[10px] text-left hover:ring-1 hover:ring-acento *:w-full *:flex-1" aria-haspopup="dialog" onClick={() => abre(que, t)}><Cifra t={t} n={x} nota={nota} /></button>;
  const a = d.asignaciones, i = d.inventario, comprobadas = a.correctas + a.incorrectas;
  if (!d.registrosDesde) return <Vacio>Todavía no se ha leído a los prospectos de 21Online.</Vacio>;
  return <div className="flex flex-col gap-4">
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {Toca({ t: "Prospectos recibidos", n: n(d.prospectos.total), nota: contra(d.prospectos, d.por), que: "recibidos" })}
      {Toca({ t: "Ya tenían registro", n: n(d.yaTenianRegistro), nota: "Su teléfono ya estaba en 21Online", que: "recurrentes" })}
      {Toca({ t: "Prospectos abiertos", n: n(d.abiertos), nota: "De cualquier fecha", que: "abiertos" })}
      {Toca({ t: "Abiertos sin responsable", n: n(d.sinResponsable), nota: "Hay que darles asesora en 21Online", que: "sinResponsable" })}
      <Cifra t="Propiedades disponibles" n={n(i.disponibles)} nota={`${n(i.venta)} en venta, ${n(i.renta)} en renta`} />
      <Cifra t="Propiedades nuevas y retiradas" n={`${n(i.nuevas)} y ${n(i.retiradas)}`} nota="En el periodo" />
      <Cifra t="Clientes nuevos" n={n(d.clientesNuevos.total)} nota={`${contra(d.clientesNuevos, d.por)}. En total, ${n(d.clientes)}${d.filtrado ? ". Sin filtrar" : ""}`} />
      {a.encendida || a.evaluadas ? Toca({ t: "Asignaciones que no coinciden", n: n(a.incorrectas), nota: `De ${n(comprobadas)} comprobadas`, que: "incorrectas" }) : <Cifra t="Asignaciones que no coinciden" n="Sin medir" nota="La comparación está apagada" />}
    </div>
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <Tarjeta titulo={TRAMOS[d.tramo]}><Barras filas={d.serie.map((s) => ({ id: s.desde, texto: d.tramo === "MONTHS" ? mes(s.desde) : diaCorto(s.desde), n: s.prospectos, nota: s.enCurso ? "va en curso" : undefined }))} /><p className="mt-3 text-sm text-muted">Prospectos recibidos. Hay registros desde el {diaCorto(d.registrosDesde)} de {d.registrosDesde.slice(0, 4)}.</p></Tarjeta>
      <Tarjeta titulo="Por dónde llegaron">{d.canales.length ? <Barras filas={d.canales.map((c) => ({ id: c.canal, texto: c.canal, n: c.total, nota: c.anterior === null ? undefined : `antes ${n(c.anterior)}` }))} /> : <Vacio>Nadie ha llegado en este periodo.</Vacio>}</Tarjeta>
    </div>
    <Tarjeta titulo="Reparto entre el equipo">{!d.equipo.length ? <Vacio>Todavía no se ha leído al equipo de 21Online.</Vacio> : <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Reparto entre el equipo"><table className="w-full text-left text-sm"><thead><tr>{["Persona", "Recibidos", "Abiertos", "Captó"].map((t, k) => <th key={t} className={`py-2 pr-3 ${k ? "text-right" : ""}`}>{t}</th>)}</tr></thead>
      <tbody>{d.equipo.map((p) => <tr key={p.llave} className="border-t border-line"><td className="py-2 pr-3">{p.nombre}{!p.activa && <> <Etiqueta tono="aviso">Ya no está activa</Etiqueta></>}</td>{[p.recibidos, p.abiertos, p.propiedades].map((x, k) => <td key={k} className="py-2 pr-3 text-right tabular-nums">{n(x)}</td>)}</tr>)}</tbody></table></div>}
      <p className="mt-3 text-sm text-muted">Recibidos en el periodo; abiertos y propiedades disponibles que captó, al día de hoy.</p></Tarjeta>
    <div className="grid items-start gap-4 lg:grid-cols-3">
      {([["Zonas más pedidas", d.zonas], ["Precio de lo que piden", d.presupuestos], ["Compra o renta", d.operaciones]] as [string, Grupo[]][]).map(([t, xs]) => <Tarjeta key={t} titulo={t}>{xs.length ? <Lineas filas={xs.map((x) => [x.nombre, n(x.total)])} /> : <Vacio>Ningún prospecto del periodo trae propiedad ligada.</Vacio>}</Tarjeta>)}
    </div>
    <p className="-mt-2 text-sm text-muted">Zona, precio y operación salen de la propiedad por la que preguntaron, no de lo que dijeron.</p>
    <div className="grid items-start gap-4 lg:grid-cols-3">
      <Tarjeta titulo="Propiedades con más prospectos">{d.interes.length ? <Lineas filas={d.interes.map((x) => [x.titulo ? `${x.titulo} · ${x.clave}` : `${x.clave} (no está en el inventario)`, n(x.prospectos)])} /> : <Vacio>Ningún prospecto del periodo trae propiedad ligada.</Vacio>}</Tarjeta>
      <Tarjeta titulo="Información que falta"><ul className="divide-y divide-line">{([["Prospectos sin propiedad ligada", d.sinPropiedad, "sinPropiedad"], ["Prospectos sin teléfono", d.sinTelefono, "sinTelefono"], ["Prospectos sin medio de contacto", d.sinMedio, "sinMedio"]] as [string, number, Que][]).map(([t, x, que]) => <li key={que}><button type="button" className="flex min-h-10 w-full justify-between gap-3 py-2 text-left text-sm hover:text-acento" aria-haspopup="dialog" onClick={() => abre(que, t)}><span>{t}</span><b className="tabular-nums">{n(x)}</b></button></li>)}</ul><Lineas filas={[["Propiedades sin captadora en el equipo", n(i.sin_captadora)], ["Propiedades sin foto", n(i.sin_foto)], ["Propiedades sin descripción", n(i.sin_descripcion)]]} /><p className="mt-3 text-sm text-muted">Una consulta general no pide propiedad: no traerla no siempre es un error.</p></Tarjeta>
      <Tarjeta titulo="Asignaciones" accion={<Link className="enlace text-sm" href="/asignaciones">Ver casos</Link>}>{!a.encendida && !a.evaluadas ? <Vacio>La comparación está apagada: se enciende en Control de asignaciones.</Vacio> : <Lineas filas={[["Evaluadas", n(a.evaluadas)], ["Correctas", n(a.correctas)], ["No coinciden", n(a.incorrectas)], ["De esas, por la configuración de 21Online", n(a.por_configuracion)], ["No se pudo comprobar", n(a.sin_determinar)]]} />}</Tarjeta>
    </div>
    <Tarjeta titulo="Lectura de 21Online">{!d.sincronizacion.length ? <Vacio>21Online no está conectado.</Vacio> : <ul className="divide-y divide-line">{d.sincronizacion.map((s) => <li key={s.tipo} className="flex flex-wrap items-center justify-between gap-2 py-2"><span>{TIPOS_21[s.tipo] ?? s.tipo}<span className="block text-sm text-muted">{n(s.total)}{s.leido && ` · lectura completa: ${cuando(s.leido)}`}{s.falla && ` · ${s.falla}`}</span></span><Etiqueta tono={s.falla ? "alerta" : atrasada(s.leido, new Date(d.ahora).getTime()) ? "aviso" : "bien"}>{s.falla ? "Con falla" : !s.leido ? "Sin leer" : atrasada(s.leido, new Date(d.ahora).getTime()) ? "Atrasado" : "Al día"}</Etiqueta></li>)}</ul>}
      <p className="mt-3 text-sm text-muted">Este mes van {n(d.consultasMes)} consultas de {n(d.consultasTope)}.</p></Tarjeta>
  </div>;
}

function Barras({ filas }: { filas: { id: string; texto: string; n: number; nota?: string }[] }) {
  const tope = Math.max(1, ...filas.map((f) => f.n));
  return <ul>{filas.map((f) => <li key={f.id} className="grid min-h-9 grid-cols-[minmax(0,130px)_minmax(0,1fr)_auto] items-center gap-3 text-sm">
    <span className="break-words">{f.texto}</span><span aria-hidden="true">{f.n > 0 && <i className="block h-1.5 rounded-full bg-acento" style={{ width: `${Math.max(3, (f.n / tope) * 100)}%` }} />}</span><span className="text-right tabular-nums">{f.nota && <span className="mr-2 text-[13px] text-muted">{f.nota}</span>}<b>{n(f.n)}</b></span></li>)}</ul>;
}
const Lineas = ({ filas }: { filas: [string, string][] }) => <ul className="divide-y divide-line">{filas.map(([t, v]) => <li key={t} className="flex justify-between gap-3 py-2 text-sm"><span className="min-w-0 break-words">{t}</span><b className="tabular-nums">{v}</b></li>)}</ul>;
