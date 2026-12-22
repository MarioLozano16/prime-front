"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { CANALES, cuando, dinero, envio, ETAPAS, hoy, masDias, nombre, NIVELES, queda, REPARTO, telefono, TIPOS } from "@/lib/formato";
import { manda, opera, puedeAceptar, puedeSoltar } from "@/lib/permisos";
import type { AgenteLead, Asesor, Detalle, Evento, Fila, Mensaje } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";
import { QueHizo, Resumen, Seguimientos } from "./Agente";
import { Marcas } from "./Marcas";
import { useYo } from "./Sesion";
import { Area, Aviso, Boton, Campo, Datos, Dialogo, Entrada, Etiqueta, Formulario, Lista, Orden, Pestanas, Tarjeta, Vacio, valor } from "./ui";
import { Visita } from "./Visita";

const cerrado = (l: Fila) => l.etapa === "GANADO" || l.etapa === "PERDIDO";

export function Cliente({ id }: { id: number }) {
  const de = useDatos<Detalle>(`/leads/${id}`);
  return <Datos de={de}>{(d) => <Contenido d={d} />}</Datos>;
}

function Contenido({ d }: { d: Detalle }) {
  const l = d.lead;
  const ia = useDatos<AgenteLead>(`/leads/${l.id}/agente`);
  const [ver, setVer] = useState("conversacion");
  const en = (x: string) => (ver === x ? "" : "hidden @4xl:block");
  return (
    <div className="@container flex min-w-0 flex-col gap-4">
      <Cabecera l={l} />
      {ia.datos?.resumen && <Resumen texto={ia.datos.resumen} />}
      <div className="@4xl:hidden"><Pestanas etiqueta="Partes del cliente" activa={ver} alElegir={setVer} opciones={[["conversacion", "Chat"], ["ficha", "Ficha"], ["visitas", "Visitas"], ["historial", "Historial"]]} /></div>
      <div className="grid min-w-0 gap-4 @4xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] @4xl:items-start">
        <div className={en("conversacion")}><Conversacion d={d} /></div>
        <div className="flex min-w-0 flex-col gap-4">
          <div className={en("ficha")}><Ficha l={l} /></div>
          <div className={en("ficha")}><Datos de={ia}>{(a) => <Seguimientos a={a} />}</Datos></div>
          <div className={en("visitas")}><Visitas d={d} /></div>
          {ia.datos && <div className={en("historial")}><QueHizo a={ia.datos} /></div>}
          <div className={en("historial")}><Historial d={d} /></div>
        </div>
      </div>
    </div>
  );
}

function Cabecera({ l }: { l: Fila }) {
  const yo = useYo(), ir = useRouter();
  const [orden, setOrden] = useState<string | null>(null);
  const tiempo = queda(l), abierto = !cerrado(l);
  return (
    <Tarjeta>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="break-words text-[26px] leading-tight">{l.cliente}</h2>
          <p className="text-suave">{l.telefono ? <a href={`tel:${l.telefono}`} className="hover:underline">{telefono(l.telefono)}</a> : "Sin teléfono"} · {nombre(CANALES, l.canal)} · llegó {cuando(l.llegoEn)}</p>
          {l.propiedad && <p className="break-words text-suave">{l.propiedad}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <Etiqueta tono="oro">{ETAPAS[l.etapa]}</Etiqueta>
          <Marcas l={l} />
          {l.detenido && <Etiqueta tono="alerta">Detenido</Etiqueta>}
          {l.colega && <Etiqueta>Colega</Etiqueta>}
          {l.baja && <Etiqueta tono="alerta">Pidió no recibir mensajes</Etiqueta>}
          {l.botPausado && <Etiqueta>Bot en pausa</Etiqueta>}
        </div>
      </div>
      <div className="mt-4 border-t border-linea pt-4">
        <p><b>{abierto ? REPARTO[l.reparto] : "Caso cerrado"}</b>{l.asesor ? ` · ${l.asesor}` : " · Sin asesor"}{l.nivel && (l.asesor || l.nivel === "DIRECCION") && <span className="text-suave"> ({nombre(NIVELES, l.nivel)})</span>}</p>
        {abierto && tiempo && <p role="timer" className={`mt-1 text-xl font-bold ${l.quedan !== null && l.quedan <= 3 ? "text-alerta-texto" : "text-oro"}`}>{tiempo}</p>}
        {abierto && l.reparto === "AVISADO" && !l.relojEn && <p className="mt-1 text-suave">El aviso al asesor todavía no sale; su tiempo no ha empezado.</p>}
      </div>
      {abierto && (puedeAceptar(yo, l) || puedeSoltar(yo, l)) && (
        <div className="mt-4 flex flex-wrap gap-2">
          {puedeAceptar(yo, l) && <Orden tono="oro" className="flex-1" hace={() => api(`/leads/${l.id}/aceptar`, "POST")}>Acepto</Orden>}
          {puedeSoltar(yo, l) && <Orden className="flex-1" hace={async () => { await api(`/leads/${l.id}/no-disponible`, "POST"); if (!manda(yo)) ir.push("/bandeja"); }}>No disponible</Orden>}
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-2 empty:hidden">
        {opera(yo) && abierto && <Orden hace={() => api(`/leads/${l.id}/bot/${l.botPausado ? "reactivar" : "pausar"}`, "POST")}>{l.botPausado ? "Reactivar bot" : "Pausar bot"}</Orden>}
        {manda(yo) && abierto && <>
          <Boton onClick={() => setOrden("asignar")}>Asignar</Boton>
          <Boton onClick={() => setOrden("al_reparto")}>Al reparto</Boton>
          {l.asesorId !== null && l.reparto !== "ATENDIDO" && <Boton onClick={() => setOrden("ya_atendido")}>Ya atendido</Boton>}
        </>}
        {manda(yo) && l.baja && <Boton onClick={() => setOrden("quitar_baja")}>Quitar baja</Boton>}
      </div>
      {orden && <Ordenar id={l.id} cliente={l.cliente} accion={orden} alCerrar={() => setOrden(null)} />}
    </Tarjeta>
  );
}

const ORDENES: Record<string, [string, string]> = {
  asignar: ["Asignar a un asesor", "Se le avisa y empieza su tiempo para aceptar."],
  al_reparto: ["Regresar al reparto", "Deja a su asesor actual y el sistema busca otro."],
  ya_atendido: ["Marcar como atendido", "Se detiene el reloj. Úsalo solo si el asesor ya le escribió o le llamó."],
  quitar_baja: ["Quitar la baja", "Volverá a recibir mensajes. Hazlo solo si el cliente lo pidió."],
};
function Ordenar({ id, cliente, accion, alCerrar }: { id: number; cliente: string; accion: string; alCerrar: () => void }) {
  const as = useDatos<Asesor[]>(accion === "asignar" ? "/asesores" : null);
  const [titulo, explica] = ORDENES[accion];
  return (
    <Dialogo titulo={titulo} alCerrar={alCerrar}>
      <p className="mb-4 text-suave"><b className="text-texto">{cliente}.</b> {explica}</p>
      <Formulario boton="Confirmar" alListo={alCerrar} alEnviar={(f) => api(`/leads/${id}/ordenes`, "POST", { accion, asesorId: Number(f.get("asesorId")) || null, motivo: valor(f, "motivo") })}>
        {accion === "asignar" && <Datos de={as}>{(xs) => (
          <Campo etiqueta="Asesor"><Lista name="asesorId" required vacia="Elige…" opciones={xs.filter((a) => a.recibe && a.estado !== "APAGADO").map((a) => [String(a.id), `${a.nombre}${a.estado === "PAUSA" ? " (en pausa)" : ""} · ${a.abiertos} abiertos`])} /></Campo>
        )}</Datos>}
        <Campo etiqueta="Motivo"><Entrada name="motivo" required minLength={3} maxLength={300} placeholder="Por qué lo haces" /></Campo>
      </Formulario>
    </Dialogo>
  );
}

const borradores = new Map<number, string>(); // lo que se deja a medias al cambiar de conversación
function Conversacion({ d }: { d: Detalle }) {
  const yo = useYo(), id = d.lead.id;
  const caja = useRef<HTMLDivElement>(null), abajo = useRef(true);
  const [texto, setTexto] = useState(() => borradores.get(id) ?? "");
  const escribir = (t: string) => { setTexto(t); borradores.set(id, t); };
  const ultimo = d.mensajes.at(-1)?.id;
  useEffect(() => { if (abajo.current && caja.current) caja.current.scrollTop = caja.current.scrollHeight; }, [ultimo]);
  return (
    <Tarjeta titulo="Conversación">
      <div ref={caja} tabIndex={0} role="log" aria-label="Mensajes" onScroll={(e) => { const c = e.currentTarget; abajo.current = c.scrollHeight - c.scrollTop - c.clientHeight < 60; }}
        className="flex max-h-[56dvh] min-h-40 flex-col gap-2 overflow-y-auto overscroll-contain">
        {d.mensajes.length ? d.mensajes.map((m) => <Globo key={m.id} m={m} />) : <Vacio>Todavía no hay mensajes.</Vacio>}
      </div>
      <div className="mt-4 border-t border-linea pt-4">
        {d.puedeEscribir ? (
          <Formulario boton={d.lead.prueba ? "Enviar (simulado)" : "Enviar por WhatsApp"} className="gap-3" alEnviar={async () => {
            await api(`/leads/${id}/mensajes`, "POST", { texto: texto.trim() });
            abajo.current = true; escribir("");
          }}>
            <Campo etiqueta={`Escribir a ${d.lead.cliente}`}><Area name="texto" required maxLength={4000} value={texto} onChange={(e) => escribir(e.target.value)} /></Campo>
          </Formulario>
        ) : <p className="text-suave"><b className="text-texto">No puedes escribirle ahora.</b> {d.porQueNo}{opera(yo) && "."}</p>}
      </div>
    </Tarjeta>
  );
}
export function Globo({ m }: { m: Mensaje }) {
  const e = envio(m.estado), suyo = m.autor === "CLIENTE";
  const quien = suyo ? "Cliente" : m.autor === "BOT" ? "Bot" : m.quien ?? "Oficina";
  return (
    <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 ${suyo ? "self-start bg-alta" : e?.fallo ? "self-end border-2 border-dashed border-alerta-texto" : "self-end border border-marca/50 bg-marca/15"}`}>
      <p className="text-sm text-suave"><b>{quien}</b> · {cuando(m.en)}{m.canal !== "WHATSAPP" && ` · ${nombre(CANALES, m.canal)}`}</p>
      <p className="whitespace-pre-wrap break-words">{m.texto}</p>
      {e && <p className={`mt-1 text-sm ${e.fallo ? "font-bold text-alerta-texto" : "text-suave"}`}>{e.fallo && "⚠ "}{e.texto}{e.fallo && m.error && m.estado !== "SIN_CANAL" && `. ${m.error}`}</p>}
    </div>
  );
}

function Dato({ de, children }: { de: string; children: React.ReactNode }) {
  return <div className="flex justify-between gap-4 border-b border-linea py-2 last:border-0"><dt className="flex-none text-suave">{de}</dt><dd className="min-w-0 break-words text-right">{children || <span className="text-suave">Sin dato</span>}</dd></div>;
}
export function DatosFicha({ l }: { l: Fila }) {
  return (
    <dl>
      <Dato de="Etapa">{ETAPAS[l.etapa]} <span className="text-suave">desde {cuando(l.etapaEn)}</span></Dato>
      <Dato de="Busca">{nombre(TIPOS, l.tipo)}</Dato>
      <Dato de="Zona">{l.zona}</Dato>
      <Dato de="Presupuesto">{l.presupuesto !== null && dinero(l.presupuesto)}</Dato>
      <Dato de="Forma de pago">{l.formaPago}</Dato>
      <Dato de="Plazo">{l.plazo}</Dato>
    </dl>
  );
}
function Ficha({ l }: { l: Fila }) {
  const yo = useYo();
  const [edita, setEdita] = useState(false);
  return (
    <Tarjeta titulo="Ficha" accion={opera(yo) && !edita && <Boton onClick={() => setEdita(true)}>Editar</Boton>}>
      {edita ? <EditarFicha l={l} alCerrar={() => setEdita(false)} /> : (
        <DatosFicha l={l} />
      )}
    </Tarjeta>
  );
}
const CAMPOS = ["cliente", "tipo", "zona", "presupuesto", "formaPago", "plazo", "etapa"] as const;
function EditarFicha({ l, alCerrar }: { l: Fila; alCerrar: () => void }) {
  const [antes] = useState(l); // foto al abrir: lo que llegue después no pisa lo escrito
  const [etapa, setEtapa] = useState<string>(l.etapa);
  // El reparto también mueve la versión. Si la ficha sigue igual se usa la nueva; si alguien la cambió, el servidor lo rechaza.
  const igual = CAMPOS.every((c) => l[c] === antes[c]);
  return (
    <Formulario boton="Guardar" alListo={alCerrar} alEnviar={(f) => {
      if (etapa === "PERDIDO" && antes.etapa !== "PERDIDO" && !valor(f, "motivo")) throw new Error("Escribe el motivo: ningún caso se pierde sin motivo");
      return api(`/leads/${l.id}`, "PUT", {
        nombre: valor(f, "nombre"), tipo: valor(f, "tipo"), zona: valor(f, "zona"), presupuesto: valor(f, "presupuesto") ? Number(valor(f, "presupuesto")) : null,
        formaPago: valor(f, "formaPago"), plazo: valor(f, "plazo"), etapa, motivo: valor(f, "motivo"), version: igual ? l.version : antes.version,
      });
    }}>
      {!igual && <Aviso>Alguien cambió esta ficha mientras la editabas. Copia lo que escribiste, cierra y vuelve a abrirla.</Aviso>}
      <Campo etiqueta="Nombre"><Entrada name="nombre" required maxLength={120} defaultValue={antes.cliente} /></Campo>
      <Campo etiqueta="Etapa" ayuda="Visita no se elige: se acredita con el reporte de la visita.">
        <select name="etapa" className="entrada" value={etapa} onChange={(e) => setEtapa(e.target.value)}>
          {Object.entries(ETAPAS).map(([v, t]) => <option key={v} value={v} disabled={v === "VISITA" && antes.etapa !== "VISITA"}>{t}</option>)}
        </select>
      </Campo>
      {etapa === "PERDIDO" && antes.etapa !== "PERDIDO" && <Campo etiqueta="Motivo de la pérdida (obligatorio)"><Entrada name="motivo" maxLength={300} aria-required="true" /></Campo>}
      <Campo etiqueta="Busca"><Lista name="tipo" opciones={TIPOS} defaultValue={antes.tipo} /></Campo>
      <Campo etiqueta="Zona"><Entrada name="zona" maxLength={80} defaultValue={antes.zona ?? ""} /></Campo>
      <Campo etiqueta="Presupuesto en pesos"><Entrada name="presupuesto" type="number" inputMode="numeric" min={1000} step="any" defaultValue={antes.presupuesto ?? ""} /></Campo>
      <Campo etiqueta="Forma de pago"><Entrada name="formaPago" maxLength={80} defaultValue={antes.formaPago ?? ""} /></Campo>
      <Campo etiqueta="Plazo"><Entrada name="plazo" maxLength={80} defaultValue={antes.plazo ?? ""} /></Campo>
      <Boton onClick={alCerrar}>Cancelar</Boton>
    </Formulario>
  );
}

function Visitas({ d }: { d: Detalle }) {
  const yo = useYo(), l = d.lead;
  const [nueva, setNueva] = useState(false);
  const puede = opera(yo) && !cerrado(l) && l.asesorId !== null;
  return (
    <Tarjeta titulo="Visitas" accion={puede && <Boton onClick={() => setNueva(true)}>Proponer visita</Boton>}>
      {d.citas.length ? d.citas.map((c) => <Visita key={c.id} cita={c} />) : <Vacio>No hay visitas.{opera(yo) && !cerrado(l) && l.asesorId === null && " Para proponer una, primero necesita asesor."}</Vacio>}
      {nueva && (
        <Dialogo titulo="Proponer visita" alCerrar={() => setNueva(false)}>
          <Formulario boton="Proponer" alListo={() => setNueva(false)} alEnviar={(f) => api("/citas", "POST", { leadId: l.id, inicio: `${valor(f, "dia")}T${valor(f, "hora")}`, lugar: valor(f, "lugar") })}>
            <div className="grid grid-cols-2 gap-3">
              <Campo etiqueta="Día"><Entrada name="dia" type="date" required min={hoy()} max={masDias(hoy(), 365)} /></Campo>
              <Campo etiqueta="Hora"><Entrada name="hora" type="time" required min="09:00" max="17:00" /></Campo>
            </div>
            <Campo etiqueta="Lugar"><Entrada name="lugar" required maxLength={200} /></Campo>
            <p className="text-suave">Hora de Cuernavaca. Con al menos 4 horas de anticipación. Se le pregunta al cliente por WhatsApp solo si está conectado.</p>
          </Formulario>
        </Dialogo>
      )}
    </Tarjeta>
  );
}

/** El historial guarda claves internas; aquí se leen como en el resto de la app. */
function detalle(e: Evento) {
  if (e.tipo === "ETAPA") return e.detalle.replace(/^([A-Z_]+) → ([A-Z_]+)/, (_, a, b) => `${nombre(ETAPAS, a)} → ${nombre(ETAPAS, b)}`);
  if (e.tipo === "ASIGNADO") return e.detalle.replace(/^([A-Z_]+) · /, (_, n) => (n === "MANUAL" ? "Asignado a " : `Asignado por el reparto (${nombre(NIVELES, n).toLowerCase()}): `));
  return e.detalle.replace(/^Llegó por ([A-Z]+)/, (_, c) => `Llegó por ${nombre(CANALES, c)}`);
}
function Historial({ d }: { d: Detalle }) {
  const yo = useYo();
  const [solo, setSolo] = useState(false);
  const xs = d.historia.filter((e) => !solo || e.tipo === "NOTA").toReversed();
  return (
    <Tarjeta titulo="Notas e historial" accion={<Boton aria-pressed={solo} onClick={() => setSolo(!solo)}>{solo ? "Ver todo" : "Solo notas"}</Boton>}>
      {opera(yo) && (
        <Formulario boton="Guardar nota" tono="normal" className="mb-4 gap-3" alListo={(f) => f.reset()} alEnviar={(f) => api(`/leads/${d.lead.id}/notas`, "POST", { texto: valor(f, "texto") })}>
          <Campo etiqueta="Nota interna" ayuda="El cliente nunca la ve."><Area name="texto" rows={2} required maxLength={4000} /></Campo>
        </Formulario>
      )}
      {xs.length ? (
        <ul>{xs.map((e) => (
          <li key={e.id} className="border-t border-linea py-2.5">
            <p className="whitespace-pre-wrap break-words">{e.tipo === "NOTA" && <b className="text-oro">Nota: </b>}{detalle(e)}</p>
            <p className="text-sm text-suave">{cuando(e.en)} · {e.autor}</p>
          </li>
        ))}</ul>
      ) : <Vacio>{solo ? "No hay notas." : "Sin movimientos."}</Vacio>}
    </Tarjeta>
  );
}
