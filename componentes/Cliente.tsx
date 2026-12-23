"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { api } from "@/lib/api";
import { cerrado, grupo } from "@/lib/embudo";
import { cuando, dinero, ETAPAS, hoy, masDias, nombre, NIVELES, OPERACION, queda, REPARTO, TIPOS } from "@/lib/formato";
import { manda, opera, puedeAceptar, puedeSoltar } from "@/lib/permisos";
import type { Asesor, Cita, Etapa, Fila, Tablero } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";
import { Icono } from "./Icono";
import { useYo } from "./Sesion";
import { Area, Aviso, Boton, Campo, Datos, Dialogo, Entrada, Formulario, Lista, Orden, valor } from "./ui";
import { Visita } from "./Visita";

/** Las ventanas de un prospecto. «etapa:contacto» abre el cambio de etapa ya apuntando a esa columna. */
export type Ventana = null | "acciones" | "nota" | "visita" | "visitas" | "editar" | `etapa:${string}` | "asignar" | "al_reparto" | "ya_atendido" | "no_es_cliente" | "quitar_baja";
type Abrir = (v: Ventana) => void;

export function Ventanas({ l, citas = [], abre, abrir }: { l: Fila; citas?: Cita[]; abre: Ventana; abrir: Abrir }) {
  const cerrar = () => abrir(null);
  switch (abre) {
    case null: return null;
    case "acciones": return <Acciones l={l} citas={citas} abrir={abrir} />;
    case "nota": return (
      <Dialogo titulo="Agregar nota" alCerrar={cerrar}>
        <Formulario boton="Guardar nota" listo="Nota guardada" alListo={cerrar} alEnviar={(f) => api(`/leads/${l.id}/notas`, "POST", { texto: valor(f, "texto") })}>
          <Campo etiqueta="Nota interna" ayuda="El cliente nunca la ve."><Area name="texto" rows={4} required maxLength={4000} placeholder="Escriba el acuerdo o el siguiente paso…" /></Campo>
        </Formulario>
      </Dialogo>
    );
    case "visita": return <NuevaVisita leads={[l]} alCerrar={cerrar} />;
    case "visitas": return <Dialogo titulo={`Visitas de ${l.cliente}`} alCerrar={cerrar}>{citas.map((c) => <Visita key={c.id} cita={c} />)}{puedeVisitar(l) && <Boton className="mt-4" onClick={() => abrir("visita")}><Icono n="plus" />Proponer otra</Boton>}</Dialogo>;
    case "editar": return <Dialogo titulo="Editar ficha" alCerrar={cerrar}><EditarFicha l={l} alCerrar={cerrar} /></Dialogo>;
    case "asignar": case "al_reparto": case "ya_atendido": case "no_es_cliente": case "quitar_baja": return <Ordenar leads={[l]} accion={abre} alCerrar={cerrar} />;
    default: return <CambiarEtapa l={l} columna={abre.slice(6)} alCerrar={cerrar} />;
  }
}
export const puedeVisitar = (l: Fila) => !cerrado(l) && l.asesorId !== null;

function Acciones({ l, citas, abrir }: { l: Fila; citas: Cita[]; abrir: Abrir }) {
  const yo = useYo(), abierto = !cerrado(l);
  const boton = (v: Ventana, icono: string, texto: string) => <button type="button" onClick={() => abrir(v)}><Icono n={icono} />{texto}<Icono n="chevron-right" t={16} /></button>;
  return (
    <Dialogo titulo="Acciones" alCerrar={() => abrir(null)}>
      <div className="jlviews">
        <Link href={`/clientes/${l.id}`} onClick={() => abrir(null)}><Icono n="contact" />Ver ficha<Icono n="chevron-right" t={16} /></Link>
        <Link href={`/bandeja?cliente=${l.id}`} onClick={() => abrir(null)}><Icono n="messages-square" />Ver conversación<Icono n="chevron-right" t={16} /></Link>
        {citas.length > 0 && boton("visitas", "calendar-check", "Ver y confirmar visitas")}
        {opera(yo) && <>
          {puedeVisitar(l) && boton("visita", "calendar", "Proponer visita")}
          {boton("nota", "notebook-pen", "Agregar nota")}
          {boton("editar", "square-pen", "Editar ficha")}
        </>}
        {manda(yo) && abierto && <>
          {boton("asignar", "user-round-plus", l.asesorId === null ? "Asignar asesor" : "Cambiar asesor")}
          {boton("al_reparto", "history", "Regresar al reparto")}
          {l.asesorId !== null && l.reparto !== "ATENDIDO" && boton("ya_atendido", "check-check", "Marcar como atendido")}
          {l.etapa !== "OTRO" && boton("no_es_cliente", "x", "Marcar que no es cliente")}
        </>}
        {manda(yo) && l.baja && boton("quitar_baja", "message-circle", "Quitar la baja")}
      </div>
      {opera(yo) && abierto && <div className="mt-3 flex flex-col gap-2"><Pausa l={l} /></div>}
    </Dialogo>
  );
}
/** Tomar la conversación detiene al agente solo en este chat; la pausa de todos vive en Inteligencia. */
function Pausa({ l, className }: { l: Fila; className?: string }) {
  return <Orden className={className} listo={l.botPausado ? "El agente vuelve a atender este chat" : "Conversación tomada: el agente guarda silencio"} hace={() => api(`/leads/${l.id}/bot/${l.botPausado ? "reactivar" : "pausar"}`, "POST")}>{l.botPausado ? "Reactivar agente" : <>Tomar conversación <Icono n="arrow-right" t={16} /></>}</Orden>;
}

/** Quién atiende este chat, a quién le toca y cuánto tiempo queda. */
export function Turno({ l }: { l: Fila }) {
  const yo = useYo(), ir = useRouter(), t = useDatos<Tablero>("/tablero");
  if (cerrado(l)) return <div className="iHandoff"><Icono n="check-check" t={22} /><div><b>Caso cerrado</b><p>{ETAPAS[l.etapa]} desde {cuando(l.etapaEn)}.</p></div></div>;
  const espera = l.reparto !== "ATENDIDO", tiempo = queda(l), global = t.datos && !t.datos.bot;
  const [titulo, texto] = l.baja ? ["Pidió no recibir mensajes", "No se le puede escribir hasta quitar la baja."]
    : l.botPausado ? ["Una persona atiende esta conversación", "Las respuestas automáticas están suspendidas en este chat."]
    : global ? ["Agente pausado por Dirección", "Atención manual disponible."]
    : t.datos && !t.datos.whatsapp && !l.prueba ? ["WhatsApp sin conectar", "Ni el agente ni el equipo pueden enviar mensajes todavía."]
    : ["Agente de IA activo", "Puede intervenir en cualquier momento."];
  return (
    <div className="iHandoff">
      <Icono n="users-round" t={22} />
      <div>
        <b>{titulo}</b><p>{texto}</p>
        {espera && <p className="!text-ink">{REPARTO[l.reparto]} · {l.asesor ?? "Sin asesor"}{l.nivel && (l.asesor || l.nivel === "DIRECCION") && ` (${nombre(NIVELES, l.nivel).toLowerCase()})`}</p>}
        {espera && tiempo && <p role="timer" className={l.quedan !== null && l.quedan <= 3 ? "urge" : ""}>{tiempo}</p>}
        {l.reparto === "AVISADO" && !l.relojEn && <p>El aviso al asesor todavía no sale; su tiempo no ha empezado.</p>}
      </div>
      <div className="botones empty:hidden">
        {puedeAceptar(yo, l) && <Orden tono="principal" icono="check" listo="Prospecto aceptado" hace={() => api(`/leads/${l.id}/aceptar`, "POST")}>Acepto</Orden>}
        {puedeSoltar(yo, l) && <Orden hace={async () => { await api(`/leads/${l.id}/no-disponible`, "POST"); if (!manda(yo)) ir.push("/bandeja"); }}>No disponible</Orden>}
        {opera(yo) && !l.baja && <Pausa l={l} className={`iTake ${l.botPausado ? "claro" : ""}`} />}
      </div>
    </div>
  );
}

const ORDENES: Record<string, [string, string]> = {
  asignar: ["Asignar asesor", "Se le avisa y empieza su tiempo para aceptar."],
  al_reparto: ["Regresar al reparto", "Deja a su asesor actual y el sistema busca otro."],
  ya_atendido: ["Marcar como atendido", "Se detiene el reloj. Úselo solo si el asesor ya le escribió o le llamó."],
  no_es_cliente: ["Marcar que no es cliente", "Sale del reparto y de los reportes, y el bot deja de contestarle. Si fue un error, regréselo al reparto."],
  quitar_baja: ["Quitar la baja", "Volverá a recibir mensajes. Hágalo solo si el cliente lo pidió."],
};
/** Con varios prospectos, primero se elige cuál. */
export function Ordenar({ leads, accion, alCerrar }: { leads: Fila[]; accion: string; alCerrar: () => void }) {
  const as = useDatos<Asesor[]>(accion === "asignar" ? "/asesores" : null);
  const [titulo, explica] = ORDENES[accion], uno = leads.length === 1 ? leads[0] : null;
  if (!leads.length) return <Dialogo titulo={titulo} alCerrar={alCerrar}><p>Todos los prospectos tienen asesor.</p></Dialogo>;
  return (
    <Dialogo titulo={titulo} alCerrar={alCerrar}>
      <Formulario boton="Confirmar" listo="Listo: quedó registrado" alListo={alCerrar} alEnviar={(f) => api(`/leads/${uno?.id ?? Number(f.get("leadId"))}/ordenes`, "POST", { accion, asesorId: Number(f.get("asesorId")) || null, motivo: valor(f, "motivo") })}>
        <p className="muted">{uno && <b className="text-ink">{uno.cliente}. </b>}{explica}</p>
        {!uno && <Campo etiqueta="Prospecto"><Lista name="leadId" required vacia="Elija…" opciones={leads.map((l) => [String(l.id), `${l.cliente} · ${nombre(OPERACION, l.tipo)}${l.zona ? ` · ${l.zona}` : ""}`])} /></Campo>}
        {accion === "asignar" && <Datos de={as}>{(xs) => (
          <Campo etiqueta="Asesor"><Lista name="asesorId" required vacia="Elija…" opciones={xs.filter((a) => a.recibe && a.estado !== "APAGADO" && a.id !== uno?.asesorId).map((a) => [String(a.id), `${a.nombre}${a.estado === "PAUSA" ? " (en pausa)" : ""} · ${a.abiertos} abiertos`])} /></Campo>
        )}</Datos>}
        <Campo etiqueta="Motivo"><Entrada name="motivo" required minLength={3} maxLength={300} placeholder="Por qué lo hace" /></Campo>
      </Formulario>
    </Dialogo>
  );
}

export function NuevaVisita({ leads, dia, alCerrar }: { leads: Fila[]; dia?: string; alCerrar: () => void }) {
  const uno = leads.length === 1 ? leads[0] : null;
  return (
    <Dialogo titulo="Proponer visita" alCerrar={alCerrar}>
      {!leads.length ? <p>Para proponer una visita, el prospecto primero necesita asesor.</p> : (
        <Formulario boton="Proponer" icono="calendar-check" listo="Visita propuesta: falta confirmarla" alListo={alCerrar} alEnviar={(f) => api("/citas", "POST", { leadId: uno?.id ?? Number(f.get("leadId")), inicio: `${valor(f, "dia")}T${valor(f, "hora")}`, lugar: valor(f, "lugar") })}>
          {uno ? <p><b>{uno.cliente}</b> <span className="muted">· {uno.asesor}</span></p>
            : <Campo etiqueta="Prospecto"><Lista name="leadId" required vacia="Elija…" opciones={leads.map((l) => [String(l.id), `${l.cliente} · ${l.asesor}`])} /></Campo>}
          <div className="grid grid-cols-2 gap-3">
            <Campo etiqueta="Día"><Entrada name="dia" type="date" required min={hoy()} max={masDias(hoy(), 365)} defaultValue={dia && dia >= hoy() ? dia : undefined} /></Campo>
            <Campo etiqueta="Hora"><Entrada name="hora" type="time" required min="09:00" max="17:00" /></Campo>
          </div>
          <Campo etiqueta="Lugar"><Entrada name="lugar" required maxLength={200} /></Campo>
          <p className="muted text-sm">Hora de Cuernavaca, con al menos 4 horas de anticipación. Queda por confirmar hasta que acepten el cliente, el asesor y quien da el acceso.</p>
        </Formulario>
      )}
    </Dialogo>
  );
}

const ficha = (l: Fila) => ({ nombre: l.cliente, tipo: l.tipo, zona: l.zona ?? "", presupuesto: l.presupuesto, formaPago: l.formaPago ?? "", plazo: l.plazo ?? "" });
const CAMPOS = ["cliente", "tipo", "zona", "presupuesto", "formaPago", "plazo", "etapa"] as const;
const PIDE_MOTIVO = "Escriba el motivo: ningún caso se pierde sin motivo";
const AYUDA_VISITA = "Visita no se elige: se acredita con el reporte de la visita.";
/** Foto de la ficha al abrir la ventana: lo que llegue después no pisa lo escrito. */
function useFoto(l: Fila) {
  const [antes] = useState(l);
  // El reparto también mueve la versión. Si la ficha sigue igual se usa la nueva; si alguien la cambió, el servidor lo rechaza.
  const igual = CAMPOS.every((c) => l[c] === antes[c]);
  return { antes, igual, version: igual ? l.version : antes.version };
}
const Cambio = () => <Aviso>Alguien cambió esta ficha mientras la editaba. Copie lo que escribió, cierre y vuelva a abrirla.</Aviso>;
const Etapas = ({ antes, valor: v, alCambiar }: { antes: Etapa; valor: string; alCambiar: (e: string) => void }) => (
  <select name="etapa" className="entrada" value={v} onChange={(e) => alCambiar(e.target.value)}>
    {Object.entries(ETAPAS).map(([k, t]) => <option key={k} value={k} disabled={k === "VISITA" && antes !== "VISITA"}>{t}</option>)}
  </select>
);
const Motivo = () => <Campo etiqueta="Motivo de la pérdida (obligatorio)"><Entrada name="motivo" maxLength={300} aria-required="true" /></Campo>;

function CambiarEtapa({ l, columna, alCerrar }: { l: Fila; columna: string; alCerrar: () => void }) {
  const { antes, igual, version } = useFoto(l);
  const pedida = { nuevo: "NUEVO", contacto: "CONTACTADO", negociacion: "PROPUESTA", cierre: "GANADO" }[columna] ?? antes.etapa;
  const [etapa, setEtapa] = useState<string>(grupo(antes.etapa).id === columna ? antes.etapa : pedida);
  return (
    <Dialogo titulo="Cambiar etapa" alCerrar={alCerrar}>
      <Formulario boton="Cambiar etapa" listo="Etapa actualizada" alListo={alCerrar} alEnviar={(f) => {
        if (etapa === antes.etapa) throw new Error("Elija una etapa distinta");
        if (etapa === "PERDIDO" && !valor(f, "motivo")) throw new Error(PIDE_MOTIVO);
        return api(`/leads/${l.id}`, "PUT", { ...ficha(antes), etapa, motivo: valor(f, "motivo"), version });
      }}>
        {!igual && <Cambio />}
        <p><b>{antes.cliente}</b> está en <b>{ETAPAS[antes.etapa]}</b>.</p>
        <Campo etiqueta="Nueva etapa" ayuda={AYUDA_VISITA}><Etapas antes={antes.etapa} valor={etapa} alCambiar={setEtapa} /></Campo>
        {etapa === "PERDIDO" && antes.etapa !== "PERDIDO" && <Motivo />}
      </Formulario>
    </Dialogo>
  );
}
function EditarFicha({ l, alCerrar }: { l: Fila; alCerrar: () => void }) {
  const { antes, igual, version } = useFoto(l);
  const [etapa, setEtapa] = useState<string>(antes.etapa);
  return (
    <Formulario boton="Guardar" listo="Ficha guardada" alListo={alCerrar} alEnviar={(f) => {
      if (etapa === "PERDIDO" && antes.etapa !== "PERDIDO" && !valor(f, "motivo")) throw new Error(PIDE_MOTIVO);
      return api(`/leads/${l.id}`, "PUT", {
        nombre: valor(f, "nombre"), tipo: valor(f, "tipo"), zona: valor(f, "zona"), presupuesto: valor(f, "presupuesto") ? Number(valor(f, "presupuesto")) : null,
        formaPago: valor(f, "formaPago"), plazo: valor(f, "plazo"), etapa, motivo: valor(f, "motivo"), version,
      });
    }}>
      {!igual && <Cambio />}
      <Campo etiqueta="Nombre"><Entrada name="nombre" required maxLength={120} defaultValue={antes.cliente} /></Campo>
      <Campo etiqueta="Etapa" ayuda={AYUDA_VISITA}><Etapas antes={antes.etapa} valor={etapa} alCambiar={setEtapa} /></Campo>
      {etapa === "PERDIDO" && antes.etapa !== "PERDIDO" && <Motivo />}
      <Campo etiqueta="Operación"><Lista name="tipo" opciones={TIPOS} defaultValue={antes.tipo} /></Campo>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo etiqueta="Zona"><Entrada name="zona" maxLength={80} defaultValue={antes.zona ?? ""} /></Campo>
        <Campo etiqueta="Presupuesto en pesos"><Entrada name="presupuesto" type="number" inputMode="numeric" min={1000} step="any" defaultValue={antes.presupuesto ?? ""} /></Campo>
        <Campo etiqueta="Forma de pago"><Entrada name="formaPago" maxLength={80} defaultValue={antes.formaPago ?? ""} /></Campo>
        <Campo etiqueta="Plazo"><Entrada name="plazo" maxLength={80} defaultValue={antes.plazo ?? ""} /></Campo>
      </div>
    </Formulario>
  );
}

export const Dinero = ({ n }: { n: number | null }): ReactNode => (n === null ? "Por definir" : <>{dinero(n)} <small>MXN</small></>);
