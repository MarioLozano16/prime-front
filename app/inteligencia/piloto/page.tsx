"use client";
import { useEffect, useRef, useState } from "react";
import { useYo } from "@/componentes/Sesion";
import { Area, Aviso, Boton, Datos, Dialogo, Etiqueta, Formulario, Interruptor, Orden, Pagina, Tarjeta, Vacio, valor } from "@/componentes/ui";
import { api } from "@/lib/api";
import { cuando, hora, legible, nombre, usd } from "@/lib/formato";
import { configura } from "@/lib/permisos";
import type { CasoPiloto, FilaPiloto, Piloto } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";

const MODOS = { APAGADO: "Apagado", OBSERVA: "Solo redacta", RESPONDE: "Contesta" };
const ESTADOS: Record<string, string> = { IA: "Atiende Centurionsito", ENTREGADO: "Entregada a un asesor", HUMANO: "Atiende una persona", PAUSA: "En pausa", BAJA: "Pidió no recibir mensajes" };
const ETAPAS: Record<string, string> = { RECIBIDO: "Recibido", ATENDIENDO_IA: "En atención", PERFILADO: "Ya se sabe qué busca", INTERES_CONFIRMADO: "Interés confirmado", PENDIENTE_ASIGNACION: "Por asignar en 21Online", ASIGNACION_EN_PROCESO: "Asignación en proceso", ASIGNADO_EN_21ONLINE: "Asignado en 21Online", NOTIFICACION_ENVIADA: "Aviso enviado", NOTIFICACION_CONFIRMADA: "Aviso confirmado", ATENCION_HUMANA: "Atiende una persona", ERROR_ASIGNACION: "No se pudo asignar" };
const POR_ASIGNAR = ["PENDIENTE_ASIGNACION", "ASIGNACION_EN_PROCESO", "ERROR_ASIGNACION"], POR_AVISAR = ["ASIGNADO_EN_21ONLINE", "NOTIFICACION_ENVIADA"];
const AUTORES: Record<string, string> = { CLIENTE: "Cliente", BOT: "Centurionsito", PERSONA: "Asesor", SISTEMA: "Mensaje automático", COMANDO: "Comando", DIAGNOSTICO: "Diagnóstico privado" };
const ESCENARIOS = { REAL: "Identidad real", NUEVO: "Cliente nuevo", EXISTENTE: "Cliente con asesor" };
const COMANDOS = ["/reiniciar", "/cliente_nuevo", "/cliente_existente", "/perfil", "/asignacion", "/resumen", "/estado", "/detener"];
const GRUPOS = { TODAS: "Todas", IA: "Las atiende el asistente", ENTREGADO: "Esperan a su asesora", HUMANO: "Con una persona", PAUSA: "En pausa" };
const VIAS: Record<string, string> = { borrador: "Borrador, no se envió", simulado: "Ensayo, no se envió" };
const orden = (ruta: string, cuerpo: unknown = {}) => api(`/piloto${ruta}`, "POST", cuerpo);

export default function PaginaPiloto() {
  const yo = useYo();
  return configura(yo) ? <Centro /> : <Pagina titulo="Asistente comercial"><Vacio>Solo Dirección puede ver esta pantalla.</Vacio></Pagina>;
}

function Centro() {
  const de = useDatos<Piloto>("/piloto"), [enciende, setEnciende] = useState(false), [abre, setAbre] = useState(false), { recargar } = de;
  useEffect(() => { const x = setInterval(() => { if (document.visibilityState === "visible") void recargar(); }, 4000); return () => clearInterval(x); }, [recargar]); // una conversación en curso se ve casi al momento
  return (
    <Pagina sobre="Inteligencia" titulo="Asistente comercial" nota="Centurionsito contesta en el WhatsApp institucional, conoce al cliente, le propone propiedades y lo deja listo para su asesora. Las asesoras siguen en 21Online como siempre."
      accion={de.datos && (de.datos.paro
        ? <Orden hace={() => orden("/paro", { paro: false })} disabled={de.datos.paroFijo} listo="Se quitó el paro; el piloto sigue apagado">Quitar paro de emergencia</Orden>
        : <Orden tono="peligro" icono="pause" hace={() => orden("/paro", { paro: true })} listo="Todo quedó detenido">Paro de emergencia</Orden>)}>
      <Datos de={de}>{(p) => <div className="flex flex-col gap-5">
        {p.paro && <Aviso>El paro de emergencia está puesto{p.paroFijo ? " en Render (ZERNIO_EMERGENCY_STOP)" : ""}: no se lee ni se contesta nada.</Aviso>}
        {p.error && <Aviso>{p.error}</Aviso>}
        {p.alcance === "TODOS" && <Conversaciones />}
        <Caso titulo="Prueba aislada" c={p.ensayo} vacio="Escriba como cliente para ver qué contestaría. Usa la IA y el inventario reales, y nada sale de Salvia."
          accion={<Orden hace={() => orden("/ensayo")} disabled={p.paro}>Empezar de nuevo</Orden>}
          pie={p.ensayo && <>
            <div className="row mt-4 flex-wrap" role="group" aria-label="Comandos de prueba">{COMANDOS.map((x) => <Orden key={x} hace={() => orden("/ensayo/mensajes", { texto: x, persona: false })} disabled={p.paro}>{x}</Orden>)}</div>
            <Formulario className="mt-4" boton="Enviar" alEnviar={(f) => orden("/ensayo/mensajes", { texto: valor(f, "texto"), persona: f.get("persona") === "on" })} alListo={(f) => f.reset()}>
            <Area name="texto" required maxLength={3000} aria-label="Mensaje de prueba" placeholder="Busco casa en Palmira, hasta 4 millones" />
            <Interruptor name="persona">Escribir como asesor, para ver que Centurionsito se calla</Interruptor>
            </Formulario>
          </>} />
        <div className="grid gap-5 lg:grid-cols-2">
          <Tarjeta titulo="Estado" accion={<Etiqueta tono={p.modo === "RESPONDE" ? "bien" : "normal"}>{MODOS[p.modo]}</Etiqueta>}>
            <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 text-sm">
              <dt className="muted">A quién atiende</dt><dd>{p.alcance === "TODOS" ? "A todos los clientes" : "Solo al teléfono de prueba"}</dd>
              <dt className="muted">Teléfono de prueba</dt><dd>{p.telefono ? `Termina en ${p.telefono}` : "Sin configurar"}</dd>
              <dt className="muted">Zernio</dt><dd>{p.faltan.length ? "Sin conectar" : p.error ? "Con error" : "Configurado"}</dd>
              <dt className="muted">Envío</dt><dd>{p.envia ? "Permitido" : "Bloqueado en Render"}</dd>
              <dt className="muted">Inventario</dt><dd>{p.inventario.activas} propiedades activas{p.inventario.actualizado && `, al ${cuando(p.inventario.actualizado)}`}</dd>
              <dt className="muted">IA del piloto hoy</dt><dd>{usd(p.consumoHoy)}</dd>
            </dl>
            {p.faltan.length > 0 && <p className="mt-4 text-sm">Falta en Render: <span className="break-words">{p.faltan.join(", ")}</span></p>}
            <div className="row mt-5 flex-wrap">
              {p.modo !== "RESPONDE" && <Boton tono="principal" disabled={p.paro || !p.envia || p.faltan.length > 0} onClick={() => setEnciende(true)}>Encender respuestas</Boton>}
              {p.modo !== "OBSERVA" && <Orden hace={() => orden("/modo", { modo: "OBSERVA" })} disabled={p.paro || p.faltan.length > 0}>Solo redactar</Orden>}
              {p.modo !== "APAGADO" && <Orden hace={() => orden("/modo", { modo: "APAGADO" })}>Apagar</Orden>}
              {p.alcance === "TODOS" ? <Orden hace={() => orden("/alcance", { alcance: "PILOTO" })} disabled={p.paro} listo="Volvió a atender solo al teléfono de prueba">Dejar solo la prueba</Orden> : <Boton disabled={p.paro || p.faltan.length > 0} onClick={() => setAbre(true)}>Abrir a todos los clientes</Boton>}
            </div>
          </Tarjeta>
          <Tarjeta titulo="Movimientos"><Eventos xs={p.eventos} /></Tarjeta>
        </div>
        <Caso titulo="Conversación del piloto" c={p.caso} vacio="Aún no se ha iniciado una prueba real."
          accion={<Orden hace={() => orden("/iniciar")} disabled={p.modo === "APAGADO"} listo="Prueba lista: ya puede escribir desde el teléfono autorizado">Iniciar prueba limpia</Orden>} />
        {enciende && <Dialogo titulo="Encender respuestas" alCerrar={() => setEnciende(false)}>
          <p>{p.alcance === "TODOS" ? "Centurionsito contestará desde el número institucional a todos los clientes que escriban a partir de ahora." : `Centurionsito contestará desde el número institucional, únicamente al teléfono que termina en ${p.telefono}. Nadie más recibe mensajes.`}</p>
          <Formulario className="mt-4" boton="Encender" alEnviar={() => orden("/modo", { modo: "RESPONDE" })} alListo={() => setEnciende(false)} />
        </Dialogo>}
        {abre && <Dialogo titulo="Abrir a todos los clientes" alCerrar={() => setAbre(false)}>
          <p>{p.modo === "RESPONDE" ? "Centurionsito contestará a todos los clientes que escriban al WhatsApp institucional a partir de ahora." : "Con «Solo redactar» verá qué contestaría a cada cliente, sin enviar nada."}</p>
          <p className="muted mt-3 text-sm">No entra donde ya escribió una persona, no contesta lo atrasado y se calla en cuanto conteste una asesora.</p>
          <Formulario className="mt-4" boton="Abrir a todos" alEnviar={() => orden("/alcance", { alcance: "TODOS" })} alListo={() => setAbre(false)} />
        </Dialogo>}
      </div>}</Datos>
    </Pagina>
  );
}

function Conversaciones() {
  const de = useDatos<FilaPiloto[]>("/piloto/casos"), [grupo, setGrupo] = useState<keyof typeof GRUPOS>("TODAS"), [id, setId] = useState<number | null>(null), { recargar } = de;
  useEffect(() => { const x = setInterval(() => { if (document.visibilityState === "visible") void recargar(); }, 8000); return () => clearInterval(x); }, [recargar]);
  return (
    <Tarjeta titulo="Conversaciones">
      <Datos de={de}>{(xs) => <>
        <div className="row mb-4 flex-wrap" role="group" aria-label="Filtrar conversaciones">{(Object.keys(GRUPOS) as (keyof typeof GRUPOS)[]).map((g) => <Boton key={g} tono={g === grupo ? "principal" : undefined} aria-pressed={g === grupo} onClick={() => setGrupo(g)}>{GRUPOS[g]} ({g === "TODAS" ? xs.length : xs.filter((x) => x.estado === g).length})</Boton>)}</div>
        {xs.some((x) => grupo === "TODAS" || x.estado === grupo) ? <ul className="flex max-h-[32rem] flex-col gap-2 overflow-y-auto">{xs.filter((x) => grupo === "TODAS" || x.estado === grupo).map((x) => <li key={x.id}>
          <button type="button" className="panel w-full p-3 text-left text-sm" onClick={() => setId(x.id)}>
            <span className="flex flex-wrap items-center gap-2"><strong>{x.quien ?? `Termina en ${x.telefono.slice(-4)}`}</strong><Etiqueta tono={x.estado === "IA" ? "bien" : x.estado === "HUMANO" ? "normal" : "aviso"}>{nombre(ESTADOS, x.estado)}</Etiqueta>{x.estado === "IA" && <Etiqueta>{nombre(ETAPAS, x.etapa)}</Etiqueta>}{x.cita && <Etiqueta tono="aviso">Pidió visita</Etiqueta>}{x.en && <time className="muted ml-auto" dateTime={x.en}>{cuando(x.en)}</time>}</span>
            {x.ultimo && <span className="mt-1 line-clamp-2 block break-words">{nombre(AUTORES, x.autor ?? "")}: {x.ultimo}</span>}
            <span className="muted mt-1 block">{x.en21 ? `En 21Online la tiene ${x.en21}` : "En 21Online todavía no consta quién la tiene"}{x.motivo && x.estado !== "IA" ? `. ${x.motivo}` : ""}</span>
          </button>
        </li>)}</ul> : <Vacio>No hay conversaciones aquí.</Vacio>}
      </>}</Datos>
      {id !== null && <Dialogo titulo="Conversación" alCerrar={() => setId(null)}><Una id={id} /></Dialogo>}
    </Tarjeta>
  );
}
function Una({ id }: { id: number }) {
  const de = useDatos<CasoPiloto>(`/piloto/casos/${id}`);
  return <Datos de={de}>{(c) => <Caso titulo={c.quien ?? "Cliente"} c={c} vacio="" accion={null} />}</Datos>;
}
const Eventos = ({ xs }: { xs: Piloto["eventos"] }) => xs.length
  ? <ul className="flex max-h-72 flex-col gap-2 overflow-y-auto text-sm">{xs.map((e, i) => <li key={`${e.en}${i}`}><time className="muted mr-2 tabular-nums" dateTime={e.en}>{cuando(e.en)}</time>{e.detalle}</li>)}</ul>
  : <Vacio>Sin movimientos.</Vacio>;
const clave = (t: string) => t.match(/\nClave ([\w-]+)\./)?.[1];
const segundos = (n: number | null) => (n === null ? "Sin respuesta" : n < 120 ? `${n} s` : `${Math.round(n / 60)} min`);
const texto = (v: unknown): string => Array.isArray(v) ? v.join(", ") : v && typeof v === "object" ? Object.entries(v).map(([k, x]) => `${legible(k)}: ${texto(x)}`).join("; ") : typeof v === "boolean" ? (v ? "Sí" : "No") : typeof v === "number" ? v.toLocaleString("es-MX") : String(v);

function Caso({ titulo, c, vacio, accion, pie }: { titulo: string; c: CasoPiloto | null; vacio: string; accion: React.ReactNode; pie?: React.ReactNode }) {
  const lista = useRef<HTMLOListElement>(null), ultimo = c?.mensajes.at(-1)?.id;
  useEffect(() => { lista.current?.scrollTo({ top: lista.current.scrollHeight }); }, [ultimo]);
  if (!c) return <Tarjeta titulo={titulo} accion={accion}><Vacio>{vacio}</Vacio></Tarjeta>;
  const datos = Object.entries(c.perfil).filter(([, v]) => v !== null && texto(v) !== "");
  return (
    <Tarjeta titulo={titulo} accion={<div className="row flex-wrap">
      {c.estado === "IA" || c.estado === "ENTREGADO" ? <Orden hace={() => orden(`/casos/${c.id}/pausar`)}>Pausar</Orden> : c.estado !== "BAJA" && <Orden hace={() => orden(`/casos/${c.id}/reanudar`)}>Devolver a Centurionsito</Orden>}{accion}
    </div>}>
      <p className="mb-4 flex flex-wrap items-center gap-2 text-sm"><Etiqueta tono={c.estado === "IA" ? "bien" : "aviso"}>{nombre(ESTADOS, c.estado)}</Etiqueta>{c.escenario && <Etiqueta>{ESCENARIOS[c.escenario]}</Etiqueta>}{c.motivo && <span className="muted">{c.motivo}</span>}{(c.pensando || c.porSalir > 0) && <span role="status">Preparando respuesta…</span>}</p>
      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <div className="min-w-0">
          <ol ref={lista} aria-label={`Mensajes: ${titulo}`} className="flex max-h-[34rem] flex-col gap-3 overflow-y-auto pr-2">
            {c.mensajes.map((m) => <li key={m.id} className={`max-w-[85%] ${m.autor === "CLIENTE" || m.autor === "COMANDO" ? "self-start" : "self-end"}`}>
              <small className="muted">{AUTORES[m.autor]}, {hora(m.en)}{m.via && VIAS[m.via] ? `. ${VIAS[m.via]}` : ""}{m.entrega === "failed" ? ". No llegó" : ""}</small>
              <p className="panel mt-1 whitespace-pre-wrap break-words p-3 text-sm">{m.texto}</p>
              {m.autor === "PERSONA" && c.id && <Orden hace={() => orden(`/casos/${c.id}/mensajes/${m.id}/automatico`)}>Fue automático</Orden>}
              {m.tipo === "IMAGEN" && m.url && <img src={m.url} alt={m.texto} className="mt-1 max-h-64 rounded" loading="lazy" />}
              {m.tipo === "FICHA" && clave(m.texto) && <a className="mt-1 inline-block text-sm underline" href={`/api/v1/piloto/fichas/${clave(m.texto)}`} target="_blank" rel="noreferrer">Ver ficha en PDF</a>}
            </li>)}
          </ol>
          {!c.mensajes.length && <Vacio>Todavía no hay mensajes.</Vacio>}
          {pie}
        </div>
        <div className="flex min-w-0 flex-col gap-5 text-sm">
          <section><h3 className="mb-2">Lo que sabe del cliente</h3>{datos.length ? <dl className="flex flex-col gap-1">{datos.map(([k, v]) => <div key={k} className="break-words"><dt className="muted inline">{legible(k)}: </dt><dd className="inline">{texto(v)}</dd></div>)}</dl> : <p className="muted">Todavía nada.</p>}</section>
          {c.opciones.length > 0 && <section><h3 className="mb-2">Propiedades enviadas</h3><ul className="flex flex-col gap-1">{c.opciones.map((o) => <li key={o.numero}>{o.numero}. {o.titulo} ({o.clave}){o.estado !== "MOSTRADA" && <> <Etiqueta tono={o.estado === "FAVORITA" ? "bien" : "normal"}>{o.estado === "FAVORITA" ? "Le gustó" : "Descartada"}</Etiqueta></>}{o.motivo && <span className="muted"> {o.motivo}</span>}</li>)}</ul></section>}
          {c.cita && <section><h3 className="mb-2">Cita solicitada</h3><p>{c.cita.estado === "CANCELADA" ? "Cancelada por el cliente" : "Sin confirmar"}. {legible(c.cita.lugar)}{c.cita.claves?.length ? ` ${c.cita.claves.join(", ")}` : ""}{c.cita.cuando ? `, ${c.cita.cuando}` : ""}</p></section>}
          {c.entrega && <section><h3 className="mb-2">Entrega en 21Online</h3>
            <p><Etiqueta tono={c.entrega.estado === "ERROR_ASIGNACION" ? "aviso" : c.entrega.asignado_en ? "bien" : "normal"}>{nombre(ETAPAS, c.entrega.estado)}</Etiqueta> {c.entrega.quien}</p>
            <p className="muted mt-1">{c.entrega.motivo}{c.entrega.detalle && `. ${c.entrega.detalle}`}</p>
            {(!!c.entrega.avisos || !!c.entrega.relevos) && <p className="muted mt-1">Recordatorios enviados: {c.entrega.avisos ?? 0}. Relevos: {c.entrega.relevos ?? 0}.</p>}
            <details className="mt-2"><summary>Nota para el expediente</summary><p className="mt-2 whitespace-pre-wrap break-words">{c.entrega.nota}</p></details>
            <div className="row mt-3 flex-wrap">
              {POR_ASIGNAR.includes(c.entrega.estado) && <Orden hace={() => orden(`/entregas/${c.entrega!.id}/comprobar`, { estado: "ASIGNADO_EN_21ONLINE" })}>Ya lo vi asignado en 21Online</Orden>}
              {POR_AVISAR.includes(c.entrega.estado) && <Orden hace={() => orden(`/entregas/${c.entrega!.id}/comprobar`, { estado: "NOTIFICACION_CONFIRMADA" })}>La asesora confirmó el aviso</Orden>}
            </div>
          </section>}
          {!c.entrega && c.etapa && <section><h3 className="mb-2">Etapa</h3><p>{nombre(ETAPAS, c.etapa)}</p></section>}
          {c.resumen && !c.entrega && <section><h3 className="mb-2">Resumen interno</h3><p className="whitespace-pre-wrap break-words">{c.resumen}</p></section>}
          <section><h3 className="mb-2">Primera respuesta</h3><p>Centurionsito: {segundos(c.tiempos.ia)}. Asesor: {segundos(c.tiempos.persona)}.</p></section>
          <section><h3 className="mb-2">Movimientos</h3><Eventos xs={c.eventos} /></section>
        </div>
      </div>
    </Tarjeta>
  );
}
