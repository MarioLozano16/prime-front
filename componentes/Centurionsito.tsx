"use client";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { cuando, hora, legible, nombre } from "@/lib/formato";
import { configura } from "@/lib/permisos";
import type { CasoPiloto, FichasAsesores, FilaPiloto, Piloto } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";
import { useYo } from "./Sesion";
import { Boton, Datos, Dialogo, Etiqueta, Orden, Tarjeta, Vacio } from "./ui";

/** Las conversaciones de Centurionsito. Dirección ve y ordena todo; un asesor solo lee las suyas. */
const ESTADOS: Record<string, string> = { IA: "Atiende Centurionsito", ENTREGADO: "Entregada a un asesor", HUMANO: "Atiende una persona", PAUSA: "En pausa", BAJA: "Pidió no recibir mensajes" };
const ETAPAS: Record<string, string> = { RECIBIDO: "Recibido", ATENDIENDO_IA: "En atención", PERFILADO: "Ya se sabe qué busca", INTERES_CONFIRMADO: "Interés confirmado", PENDIENTE_ASIGNACION: "Por asignar en 21Online", ASIGNACION_EN_PROCESO: "Asignación en proceso", ASIGNADO_EN_21ONLINE: "Asignado en 21Online", NOTIFICACION_ENVIADA: "Aviso enviado", NOTIFICACION_CONFIRMADA: "Aviso confirmado", ATENCION_HUMANA: "Atiende una persona", ERROR_ASIGNACION: "No se pudo asignar" };
/** El paso exacto de la entrega. El plazo solo corre en ESPERANDO_RESPUESTA. */
const FASES: Record<string, string> = { ...ETAPAS, ASESOR_DETERMINADO: "Se comprueba en 21Online", ASIGNACION_PENDIENTE: "Falta asignarlo en 21Online", ESPERANDO_RESPUESTA: "Lo tiene su asesora; corre el plazo", REASIGNACION_PENDIENTE: "Falta pasarlo a otra persona en 21Online", EXCEPCION_DIRECCION: "Lo decide Dirección" };
const POR_ASIGNAR = ["PENDIENTE_ASIGNACION", "ASIGNACION_EN_PROCESO", "ERROR_ASIGNACION"], POR_AVISAR = ["ASIGNADO_EN_21ONLINE", "NOTIFICACION_ENVIADA"];
const AUTORES: Record<string, string> = { CLIENTE: "Cliente", BOT: "Centurionsito", PERSONA: "Asesor", SISTEMA: "Mensaje automático", COMANDO: "Comando", DIAGNOSTICO: "Diagnóstico privado" };
const ESCENARIOS = { REAL: "Identidad real", NUEVO: "Cliente nuevo", EXISTENTE: "Cliente con asesor" };
const GRUPOS = { TODAS: "Todas", IA: "Las atiende el asistente", ENTREGADO: "Esperan a su asesora", HUMANO: "Con una persona", PAUSA: "En pausa", PASO: "Falta un paso a mano", DISTINTA: "No coinciden con 21Online" };
const cae = (x: FilaPiloto, g: keyof typeof GRUPOS) => g === "TODAS" || (g === "PASO" ? !!x.paso : g === "DISTINTA" ? x.coincide === false : x.estado === g);
const NOTAS = { ENVIADA: "Guardada", RECHAZADA: "No se guardó", ENVIANDO: "Sin confirmar" };
const VIAS: Record<string, string> = { borrador: "Borrador, no se envió", simulado: "Ensayo, no se envió" };
export const orden = (ruta: string, cuerpo: unknown = {}) => api(`/piloto${ruta}`, "POST", cuerpo);

export function Conversaciones() {
  const dirige = configura(useYo()), de = useDatos<FilaPiloto[]>("/piloto/casos"), [grupo, setGrupo] = useState<keyof typeof GRUPOS>("TODAS"), [id, setId] = useState<number | null>(null), { recargar } = de;
  useEffect(() => { const x = setInterval(() => { if (document.visibilityState === "visible") void recargar(); }, 8000); return () => clearInterval(x); }, [recargar]);
  return (
    <Tarjeta titulo={dirige ? "Conversaciones" : "Sus prospectos de WhatsApp"}>
      <Datos de={de}>{(xs) => <>
        <div className="row mb-4 flex-wrap" role="group" aria-label="Filtrar conversaciones">{(Object.keys(GRUPOS) as (keyof typeof GRUPOS)[]).map((g) => <Boton key={g} tono={g === grupo ? "principal" : undefined} aria-pressed={g === grupo} onClick={() => setGrupo(g)}>{GRUPOS[g]} ({xs.filter((x) => cae(x, g)).length})</Boton>)}</div>
        {xs.some((x) => cae(x, grupo)) ? <ul className="flex max-h-[32rem] flex-col gap-2 overflow-y-auto">{xs.filter((x) => cae(x, grupo)).map((x) => <li key={x.id}>
          <button type="button" className="panel w-full p-3 text-left text-sm" onClick={() => setId(x.id)}>
            <span className="flex flex-wrap items-center gap-2"><strong>{x.quien ?? `Termina en ${x.telefono.slice(-4)}`}</strong><Etiqueta tono={x.estado === "IA" ? "bien" : x.estado === "HUMANO" ? "normal" : "aviso"}>{nombre(ESTADOS, x.estado)}</Etiqueta>{(x.estado === "IA" || x.estado === "ENTREGADO") && <Etiqueta>{nombre(FASES, x.fase ?? x.etapa)}</Etiqueta>}{x.nuevo && <Etiqueta tono="alerta">Nuevo</Etiqueta>}{x.cita && <Etiqueta tono="aviso">Pidió visita</Etiqueta>}{x.paso && <Etiqueta tono="alerta">Asignar a mano en 21Online</Etiqueta>}{x.vencido && <Etiqueta tono="alerta">Venció su plazo</Etiqueta>}{x.en && <time className="muted ml-auto" dateTime={x.en}>{cuando(x.en)}</time>}</span>
            {x.ultimo && <span className="mt-1 line-clamp-2 block break-words">{nombre(AUTORES, x.autor ?? "")}: {x.ultimo}</span>}
            <span className="muted mt-1 block">{x.asignado && `Le toca a ${x.asignado}${x.turno ? ` y la tiene desde ${cuando(x.turno)}` : ""}. `}{x.en21 ? `En 21Online la tiene ${x.en21}` : "En 21Online todavía no consta quién la tiene"}{x.motivo && x.estado !== "IA" ? `. ${x.motivo}` : ""}</span>
          </button>
        </li>)}</ul> : <Vacio>No hay conversaciones aquí.</Vacio>}
      </>}</Datos>
      {id !== null && <Dialogo titulo="Conversación" alCerrar={() => { setId(null); void recargar(); }}><Una id={id} /></Dialogo>}
    </Tarjeta>
  );
}
function Una({ id }: { id: number }) {
  const de = useDatos<CasoPiloto>(`/piloto/casos/${id}`);
  return <Datos de={de}>{(c) => <Caso titulo={c.quien ?? "Cliente"} c={c} vacio="" accion={null} />}</Datos>;
}
const TIPOS = { ASIGNACION: "Asignación", REASIGNACION: "Relevo de guardia", ACTUALIZACION: "Cambio importante", PARCIAL: "Perfil incompleto, ya lo atendía", COORDINAR: "Aviso a quien captó otra propiedad" };
const ENVIOS: Record<string, [string, "normal" | "aviso" | "alerta" | "bien"]> = { SIN_ENVIAR: ["No ha salido", "alerta"], PENDIENTE: ["Pendiente", "normal"], REINTENTO: ["Reintento pendiente", "aviso"], ENVIANDO: ["Enviando", "normal"], ENVIADA: ["Enviada, sin confirmar", "normal"], ENTREGADA: ["Entregada", "bien"], LEIDA: ["Leída", "bien"], ERROR: ["Error", "alerta"], CANCELADA: ["Cancelada", "aviso"] };
/** Lo que se le mandó a cada asesor por el número interno. «Entregada» solo cuando WhatsApp lo confirma. */
export function Fichas() {
  const de = useDatos<FichasAsesores>("/piloto/avisos"), { recargar } = de, [apagando, setApagando] = useState(false);
  useEffect(() => { const x = setInterval(() => { if (document.visibilityState === "visible") void recargar(); }, 10000); return () => clearInterval(x); }, [recargar]);
  const prende = (si: boolean) => async () => { await orden("/avisos", { solas: si }); setApagando(false); await recargar(); };
  return (
    <Tarjeta titulo="Fichas a los asesores" accion={de.datos && (de.datos.desde ? <Boton onClick={() => setApagando(true)}>Apagar</Boton> : <Orden tono="principal" disabled={!!de.datos.falta} hace={prende(true)}>Encender fichas</Orden>)}>
      <Datos de={de}>{(x) => <>
        <p className="mb-3 text-sm"><Etiqueta tono={x.desde ? "bien" : "normal"}>{x.desde ? "Encendidas" : "Apagadas"}</Etiqueta> {x.numero ? `Salen del número interno que termina en ${x.numero.slice(-4)}.` : "Meta todavía no confirma el número interno."} Cada asesor recibe la suya cuando 21Online ya le muestra el prospecto.</p>
        {x.falta && <p className="nota mb-3">{x.falta}</p>}
        {Object.entries(x.plantillas).some(([k, e]) => k.startsWith("ficha") && !k.endsWith("_v2") && e !== "APPROVED") && <p className="nota mb-3">Meta todavía revisa la plantilla. Mientras tanto solo llegan a quien le escribió al número interno en las últimas 24 horas.</p>}
        {Object.entries(x.plantillas).some(([k, e]) => k.endsWith("_v2") && e !== "APPROVED") && <p className="nota mb-3">Meta todavía revisa la ficha con los botones «Acepto el lead» y «No disponible». Mientras tanto aparecen al tocar «Ver ficha completa».</p>}
        {x.filas.length ? <ul className="flex max-h-[32rem] flex-col gap-2 overflow-y-auto text-sm">{x.filas.map((f) => <li key={f.id} className="panel p-3">
          <div className="flex flex-wrap items-center gap-2"><strong>{f.prospecto ?? "Cliente"}</strong> para {f.asesor ?? "Dirección"}{f.telefono && `, termina en ${f.telefono.slice(-4)}`} <Etiqueta tono={ENVIOS[f.estado]?.[1]}>{ENVIOS[f.estado]?.[0] ?? f.estado}</Etiqueta><Etiqueta>{TIPOS[f.tipo]}{f.reenvio > 0 && ", repetida"}</Etiqueta><time className="muted ml-auto" dateTime={f.en}>{cuando(f.en)}</time></div>
          {f.error && <p className="mt-1">{f.error}</p>}
          <p className="muted mt-1">{f.en21 ? `En 21Online la tiene ${f.en21}` : "En 21Online no consta quién la tiene"}. {f.respondio ? `Contestó una persona a los ${segundos(Math.round((Date.parse(f.respondio) - Date.parse(f.en)) / 1000))}` : "Todavía no contesta una persona"}. {nombre(ESTADOS, f.seguimiento)}. {f.completa_en ? "Recibió la ficha completa" : "No ha abierto la ficha completa"}. Intentos: {f.intentos ?? 0}.</p>
          <details className="mt-1"><summary>Identificador</summary><p className="break-all">{f.wa_id ?? "Sin identificador de WhatsApp"}. La mandó {f.quien}.</p></details>
          <div className="mt-2"><Orden className="small" disabled={!x.desde} listo="La ficha va en camino" hace={async () => { await orden(`/casos/${f.caso_id}/ficha`); await recargar(); }}>Reenviar</Orden></div>
        </li>)}</ul> : <Vacio>Todavía no se manda ninguna.</Vacio>}
      </>}</Datos>
      {apagando && <Dialogo titulo="Apagar las fichas" alCerrar={() => setApagando(false)}><p>Los asesores dejarán de recibir sus prospectos por WhatsApp. La atención a clientes no cambia.</p><div className="mt-4"><Orden tono="peligro" hace={prende(false)}>Apagar fichas</Orden></div></Dialogo>}
    </Tarjeta>
  );
}
export const Eventos = ({ xs }: { xs: Piloto["eventos"] }) => xs.length
  ? <ul className="flex max-h-72 flex-col gap-2 overflow-y-auto text-sm">{xs.map((e, i) => <li key={`${e.en}${i}`}><time className="muted mr-2 tabular-nums" dateTime={e.en}>{cuando(e.en)}</time>{e.detalle}</li>)}</ul>
  : <Vacio>Sin movimientos.</Vacio>;
const clave = (t: string) => t.match(/\nClave ([\w-]+)\./)?.[1];
const segundos = (n: number | null) => (n === null ? "Sin respuesta" : n < 120 ? `${n} s` : `${Math.round(n / 60)} min`);
const texto = (v: unknown): string => Array.isArray(v) ? v.join(", ") : v && typeof v === "object" ? Object.entries(v).map(([k, x]) => `${legible(k)}: ${texto(x)}`).join("; ") : typeof v === "boolean" ? (v ? "Sí" : "No") : typeof v === "number" ? v.toLocaleString("es-MX") : String(v);

export function Caso({ titulo, c, vacio, accion, pie }: { titulo: string; c: CasoPiloto | null; vacio: string; accion: React.ReactNode; pie?: React.ReactNode }) {
  const dirige = configura(useYo()), lista = useRef<HTMLOListElement>(null), ultimo = c?.mensajes.at(-1)?.id;
  useEffect(() => { lista.current?.scrollTo({ top: lista.current.scrollHeight }); }, [ultimo]);
  if (!c) return <Tarjeta titulo={titulo} accion={accion}><Vacio>{vacio}</Vacio></Tarjeta>;
  const datos = Object.entries(c.perfil).filter(([, v]) => v !== null && texto(v) !== "");
  return (
    <Tarjeta titulo={titulo} accion={<div className="row flex-wrap">
      {dirige && (c.estado === "IA" || c.estado === "ENTREGADO" ? <Orden hace={() => orden(`/casos/${c.id}/pausar`)}>Pausar</Orden> : c.estado !== "BAJA" && <Orden hace={() => orden(`/casos/${c.id}/reanudar`)}>Devolver a Centurionsito</Orden>)}{accion}
    </div>}>
      <p className="mb-4 flex flex-wrap items-center gap-2 text-sm"><Etiqueta tono={c.estado === "IA" ? "bien" : "aviso"}>{nombre(ESTADOS, c.estado)}</Etiqueta>{c.escenario && <Etiqueta>{ESCENARIOS[c.escenario]}</Etiqueta>}{c.motivo && <span className="muted">{c.motivo}</span>}{(c.pensando || c.porSalir > 0) && <span role="status">Preparando respuesta…</span>}</p>
      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <div className="min-w-0">
          <ol ref={lista} aria-label={`Mensajes: ${titulo}`} className="flex max-h-[34rem] flex-col gap-3 overflow-y-auto pr-2">
            {c.mensajes.map((m) => <li key={m.id} className={`max-w-[85%] ${m.autor === "CLIENTE" || m.autor === "COMANDO" ? "self-start" : "self-end"}`}>
              <small className="muted">{AUTORES[m.autor]}, {hora(m.en)}{m.via && VIAS[m.via] ? `. ${VIAS[m.via]}` : ""}{m.entrega === "failed" ? ". No llegó" : ""}</small>
              <p className="panel mt-1 whitespace-pre-wrap break-words p-3 text-sm">{m.texto}</p>
              {dirige && m.autor === "PERSONA" && <Orden hace={() => orden(`/casos/${c.id}/mensajes/${m.id}/automatico`)}>Fue automático</Orden>}
              {m.tipo === "IMAGEN" && m.url && <img src={m.url} alt={m.texto} className="mt-1 max-h-64 rounded" loading="lazy" />}
              {m.tipo === "FICHA" && clave(m.texto) && <a className="mt-1 inline-block text-sm underline" href={`/api/v1/piloto/fichas/${clave(m.texto)}`} target="_blank" rel="noreferrer">Ver ficha en PDF</a>}
            </li>)}
          </ol>
          {!c.mensajes.length && <Vacio>Todavía no hay mensajes.</Vacio>}
          {pie}
        </div>
        <div className="flex min-w-0 flex-col gap-5 text-sm">
          {c.telefono && <section><h3 className="mb-2">Contacto</h3><p><a className="underline" href={`tel:+${c.telefono}`}>+{c.telefono}</a></p><p className="muted mt-1">{c.en21 ? `En 21Online la tiene ${c.en21}.` : "En 21Online todavía no consta quién la tiene."}{c.coincide === false && ` Le toca a ${c.asignado}: hay que asignarla allá a mano.`}</p></section>}
          {c.nota && <section><h3 className="mb-2">Resumen comercial</h3><p className="whitespace-pre-wrap break-words">{c.nota}</p><p className="muted mt-1">Es interno: no se le envía al cliente.</p>
            {c.notas21?.map((n) => <p key={n.id} className="mt-1"><Etiqueta tono={n.estado === "ENVIADA" ? "bien" : "aviso"}>{NOTAS[n.estado]}</Etiqueta> Nota {n.parte} en 21Online, {cuando(n.en)}{n.detalle && `. ${n.detalle}`}</p>)}
            {dirige && <div className="row mt-3 flex-wrap"><Orden listo="Resumen copiado" hace={() => navigator.clipboard.writeText(c.nota!)}>Copiar resumen</Orden><Orden listo="Guardado en el historial del prospecto" hace={() => orden(`/casos/${c.id}/nota`)}>Guardar como nota en 21Online</Orden>{c.entrega && <Orden listo="La ficha va en camino" hace={() => orden(`/casos/${c.id}/ficha`)}>Mandar ficha al asesor</Orden>}</div>}</section>}
          <section><h3 className="mb-2">Lo que sabe del cliente</h3>{datos.length ? <dl className="flex flex-col gap-1">{datos.map(([k, v]) => <div key={k} className="break-words"><dt className="muted inline">{legible(k)}: </dt><dd className="inline">{texto(v)}</dd></div>)}</dl> : <p className="muted">Todavía nada.</p>}</section>
          {c.opciones.length > 0 && <section><h3 className="mb-2">Propiedades enviadas</h3><ul className="flex flex-col gap-1">{c.opciones.map((o) => <li key={o.numero}>{o.numero}. {o.titulo} ({o.clave}){o.estado !== "MOSTRADA" && <> <Etiqueta tono={o.estado === "FAVORITA" ? "bien" : "normal"}>{o.estado === "FAVORITA" ? "Le gustó" : "Descartada"}</Etiqueta></>}{o.motivo && <span className="muted"> {o.motivo}</span>}</li>)}</ul></section>}
          {c.cita && <section><h3 className="mb-2">Cita solicitada</h3><p>{c.cita.estado === "CANCELADA" ? "Cancelada por el cliente" : "Sin confirmar"}. {legible(c.cita.lugar)}{c.cita.claves?.length ? ` ${c.cita.claves.join(", ")}` : ""}{c.cita.cuando ? `, ${c.cita.cuando}` : ""}</p></section>}
          {c.entrega && <section><h3 className="mb-2">Entrega en 21Online</h3>
            <p><Etiqueta tono={c.entrega.estado === "ERROR_ASIGNACION" ? "aviso" : c.entrega.asignado_en ? "bien" : "normal"}>{nombre(FASES, c.fase ?? c.entrega.estado)}</Etiqueta> {c.entrega.quien}</p>
            <p className="muted mt-1">{c.entrega.motivo}{c.entrega.detalle && `. ${c.entrega.detalle}`}</p>
            {!!c.entrega.relevos && <p className="muted mt-1">Relevos: {c.entrega.relevos}.</p>}
            {!c.nota && <details className="mt-2"><summary>Nota para el expediente</summary><p className="mt-2 whitespace-pre-wrap break-words">{c.entrega.nota}</p></details>}
            <div className="row mt-3 flex-wrap">
              {dirige && POR_ASIGNAR.includes(c.entrega.estado) && <Orden hace={() => orden(`/entregas/${c.entrega!.id}/comprobar`, { estado: "ASIGNADO_EN_21ONLINE" })}>Ya lo vi asignado en 21Online</Orden>}
              {dirige && POR_AVISAR.includes(c.entrega.estado) && <Orden hace={() => orden(`/entregas/${c.entrega!.id}/comprobar`, { estado: "NOTIFICACION_CONFIRMADA" })}>La asesora confirmó el aviso</Orden>}
            </div>
          </section>}
          {!c.entrega && c.etapa && <section><h3 className="mb-2">Etapa</h3><p>{nombre(ETAPAS, c.etapa)}</p></section>}
          {c.resumen && !c.entrega && !c.nota && <section><h3 className="mb-2">Resumen interno</h3><p className="whitespace-pre-wrap break-words">{c.resumen}</p></section>}
          <section><h3 className="mb-2">Primera respuesta</h3><p>Centurionsito: {segundos(c.tiempos.ia)}. Asesor: {segundos(c.tiempos.persona)}.</p></section>
          {c.eventos && <section><h3 className="mb-2">Movimientos</h3><Eventos xs={c.eventos} /></section>}
        </div>
      </div>
    </Tarjeta>
  );
}
