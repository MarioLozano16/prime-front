"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { QueHizo, Resumen, Seguimientos } from "@/componentes/Agente";
import { Dinero, puedeVisitar, Turno, Ventanas, type Ventana } from "@/componentes/Cliente";
import { PropiedadesPara } from "@/componentes/Coincidencias";
import { Icono } from "@/componentes/Icono";
import { hayMarcas, Marcas } from "@/componentes/Marcas";
import { Foto, usePropiedades, VerPropiedad } from "@/componentes/Propiedad";
import { Relaciones } from "@/componentes/Relaciones";
import { useYo } from "@/componentes/Sesion";
import { Avatar, Boton, Circulo, claseBoton, Datos, Etiqueta, Pestanas, Vacio } from "@/componentes/ui";
import { abierta, cuandoEs, estadoCita, falta } from "@/componentes/Visita";
import { cerrado, COLUMNAS } from "@/lib/embudo";
import { CANALES, cuando, dinero, ETAPAS, hace, legible, nombre, telefono, TIPOS } from "@/lib/formato";
import { manda, opera } from "@/lib/permisos";
import type { AgenteLead, Detalle, Evento } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";

export default function Pagina_() {
  const { id } = useParams<{ id: string }>();
  return /^\d+$/.test(id) ? <Ficha key={id} id={Number(id)} /> : <div className="pr-shell"><h1>Ficha</h1><Vacio>Ese prospecto no existe.</Vacio></div>;
}

function Ficha({ id }: { id: number }) {
  const yo = useYo(), de = useDatos<Detalle>(`/leads/${id}`), ia = useDatos<AgenteLead>(`/leads/${id}/agente`), ps = usePropiedades();
  const [ventana, abrir] = useState<Ventana>(null), [ve, setVe] = useState(false);
  return (
    <div className="pr-shell pr-detail">
      <Link href="/clientes" className="pr-back"><Icono n="arrow-left" /> Prospectos</Link>
      {!de.datos && <h1 className="sr-only">Ficha del prospecto</h1>}
      <Datos de={de}>{(d) => {
        const l = d.lead, puede = opera(yo), pos = COLUMNAS.findIndex((c) => c.etapas.includes(l.etapa)), p = ps.datos?.find((x) => x.id === l.propiedadId);
        const visitas = [...d.citas].sort((a, b) => Number(abierta(b)) - Number(abierta(a)) || b.inicio.localeCompare(a.inicio)), v = visitas[0];
        const dato = (t: string, x: React.ReactNode) => <div className="pr-between"><span>{t}</span><b className="min-w-0 break-words text-right">{x}</b></div>;
        return <>
          <div className="pr-between pr-mainhead">
            <div className="pr-row pr-heading"><Avatar de={l.cliente} id={l.id} className="pr-avatar" tono="pr-tone" />
              <div className="min-w-0"><h1>{l.cliente}</h1><p className="pr-sub">{l.telefono ? <a href={`tel:${l.telefono}`} className="enlace">{telefono(l.telefono)}</a> : telefono(null)} · {nombre(CANALES, l.canal)}</p>
                {(hayMarcas(l, yo.demo) || l.colega || l.baja) && <span className="mt-2 flex flex-wrap gap-1.5"><Marcas l={l} />{l.colega && <Etiqueta>Colega</Etiqueta>}{l.baja && <Etiqueta tono="alerta">Pidió no recibir mensajes</Etiqueta>}</span>}
              </div></div>
            <div className="pr-actions">
              {puede && (v && abierta(v) ? <Boton onClick={() => abrir("visitas")}><Icono n="calendar-days" />{v.estado === "PROPUESTA" ? "Confirmar visita" : "Ver visita"}</Boton> : puedeVisitar(l) && <Boton onClick={() => abrir("visita")}><Icono n="calendar-days" />Proponer visita</Boton>)}
              <Link href={`/bandeja?cliente=${id}`} className={claseBoton("principal")}><Icono n="messages-square" />Conversación</Link>
              <Circulo icono="ellipsis" t={21} titulo="Acciones" aria-haspopup="dialog" onClick={() => abrir("acciones")} />
            </div>
          </div>
          {!cerrado(l) && l.reparto !== "ATENDIDO" && <div className="pr-turno"><Turno l={l} /></div>}
          {pos < 0 && <p className="nota aviso mb-4">Este caso está en <b>{ETAPAS[l.etapa]}</b>, fuera del avance comercial.</p>}
          <div className="pr-steps panel" role="group" aria-label="Etapa comercial">
            <div className="pr-step-label">Etapa comercial</div>
            {COLUMNAS.map((c, j) => (
              <button key={c.id} type="button" disabled={!puede} aria-pressed={j === pos} className={`pr-step ${j < pos ? "pr-past" : ""}`} onClick={() => abrir(`etapa:${c.id}`)}>
                <i>{j < pos ? <Icono n="check" /> : j + 1}</i>{c.nombre}{j === pos && c.etapas.length > 1 && <span className="sr-only">: {ETAPAS[l.etapa]}</span>}
              </button>
            ))}
          </div>
          <div className="pr-grid">
            <section className="pr-summary panel">
              <div className="pr-between"><h2>Perfil de búsqueda</h2>{puede && <button type="button" className="pr-link" onClick={() => abrir("editar")}>Editar</button>}</div>
              <div className="pr-budget"><Dinero n={l.presupuesto} /><span>Presupuesto</span></div>
              {dato("Etapa", <>{ETAPAS[l.etapa]} <small className="muted">{hace(l.etapaEn)}</small></>)}{dato("Operación", nombre(TIPOS, l.tipo))}{dato("Zona", l.zona ?? "Por definir")}
              {dato("Forma de pago", l.formaPago ?? "Por definir")}{dato("Plazo", l.plazo ?? "Por definir")}{dato("Llegó", cuando(l.llegoEn))}{l.origen && dato("Vio", l.origenUrl ? <a href={l.origenUrl} target="_blank" rel="noopener noreferrer">{l.origen}</a> : l.origen)}{l.atendidoEn && dato("Atendido", cuando(l.atendidoEn))}
              <div className="pr-separate pr-between"><h3>Asesor responsable en Salvia</h3>{manda(yo) && !cerrado(l) && <button type="button" className="pr-link" onClick={() => abrir("asignar")}>{l.asesor ? "Cambiar" : "Asignar"}</button>}</div>
              {l.asesor ? <span className="pr-agent"><Avatar de={l.asesor} id={3} className="pr-avatar" tono="pr-tone" />{l.asesor}</span> : <span className="pr-agent pr-open"><Icono n="user-round-plus" />Sin asignar</span>}
            </section>
            <Historia d={d} alAnotar={puede ? () => abrir("nota") : undefined} />
            <div className="pr-related pr-lado">
              {v && <button type="button" className="pr-appointment panel text-left" onClick={() => abrir("visitas")}><span className="pr-row"><Icono n="calendar-days" />{estadoCita(v)}<Icono n="arrow-up-right" /></span><strong>{cuandoEs(v)}</strong>{v.estado === "PROPUESTA" && falta(v) && <small className="mt-1 block text-bronze">Falta confirmar: {falta(v)}</small>}{visitas.length > 1 && <small className="muted mt-1 block">{visitas.length} visitas en total</small>}</button>}
              {p ? <section className="panel pr-house"><h2>Propiedad de interés</h2><button type="button" onClick={() => setVe(true)}><div><Foto p={p} alt={p.titulo} /><span className="rotulo">ID {p.clave}</span></div><div className="pr-between"><b>{p.titulo}</b><Icono n="arrow-up-right" /></div><p className="pr-sub">{dinero(p.precio)} {p.moneda}{p.operacion === "RENTA" && " al mes"}</p></button></section>
                : l.propiedad ? <section className="panel pr-house"><h2>Propiedad de interés</h2><p>{l.propiedad}</p></section> : <Link href="/propiedades" className={claseBoton()}>Ver propiedades</Link>}
              <Relaciones id={id} enSalvia={l.asesor} />
              {puede && !cerrado(l) && !["VENDEDOR", "ARRENDADOR"].includes(l.tipo) && <PropiedadesPara id={id} />}
              <Datos de={ia}>{(a) => <>{a.resumen && <Resumen texto={a.resumen} />}{a.seguimientos.length > 0 && <Seguimientos a={a} />}<QueHizo a={a} reglas={yo.demo} /></>}</Datos>
            </div>
          </div>
          <Ventanas l={l} citas={visitas} abre={ventana} abrir={abrir} />
          {ve && p && <VerPropiedad p={p} alCerrar={() => setVe(false)} />}
        </>;
      }}</Datos>
    </div>
  );
}

const EVENTOS: Record<string, [string, string]> = {
  IMPORTADO: ["history", "Viene de 21Online"], NOTA: ["sticky-note", "Nota interna"], ASIGNADO: ["user-round-plus", "Asesor asignado"], ACEPTADO: ["user-round-check", "Asesor aceptó"], ATENDIDO: ["check-check", "Atendido"], ETAPA: ["columns-3", "Cambio de etapa"],
  CITA: ["calendar-days", "Visita"], VISITA: ["calendar-check", "Visita"], LLEGO: ["clipboard-list", "Registro en el CRM"], BAJA: ["circle-pause", "Baja de mensajes"], DATOS: ["square-pen", "Datos actualizados"], ORDEN: ["user-round-cog", "Orden de la oficina"],
  BOT: ["bot", "Agente"], SEGUIMIENTO: ["clock-3", "Seguimiento"], RESUMEN: ["sparkles", "Resumen de la IA"], INTERES: ["house", "Propiedad de interés"], PIDE_VISITA: ["calendar-clock", "Solicitud de visita"], PIDE_CAMBIO: ["users-round", "Pidió cambio de asesor"],
  A_PERSONA: ["headset", "Pasó a una persona"], A_DIRECCION: ["triangle-alert", "Aviso a Dirección"], A_LA_OFICINA: ["building-2", "Pasó a la oficina"], AL_REPARTO: ["history", "Regresó al reparto"], OTRA_PROPIEDAD: ["house", "También le interesa"], NO_ES_CLIENTE: ["x", "Marcado: no es cliente"], NO_DISPONIBLE: ["user-round", "El asesor no está disponible"], REPARTO_IA: ["sparkles", "Reparto pedido por la IA"], PAUSA: ["pause", "Pausa"], PASA: ["arrow-right", "Pasó al siguiente asesor"],
};
function Historia({ d, alAnotar }: { d: Detalle; alAnotar?: () => void }) {
  const [ver, setVer] = useState("todo"), [limite, setLimite] = useState(12);
  const xs = d.historia.filter((e) => ver === "todo" || e.tipo === "NOTA").sort((a, b) => b.en.localeCompare(a.en) || b.id - a.id), ultimo = d.mensajes.at(-1);
  const linea = (k: string | number, icono: string, titulo: string, texto: string, en: string, autor?: string) => (
    <div key={k} className="pr-event"><span><Icono n={icono} /></span><div className="min-w-0"><div className="pr-between"><b>{titulo}</b><time dateTime={en}>{cuando(en)}</time></div><p className="whitespace-pre-wrap break-words">{texto}</p>{autor && <small className="muted">{autor}</small>}</div></div>
  );
  return (
    <section className="pr-log panel">
      <div className="pr-between mb-3"><h2>Actividad</h2>{alAnotar && <Boton className="small" onClick={alAnotar}><Icono n="notebook-pen" />Agregar nota</Boton>}</div>
      <Pestanas etiqueta="Qué actividad ver" activa={ver} alElegir={setVer} opciones={[{ id: "todo", texto: "Todo" }, { id: "notas", texto: "Notas" }]} />
      <div className="pr-history">
        {ver === "todo" && ultimo && linea("m", "message-circle", "Último mensaje", ultimo.texto, ultimo.en, ultimo.autor === "CLIENTE" ? "Cliente" : ultimo.autor === "BOT" ? "Agente JL Prime" : ultimo.quien ?? "Oficina")}
        {xs.slice(0, limite).map((e: Evento) => { const [ic, t] = Object.hasOwn(EVENTOS, e.tipo) ? EVENTOS[e.tipo] : ["history", legible(e.tipo)]; return linea(e.id, ic, t, e.detalle, e.en, e.autor); })}
        {!xs.length && (ver === "notas" || !ultimo) && <Vacio>{ver === "notas" ? "Todavía no hay notas." : "Sin actividad registrada."}</Vacio>}
      </div>
      {xs.length > limite && <Boton className="mt-4" onClick={() => setLimite(limite + 20)}>Ver más actividad</Boton>}
    </section>
  );
}
