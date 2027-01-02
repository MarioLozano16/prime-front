"use client";
import Link from "next/link";
import { useState } from "react";
import { EnReparto } from "@/componentes/EnReparto";
import { Kpi, PorDia } from "@/componentes/Grafica";
import { Icono } from "@/componentes/Icono";
import { useYo } from "@/componentes/Sesion";
import { Avatar, Boton, Campo, claseBoton, Datos, Dialogo, Entrada, Etiqueta, Formulario, Orden, Pagina, Vacio, valor } from "@/componentes/ui";
import { api } from "@/lib/api";
import { actividad, siguiente } from "@/lib/embudo";
import { estadoAgente, ETAPAS, hace, hora, hoy, interes, masDias, queda, rango, ROLES, titular } from "@/lib/formato";
import { configura, dirige, manda, puedeSoltar } from "@/lib/permisos";
import type { AgenteEstado, CitaVista, Fila, Resumen, Tablero } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";

type Periodo = { desde: string; hasta: string };
const ultimos = (n: number): Periodo => ({ desde: masDias(hoy(), 1 - n), hasta: hoy() });

export default function Inicio() {
  const yo = useYo();
  const [periodo, setPeriodo] = useState(() => ultimos(14)), [elige, setElige] = useState(false);
  const r = useDatos<Resumen>(`/resumen?desde=${periodo.desde}&hasta=${periodo.hasta}`), leads = useDatos<Fila[]>("/leads"), citas = useDatos<CitaVista[]>(`/citas?desde=${hoy()}&hasta=${hoy()}`);
  const mios = (leads.datos ?? []).filter((l) => puedeSoltar(yo, l));
  return (
    <Pagina className="ovPage" sobre={`${ROLES[yo.rol]} · Cuernavaca`} titulo="Panorama comercial" accion={<>
      <Boton aria-haspopup="dialog" aria-label={`Periodo: ${rango(periodo.desde, periodo.hasta)}`} onClick={() => setElige(true)}><Icono n="calendar-days" t={16} />{rango(periodo.desde, periodo.hasta)}</Boton>
      {configura(yo) && <Link href="/direccion" className={claseBoton()}><Icono n="chart-pie" t={17} />Ver 21Online</Link>}
      {dirige(yo) && <Link href="/inteligencia" className={claseBoton("principal")}><Icono n="sparkles" t={17} />Consultar IA</Link>}
    </>}>
      {mios.length > 0 && <section className="mb-5"><h2 className="mb-3">Le toca responder</h2><EnReparto leads={mios} /></section>}
      <Datos de={r}>{(x) => (
        <div className="panel ovStats">
          <Kpi icono="user-round-plus" nombre="Prospectos nuevos" de={x.nuevos} /><Kpi icono="messages-square" nombre="Contactos registrados" de={x.contactados} />
          <Kpi icono="house" nombre="Visitas agendadas" de={x.visitas} /><Kpi icono="key-round" nombre="Cierres" de={x.cierres} />
        </div>
      )}</Datos>
      <div className="ovFlex">
        <section className="panel ovChart">
          <div className="ovBetween"><h2>Prospectos por día</h2><div className="ovLegend"><span>Periodo actual</span><span>Periodo anterior</span></div></div>
          <Datos de={{ ...r, error: r.datos ? null : r.error }}>{(x) => <PorDia dias={x.dias} />}</Datos>
        </section>
        <section className="panel ovToday">
          <div className="ovBetween"><h2>Visitas de hoy</h2><Link href="/agenda">Ver agenda <Icono n="arrow-up-right" t={15} /></Link></div>
          <small>{titular(hoy())}</small>
          <div className="ovTimeline"><Datos de={citas}>{(cs) => {
            const xs = cs.filter((c) => c.cita.estado !== "CANCELADA");
            return xs.length ? xs.slice(0, 5).map(({ cita: c, cliente, asesor, propiedad }) => (
              <Link key={c.id} className="ovEvent" href={`/agenda?cita=${c.id}&cliente=${c.leadId}`}>
                <time>{hora(c.inicio)}</time><i className={c.estado === "PROPUESTA" ? "" : "ovDone"} /><div><b>{propiedad ?? c.lugar}</b><small>{cliente} · {asesor ?? "Sin asesor"}{c.estado === "PROPUESTA" && " · Por confirmar"}</small></div><Icono n="chevron-right" t={16} />
              </Link>
            )) : <Vacio>Sin visitas programadas.</Vacio>;
          }}</Datos></div>
        </section>
      </div>
      <Seguimiento de={leads} />
      <Operacion />
      <p className="ovCaption">Prospectos por fecha de llegada; contactos, visitas y cierres por la fecha en que ocurrieron. {r.datos?.medibles !== undefined && r.datos.medibles < r.datos.nuevos.total && <>De los {r.datos.nuevos.total.toLocaleString("es-MX")} que llegaron, solo en {r.datos.medibles.toLocaleString("es-MX")} ({Math.round((r.datos.medibles / r.datos.nuevos.total) * 100)}%) se puede saber si alguien les contestó: los demás se atienden en la Bandeja de 21Online, que no lo informa. </>} Hora de Cuernavaca.</p>
      {elige && <Periodos actual={periodo} alElegir={(p) => { setPeriodo(p); setElige(false); }} alCerrar={() => setElige(false)} />}
    </Pagina>
  );
}

function Periodos({ actual, alElegir, alCerrar }: { actual: Periodo; alElegir: (p: Periodo) => void; alCerrar: () => void }) {
  return (
    <Dialogo titulo="Periodo" alCerrar={alCerrar}>
      <div className="jlviews mb-5">{[7, 14, 30, 90].map((n) => {
        const p = ultimos(n), este = p.desde === actual.desde && p.hasta === actual.hasta;
        return <button key={n} type="button" className={este ? "active" : ""} aria-pressed={este} onClick={() => alElegir(p)}><Icono n="calendar-days" />Últimos {n} días</button>;
      })}</div>
      <Formulario boton="Ver periodo" alEnviar={async (f) => {
        const p = { desde: valor(f, "desde"), hasta: valor(f, "hasta") };
        if (p.desde > p.hasta) throw new Error("La primera fecha debe ir antes que la segunda");
        if (masDias(p.desde, 91) < p.hasta) throw new Error("El periodo puede abarcar hasta 92 días");
        alElegir(p);
      }}>
        <div className="grid grid-cols-2 gap-3"><Campo etiqueta="Desde"><Entrada name="desde" type="date" required max={hoy()} defaultValue={actual.desde} /></Campo><Campo etiqueta="Hasta"><Entrada name="hasta" type="date" required max={hoy()} defaultValue={actual.hasta} /></Campo></div>
      </Formulario>
    </Dialogo>
  );
}

function Seguimiento({ de }: { de: ReturnType<typeof useDatos<Fila[]>> }) {
  return (
    <section className="panel ovTasks">
      <div className="ovBetween"><h2>Seguimiento y reparto</h2><Link href="/clientes">Ver prospectos <Icono n="arrow-up-right" t={15} /></Link></div>
      <Datos de={de}>{(ls) => {
        // Primero quien tiene reloj corriendo; después, quien lleva más tiempo esperando respuesta.
        const xs = ls.flatMap((l) => { const s = siguiente(l); return s ? [{ l, s }] : []; }).sort((a, b) => (a.l.quedan ?? 9999) - (b.l.quedan ?? 9999) || actividad(a.l).localeCompare(actividad(b.l)));
        return xs.length ? <>
          <div className="ovTask ovLabels" aria-hidden="true"><span>Prospecto</span><span>Interés</span><span>Asesor</span><span>Siguiente acción</span><span>Tiempo</span></div>
          {xs.slice(0, 5).map(({ l, s }) => (
            <Link key={l.id} className="ovTask" href={l.sinResponder > 0 && l.asesorId !== null ? `/bandeja?cliente=${l.id}` : `/clientes/${l.id}`}>
              <span className="row"><Avatar de={l.cliente} id={l.id} /><b>{l.cliente}</b></span><span>{interes(l)}</span><span>{l.asesor ?? "Sin asignar"}</span>
              <span><i className={`ovTag ${s.hecho ? "assigned" : ""}`}>{s.texto}</i></span><time>{queda(l)?.replace("minuto", "min").replace("mins", "min") ?? hace(actividad(l))}</time><Icono n="chevron-right" t={16} />
            </Link>
          ))}
          {xs.length > 5 && <p className="muted mt-3 text-sm">Y {xs.length - 5} más.</p>}
        </> : <Vacio>Nadie está esperando.</Vacio>;
      }}</Datos>
    </section>
  );
}

function Operacion() {
  const yo = useYo(), de = useDatos<Tablero>("/tablero"), ia = useDatos<AgenteEstado>(manda(yo) ? "/agente/estado" : null);
  return (
    <Datos de={de}>{(t) => {
      const tope = Math.max(1, ...t.etapas.map((e) => e.total));
      return (
        <div className="ovOperacion">
          <section className="panel" id="alertas">
            <h2 className="mb-2">Alertas{t.alertas.length > 0 && ` (${t.alertas.length})`}</h2>
            {t.alertas.length ? <ul className="max-h-[420px] overflow-y-auto">{t.alertas.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-line py-3 first:border-0">
                <div className="min-w-0 flex-1 basis-44 text-sm">
                  {a.urgente && <Etiqueta tono="alerta">Urgente</Etiqueta>}
                  <p className="break-words">{a.texto}</p>
                  <p className="text-muted">{hace(a.en)}{a.leadId && <> · <Link href={`/clientes/${a.leadId}`} className="enlace">Ver prospecto</Link></>}</p>
                </div>
                {manda(yo) && <Orden className="small" listo="Alerta resuelta" hace={() => api(`/alertas/${a.id}/resolver`, "POST")}>Resuelta</Orden>}
              </li>
            ))}</ul> : <Vacio>No hay alertas pendientes.</Vacio>}
          </section>
          <section className="panel">
            <h2 className="mb-2">Hoy en la oficina</h2>
            <Renglon de="Llegaron hoy">{t.llegaron}</Renglon>
            <Renglon de="De hoy, con contacto registrado">{t.medibles === 0 ? "No se puede saber" : t.medibles !== undefined && t.medibles < t.llegaron ? `${t.atendidos} de ${t.medibles} medibles` : t.atendidos}</Renglon>
            <Renglon de="Esperan respuesta" tono={t.esperan > 0 ? "text-red" : ""}><Link className="enlace !text-inherit" href="/asesores?ver=reparto">{t.esperan} <Icono n="chevron-right" t={15} /></Link></Renglon>
            <Renglon de="Tiempo promedio de respuesta">{t.minutos === null ? "Sin respuestas que medir" : `${t.minutos} min`}</Renglon>
            <Renglon de="Oficina" tono={t.abierto ? "text-acento" : "text-muted"}>{t.abierto ? "Abierta" : "Cerrada: los relojes están detenidos"}</Renglon>
            <Renglon de="WhatsApp" tono={t.whatsapp ? "text-acento" : "text-muted"}>{t.whatsapp ? "Configurado" : "Sin conectar: no salen mensajes"}</Renglon>
            <Renglon de="Respuestas automáticas" tono={t.bot && t.whatsapp ? "text-acento" : "text-muted"}>{!t.bot ? "En pausa" : t.whatsapp ? "Encendidas" : "Encendidas, pero no salen sin WhatsApp"}</Renglon>
            {(ia.datos || ia.error) && <Renglon de="Agente de IA" tono={ia.datos && estadoAgente(ia.datos).bien ? "text-acento" : "text-muted"}>{ia.datos ? estadoAgente(ia.datos).texto : "No se pudo consultar"}</Renglon>}
          </section>
          <section className="panel">
            <h2 className="mb-2">Prospectos por etapa</h2>
            <ul>{t.etapas.map((e) => (
              <li key={e.etapa}><Link href={`/clientes?vista=lista&etapa=${e.etapa}`} className="grid min-h-10 grid-cols-[92px_minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-1 text-sm hover:bg-soft">
                <span>{ETAPAS[e.etapa]}</span>
                <span aria-hidden="true">{e.total > 0 && <i className="block h-1.5 rounded-full bg-acento" style={{ width: `${Math.max(3, (e.total / tope) * 100)}%` }} />}</span>
                <span className="text-right tabular-nums">{e.detenidos > 0 && <span className="mr-2 text-[13px] font-semibold text-red">{e.detenidos} {e.detenidos === 1 ? "detenido" : "detenidos"}</span>}<b>{e.total}</b></span>
              </Link></li>
            ))}</ul>
          </section>
        </div>
      );
    }}</Datos>
  );
}
const Renglon = ({ de, tono = "", children }: { de: string; tono?: string; children: React.ReactNode }) => <div className="ovRen"><span>{de}</span><span className={tono}>{children}</span></div>;
