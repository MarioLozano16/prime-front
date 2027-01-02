"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { QueHizo, Resumen, Seguimientos } from "@/componentes/Agente";
import { Dinero } from "@/componentes/Cliente";
import { Icono } from "@/componentes/Icono";
import { PausaGlobal } from "@/componentes/PausaGlobal";
import { useYo } from "@/componentes/Sesion";
import { Aviso, Boton, Circulo, claseBoton, Datos, Dialogo, Etiqueta, Formulario, Lista, Orden, Pagina, Vacio } from "@/componentes/ui";
import { api } from "@/lib/api";
import { estadoAgente, ETAPAS, nombre, queda, REPARTO, TIPOS } from "@/lib/formato";
import { configura } from "@/lib/permisos";
import type { AgenteEstado, AgenteLead, Ajuste, Detalle, Fila, Pruebas } from "@/lib/tipos";
import { useAccion, useDatos } from "@/lib/usar";
import { avisar } from "@/lib/vivo";

const CRITERIOS = [["messages-square", "Preguntar solo los datos que faltan."], ["house", "Consultar el inventario antes de ofrecer opciones."], ["users-round", "Respetar al asesor que ya atiende al cliente."], ["circle-pause", "Guardar silencio cuando intervenga un asesor."]];
const INTENCIONES = [["house", "Propiedad", "Vi una casa con alberca. ¿Puedo conocerla?"], ["key-round", "Comprar", "Busco casa hasta siete millones, de preferencia en Palmira."], ["building-2", "Rentar", "Busco una casa en renta que acepte a mi perro."], ["handshake", "Ofrecer inmueble", "Quiero que me ayuden a vender mi departamento."], ["headset", "Hablar con asesor", "¿Podría atenderme una persona, por favor?"]];

export default function Configurar() {
  const yo = useYo(), de = useDatos<Ajuste[]>("/ajustes"), ia = useDatos<AgenteEstado>("/agente/estado"), [pausa, setPausa] = useState(false);
  return (
    <Pagina className="eq-page" sobre="Inteligencia artificial" titulo="Configuración del agente" accion={<Link href="/inteligencia" className={claseBoton()}><Icono n="sparkles" />Centro de Inteligencia <Icono n="arrow-up-right" t={16} /></Link>}>
      <div className="eq-settings">
        <div className="eq-block">
          <section className="panel"><Datos de={de}>{(xs) => {
            const activo = xs.find((a) => a.clave === "bot_activo")?.valor === "si", saludo = xs.find((a) => a.clave === "saludo")?.valor;
            return <>
              <div className="eq-line eq-top"><div><h2 className="eq-head">Atención por WhatsApp</h2><p className="eq-small">{activo ? "Agente activo · Respuestas automáticas" : "Agente en pausa · Solo atención humana"}</p></div>
                <button type="button" className="eq-switch" role="switch" aria-label="Atención automática por WhatsApp" aria-checked={activo} disabled={!configura(yo)} onClick={() => setPausa(true)} /></div>
              <div className="eq-pad">
                {ia.datos && <p className="eq-hint !mt-0 mb-4"><Icono n="sparkles" />{estadoAgente(ia.datos).texto}{ia.datos.modelo && ` · ${ia.datos.modelo}`}</p>}
                {saludo === undefined ? <p className="eq-small">El servidor no ofrece cambiar el saludo.</p> : <Saludo valor={saludo === "-" ? "" : saludo} />}
              </div>
              {pausa && <PausaGlobal activo={activo} alCerrar={() => setPausa(false)} />}
            </>;
          }}</Datos></section>
          <section className="panel eq-pad"><h2 className="eq-head">Criterios de atención</h2>
            <div className="eq-guides">{CRITERIOS.map(([i, t]) => <div key={i} className="eq-flow"><span className="eq-icon"><Icono n={i} /></span>{t}</div>)}</div>
            <div className="mt-4 flex flex-wrap gap-2"><Link href="/ajustes?ver=prompts" className={claseBoton()}><Icono n="notebook-pen" t={16} />Instrucciones completas</Link><Link href="/ajustes?ver=reglas" className={claseBoton()}><Icono n="settings-2" t={16} />Límites</Link></div>
          </section>
        </div>
        <Simulador ia={ia.datos} />
      </div>
    </Pagina>
  );
}

function Saludo({ valor: guardado }: { valor: string }) {
  const puede = configura(useYo()), [texto, setTexto] = useState(guardado), { hacer, ocupado, error } = useAccion(), [listo, setListo] = useState(false);
  const cambia = texto.trim() !== guardado;
  return (
    <form onSubmit={(e) => { e.preventDefault(); void hacer(() => api("/ajustes/saludo", "PUT", { valor: texto.trim() || "-" })).then(setListo); }}>
      <label className="eq-edit"><span className="eq-panel-title">Mensaje de bienvenida</span><textarea rows={4} maxLength={320} readOnly={!puede} placeholder="Saludo normal del sistema" value={texto} onChange={(e) => { setTexto(e.target.value); setListo(false); }} /></label>
      <div className="eq-footer"><span className="eq-tiny">{texto.length}/320</span>{puede && <button type="submit" className="btn primary small" disabled={ocupado || !cambia}><Icono n="check" t={16} />{ocupado ? "Un momento…" : "Guardar saludo"}</button>}</div>
      {error && <Aviso>{error}</Aviso>}{listo && !cambia && <p role="status" className="eq-small text-acento">Saludo guardado.</p>}
      <p className="eq-hint"><Icono n="message-circle" />Si lo deja vacío se usa el saludo normal. El aviso de privacidad se agrega por separado.</p>
    </form>
  );
}

function Simulador({ ia }: { ia: AgenteEstado | null }) {
  const yo = useYo(), de = useDatos<Pruebas>("/pruebas"), [n, setN] = useState(1), [borra, setBorra] = useState(false);
  const conv = de.datos?.conversaciones ?? [], estado = ia && estadoAgente(ia);
  if (de.datos?.apagado) return null;      // en producción no hay datos ficticios
  return (
    <section className="panel eq-sim eq-tabs" aria-label="Simulador de conversación">
      <div className="eq-line eq-top"><div><h2 className="eq-head">Simulador de conversación</h2><p className="eq-small">Datos ficticios · Sin envíos por WhatsApp · {yo.demo ? "En la demostración contestan las reglas fijas, sin consumo de IA" : estado?.bien ? "Sí consume IA" : "Contestan las reglas fijas"}</p></div>
        {conv.length > 0 && <Boton className="small" onClick={() => setBorra(true)}><Icono n="rotate-ccw" t={15} />Borrar pruebas</Boton>}</div>
      {!yo.demo && estado && !estado.bien && <div className="px-5 pt-4"><Aviso>{estado.texto}. Lo que vea aquí no será la IA.</Aviso></div>}
      <Datos de={de}>{(p) => p.preparado ? <>
        <div className="px-5 pt-4"><Lista aria-label="Conversación" value={n} onChange={(e) => setN(Number(e.target.value))} opciones={Array.from({ length: 9 }, (_, i) => [String(i + 1), `Conversación ${i + 1}${conv.some((c) => c.conversacion === i + 1) ? "" : " (nueva)"}`])} /></div>
        <Conversacion key={n} n={n} leadId={conv.find((c) => c.conversacion === n)?.leadId ?? null} />
      </> : (
        <div className="eq-pad"><h3 className="eq-panel-title">Primero, los datos ficticios</h3>
          <p className="my-3 text-sm">Se crean asesores y propiedades inventados y marcados como «Prueba». No tocan a los reales y se pueden borrar.</p>
          <Orden tono="principal" hace={() => api("/pruebas/preparar", "POST")}>Preparar pruebas</Orden></div>
      )}</Datos>
      {borra && (
        <Dialogo titulo="¿Borrar todas las pruebas?" alCerrar={() => setBorra(false)}>
          <Formulario boton="Sí, borrar" tono="peligro" listo="Pruebas borradas" alEnviar={() => api("/pruebas", "DELETE")} alListo={() => setBorra(false)}><p>Se borran las conversaciones y los clientes ficticios. Los asesores y propiedades de prueba se quedan para volver a probar. Los datos reales no se tocan.</p></Formulario>
        </Dialogo>
      )}
    </section>
  );
}

function Conversacion({ n, leadId }: { n: number; leadId: number | null }) {
  const yo = useYo(), d = useDatos<Detalle>(leadId ? `/leads/${leadId}` : null), ia = useDatos<AgenteLead>(leadId ? `/leads/${leadId}/agente` : null);
  const [texto, setTexto] = useState(""), [tarda, setTarda] = useState(false), { hacer, ocupado, error } = useAccion();
  // Entre enviar y ver el turno en la lista hay un hueco: se consulta hasta que aparezca uno más nuevo o pasen 10 s.
  const [enviadoTras, setEnviadoTras] = useState<number | null>(null);
  const ultimo = Math.max(0, ...(ia.datos?.turnos.map((t) => t.id) ?? []));
  const pensando = (ia.datos?.turnos.some((t) => t.estado === "PENDIENTE") ?? false) || (enviadoTras !== null && ultimo <= enviadoTras);
  useEffect(() => {
    if (!pensando) return;
    const inicio = Date.now();
    const x = setInterval(() => { avisar(); setTarda(Date.now() - inicio > 60_000); }, 2000);
    return () => { clearInterval(x); setTarda(false); };
  }, [pensando]);
  useEffect(() => {
    if (enviadoTras === null) return;
    const x = setTimeout(() => setEnviadoTras(null), 10_000); // el mensaje pudo sumarse a un turno que ya existía
    return () => clearTimeout(x);
  }, [enviadoTras]);
  const caja = useRef<HTMLDivElement>(null), campo = useRef<HTMLTextAreaElement>(null), mensajes = d.datos?.mensajes ?? [], total = mensajes.length;
  useEffect(() => { if (caja.current) caja.current.scrollTop = caja.current.scrollHeight; }, [total, pensando]);
  const enviar = () => texto.trim() && hacer(async () => { await api("/pruebas/mensajes", "POST", { conversacion: n, texto: texto.trim() }); setEnviadoTras(ultimo); setTexto(""); });
  return <>
    <div className="eq-pad"><h3 className="eq-panel-title">Pruebe una intención</h3>
      <div className="eq-choices">{INTENCIONES.map(([i, t, m]) => <button key={t} type="button" className="eq-choice" aria-pressed={texto === m} onClick={() => { setTexto(m); campo.current?.focus(); }}><Icono n={i} />{t}</button>)}</div>
    </div>
    <div className="eq-demo" ref={caja} tabIndex={0} role="log" aria-label="Mensajes">
      {mensajes.map((m) => <div key={m.id} className={`eq-msg ${m.autor === "CLIENTE" ? "" : "eq-reply"}`}>{m.autor !== "CLIENTE" && <div className="eq-badge"><Icono n={m.autor === "BOT" ? "sparkles" : "user-round"} /> {m.autor === "BOT" ? "Agente JL Prime" : m.quien ?? "Oficina"}</div>}<span className="whitespace-pre-wrap break-words">{m.texto}</span></div>)}
      {!total && !pensando && !d.error && <Vacio>{leadId && !d.datos ? "Cargando…" : "Elija una intención o escriba el primer mensaje, como si fuera un cliente."}</Vacio>}
      {pensando && <p role="status" className="muted text-sm">{tarda ? "Está tardando más de lo normal. Puede esperar o revisar «Qué hizo la IA»." : "El agente está pensando…"}</p>}
      {d.error && <Aviso>{d.error}</Aviso>}
    </div>
    <div className="iFoot">
      {error && <div className="mb-3"><Aviso>{error}</Aviso></div>}
      <form className="iComposer" onSubmit={(e) => { e.preventDefault(); void enviar(); }}>
        <textarea ref={campo} rows={1} aria-label="Mensaje del cliente ficticio" placeholder="Escriba como si fuera un cliente…" maxLength={2000} className="!pl-2" value={texto} onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia("(pointer: fine)").matches) { e.preventDefault(); void enviar(); } }} />
        <Circulo type="submit" className="isend" icono="send" t={18} titulo="Enviar" disabled={ocupado || !texto.trim()} />
      </form>
    </div>
    {d.datos && <Registrado l={d.datos.lead} />}
    {leadId && <div className="flex flex-col gap-3 border-t border-line p-4"><Datos de={ia}>{(a) => <>{a.resumen && <Resumen texto={a.resumen} />}<QueHizo a={a} abierto reglas={yo.demo} />{a.seguimientos.length > 0 && <Seguimientos a={a} />}</>}</Datos></div>}
  </>;
}
function Registrado({ l }: { l: Fila }) {
  const dato = (t: string, x: React.ReactNode) => <div className="ovRen"><span className="muted">{t}</span><span>{x}</span></div>;
  return (
    <section className="border-t border-line p-5" aria-label="Lo que quedó registrado">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><div className="eq-tiny">Lo que quedó registrado</div><h3 className="mt-0.5">{l.cliente}</h3></div><span className="flex flex-wrap gap-1.5"><Etiqueta tono="aviso">{REPARTO[l.reparto]}</Etiqueta><Etiqueta>{l.asesor ?? "Sin asesor"}</Etiqueta></span></div>
      {queda(l) && <p className="mt-1 text-sm font-semibold text-acento">{queda(l)}</p>}
      <div className="mt-2">{dato("Etapa", ETAPAS[l.etapa])}{dato("Busca", nombre(TIPOS, l.tipo))}{dato("Zona", l.zona ?? "Por definir")}{dato("Presupuesto", <Dinero n={l.presupuesto} />)}{l.formaPago && dato("Forma de pago", l.formaPago)}{l.plazo && dato("Plazo", l.plazo)}{l.propiedad && dato("Propiedad", l.propiedad)}</div>
      <div className="mt-3 flex flex-wrap gap-2">
        {l.reparto === "AVISADO" && <Orden hace={() => api(`/pruebas/leads/${l.id}/aceptar`, "POST")}>Simular que el asesor acepta</Orden>}
        <Link href={`/clientes/${l.id}`} className={claseBoton()}>Abrir ficha <Icono n="arrow-right" t={16} /></Link>
      </div>
    </section>
  );
}
