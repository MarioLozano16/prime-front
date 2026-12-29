"use client";
import Link from "next/link";
import { useState } from "react";
import { Cifra } from "@/componentes/interno/Resumen";
import { Datos, Etiqueta, Pagina, Pestanas, Tarjeta, Vacio } from "@/componentes/ui";
import { atrasada, contra, type Direccion as D, PERIODOS, type Por, TIPOS_21 } from "@/lib/direccion";
import { cuando, diaCorto, mes } from "@/lib/formato";
import { useDatos } from "@/lib/usar";

const n = (x: number) => x.toLocaleString("es-MX");
export default function Direccion() {
  const [por, setPor] = useState<Por>("semana"), de = useDatos<D>(`/direccion?por=${por}`);
  return (
    <Pagina sobre="Dirección" titulo="Lo que pasa en 21Online" nota="Sale de lo que 21Online tiene registrado. No dice si a alguien ya lo atendieron: eso solo se ve en su Bandeja.">
      <Pestanas etiqueta="Periodo" activa={por} alElegir={(x) => setPor(x as Por)} opciones={Object.entries(PERIODOS).map(([id, p]) => ({ id, texto: p.nombre }))} />
      <div className="mt-4"><Datos de={de}>{(d) => <Tablero d={d} />}</Datos></div>
    </Pagina>
  );
}

function Tablero({ d }: { d: D }) {
  const a = d.asignaciones, i = d.inventario, comprobadas = a.correctas + a.incorrectas;
  if (!d.registrosDesde) return <Vacio>Todavía no se ha leído a los prospectos de 21Online.</Vacio>;
  return <div className="flex flex-col gap-4">
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Cifra t="Prospectos recibidos" n={n(d.prospectos.total)} nota={contra(d.prospectos, d.por)} />
      <Cifra t="Ya tenían registro" n={n(d.yaTenianRegistro)} nota="Su teléfono ya estaba en 21Online" />
      <Cifra t="Clientes nuevos" n={n(d.clientesNuevos.total)} nota={contra(d.clientesNuevos, d.por)} />
      <Cifra t="Clientes en total" n={n(d.clientes)} />
      <Cifra t="Prospectos abiertos" n={n(d.abiertos)} nota="De cualquier fecha" />
      <Cifra t="Abiertos sin responsable" n={n(d.sinResponsable)} nota="Hay que darles asesora en 21Online" />
      <Cifra t="Propiedades disponibles" n={n(i.disponibles)} nota={`${n(i.venta)} en venta, ${n(i.renta)} en renta`} />
      <Cifra t="Asignaciones que no coinciden" n={a.encendida || a.evaluadas ? n(a.incorrectas) : "Sin medir"} nota={a.encendida || a.evaluadas ? `De ${n(comprobadas)} comprobadas` : "La comparación está apagada"} />
    </div>
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <Tarjeta titulo={PERIODOS[d.por].serie}><Barras filas={d.serie.map((s, k) => ({ id: s.desde, texto: d.por === "mes" ? mes(s.desde) : diaCorto(s.desde), n: s.prospectos, nota: k === d.serie.length - 1 ? "va en curso" : undefined }))} /><p className="mt-3 text-sm text-muted">Prospectos recibidos. Hay registros desde el {diaCorto(d.registrosDesde)} de {d.registrosDesde.slice(0, 4)}.</p></Tarjeta>
      <Tarjeta titulo="Por dónde llegaron">{d.canales.length ? <Barras filas={d.canales.map((c) => ({ id: c.canal, texto: c.canal, n: c.total, nota: c.anterior === null ? undefined : `antes ${n(c.anterior)}` }))} /> : <Vacio>Nadie ha llegado en este periodo.</Vacio>}</Tarjeta>
    </div>
    <Tarjeta titulo="Reparto entre el equipo">{!d.equipo.length ? <Vacio>Todavía no se ha leído al equipo de 21Online.</Vacio> : <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Reparto entre el equipo"><table className="w-full text-left text-sm"><thead><tr>{["Persona", "Recibidos", "Abiertos", "Captó"].map((t, k) => <th key={t} className={`py-2 pr-3 ${k ? "text-right" : ""}`}>{t}</th>)}</tr></thead>
      <tbody>{d.equipo.map((p) => <tr key={p.nombre} className="border-t border-line"><td className="py-2 pr-3">{p.nombre}{!p.activa && <> <Etiqueta tono="aviso">Ya no está activa</Etiqueta></>}</td>{[p.recibidos, p.abiertos, p.propiedades].map((x, k) => <td key={k} className="py-2 pr-3 text-right tabular-nums">{n(x)}</td>)}</tr>)}</tbody></table></div>}
      <p className="mt-3 text-sm text-muted">Recibidos en el periodo; abiertos y propiedades disponibles que captó, al día de hoy.</p></Tarjeta>
    <div className="grid items-start gap-4 lg:grid-cols-3">
      <Tarjeta titulo="Propiedades con más prospectos">{d.interes.length ? <Lineas filas={d.interes.map((x) => [x.titulo ? `${x.titulo} · ${x.clave}` : `${x.clave} (no está en el inventario)`, n(x.prospectos)])} /> : <Vacio>Ningún prospecto del periodo trae propiedad ligada.</Vacio>}</Tarjeta>
      <Tarjeta titulo="Información que falta"><Lineas filas={[["Prospectos del periodo sin propiedad ligada", n(d.sinPropiedad)], ["Prospectos del periodo sin teléfono", n(d.sinTelefono)], ["Prospectos del periodo sin medio de contacto", n(d.sinMedio)], ["Propiedades sin captadora en el equipo", n(i.sin_captadora)], ["Propiedades sin foto", n(i.sin_foto)], ["Propiedades sin descripción", n(i.sin_descripcion)]]} /><p className="mt-3 text-sm text-muted">Una consulta general no pide propiedad: no traerla no siempre es un error.</p></Tarjeta>
      <Tarjeta titulo="Asignaciones" accion={<Link className="enlace text-sm" href="/asignaciones">Ver casos</Link>}>{!a.encendida && !a.evaluadas ? <Vacio>La comparación está apagada: se enciende en Control de asignaciones.</Vacio> : <Lineas filas={[["Evaluadas", n(a.evaluadas)], ["Correctas", n(a.correctas)], ["No coinciden", n(a.incorrectas)], ["De esas, por la configuración de 21Online", n(a.por_configuracion)], ["No se pudo comprobar", n(a.sin_determinar)]]} />}</Tarjeta>
    </div>
    <Tarjeta titulo="Lectura de 21Online">{!d.sincronizacion.length ? <Vacio>21Online no está conectado.</Vacio> : <ul className="divide-y divide-line">{d.sincronizacion.map((s) => <li key={s.tipo} className="flex flex-wrap items-center justify-between gap-2 py-2"><span>{TIPOS_21[s.tipo] ?? s.tipo}<span className="block text-sm text-muted">{n(s.total)}{s.leido && ` · lectura completa: ${cuando(s.leido)}`}{s.falla && ` · ${s.falla}`}</span></span><Etiqueta tono={s.falla ? "alerta" : atrasada(s.leido, new Date(d.hasta).getTime()) ? "aviso" : "bien"}>{s.falla ? "Con falla" : !s.leido ? "Sin leer" : atrasada(s.leido, new Date(d.hasta).getTime()) ? "Atrasado" : "Al día"}</Etiqueta></li>)}</ul>}
      <p className="mt-3 text-sm text-muted">Este mes van {n(d.consultasMes)} consultas de {n(d.consultasTope)}.</p></Tarjeta>
  </div>;
}

function Barras({ filas }: { filas: { id: string; texto: string; n: number; nota?: string }[] }) {
  const tope = Math.max(1, ...filas.map((f) => f.n));
  return <ul>{filas.map((f) => <li key={f.id} className="grid min-h-9 grid-cols-[minmax(0,130px)_minmax(0,1fr)_auto] items-center gap-3 text-sm">
    <span className="break-words">{f.texto}</span><span aria-hidden="true">{f.n > 0 && <i className="block h-1.5 rounded-full bg-green" style={{ width: `${Math.max(3, (f.n / tope) * 100)}%` }} />}</span><span className="text-right tabular-nums">{f.nota && <span className="mr-2 text-[13px] text-muted">{f.nota}</span>}<b>{n(f.n)}</b></span></li>)}</ul>;
}
const Lineas = ({ filas }: { filas: [string, string][] }) => <ul className="divide-y divide-line">{filas.map(([t, v]) => <li key={t} className="flex justify-between gap-3 py-2 text-sm"><span className="min-w-0 break-words">{t}</span><b className="tabular-nums">{v}</b></li>)}</ul>;
