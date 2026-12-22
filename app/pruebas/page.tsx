"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { QueHizo, Resumen, Seguimientos } from "@/componentes/Agente";
import { DatosFicha, Globo } from "@/componentes/Cliente";
import { Marcas } from "@/componentes/Marcas";
import { Area, Aviso, Boton, Campo, Datos, Dialogo, Formulario, Lista, Orden, Pagina, Tarjeta, Vacio } from "@/componentes/ui";
import { api } from "@/lib/api";
import { estadoAgente, queda, REPARTO } from "@/lib/formato";
import type { AgenteEstado, AgenteLead, Detalle, Pruebas } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";
import { avisar } from "@/lib/vivo";

export default function Probar() {
  const de = useDatos<Pruebas>("/pruebas"), ia = useDatos<AgenteEstado>("/agente/estado");
  const [n, setN] = useState(1), [borra, setBorra] = useState(false);
  return (
    <Pagina titulo="Probar al agente" nota="Escribe como si fueras un cliente. Nada se envía por WhatsApp."
      accion={de.datos && (de.datos.preparado || de.datos.conversaciones.length > 0) && <Boton tono="peligro" onClick={() => setBorra(true)}>Borrar pruebas</Boton>}>
      {ia.datos && !estadoAgente(ia.datos).bien && <Aviso>{estadoAgente(ia.datos).texto}. Lo que veas aquí no será la IA.</Aviso>}
      <Datos de={de}>{(p) => p.preparado ? <>
        <div className="sm:max-w-60"><Lista aria-label="Conversación" value={n} onChange={(e) => setN(Number(e.target.value))}
          opciones={Array.from({ length: 9 }, (_, i) => [String(i + 1), `Conversación ${i + 1}${p.conversaciones.some((c) => c.conversacion === i + 1) ? "" : " (nueva)"}`])} /></div>
        <Conversacion key={n} n={n} leadId={p.conversaciones.find((c) => c.conversacion === n)?.leadId ?? null} />
      </> : (
        <Tarjeta titulo="Primero, los datos ficticios">
          <p className="mb-4">Se crean asesores y propiedades inventados y marcados como «Prueba». No tocan a los reales y se pueden borrar.</p>
          <Orden tono="oro" hace={() => api("/pruebas/preparar", "POST")}>Preparar pruebas</Orden>
        </Tarjeta>
      )}</Datos>
      {borra && (
        <Dialogo titulo="¿Borrar todas las pruebas?" alCerrar={() => setBorra(false)}>
          <Formulario boton="Sí, borrar" tono="peligro" alEnviar={() => api("/pruebas", "DELETE")} alListo={() => setBorra(false)}><p>Se borran las conversaciones y los clientes ficticios. Los asesores y propiedades de prueba se quedan para volver a probar. Los datos reales no se tocan.</p></Formulario>
        </Dialogo>
      )}
    </Pagina>
  );
}

function Conversacion({ n, leadId }: { n: number; leadId: number | null }) {
  const d = useDatos<Detalle>(leadId ? `/leads/${leadId}` : null), ia = useDatos<AgenteLead>(leadId ? `/leads/${leadId}/agente` : null);
  const [texto, setTexto] = useState(""), [tarda, setTarda] = useState(false);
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
  const caja = useRef<HTMLDivElement>(null), mensajes = d.datos?.mensajes ?? [], total = mensajes.length;
  useEffect(() => { if (caja.current) caja.current.scrollTop = caja.current.scrollHeight; }, [total, pensando]);
  const l = d.datos?.lead, tiempo = l && queda(l);
  return (
    <div className="grid min-w-0 items-start gap-4 lg:grid-cols-2">
      <Tarjeta titulo={`Conversación ${n}`} className="lg:sticky lg:top-4">
        <div ref={caja} tabIndex={0} role="log" aria-label="Mensajes" className="flex max-h-[56dvh] min-h-40 flex-col gap-2 overflow-y-auto overscroll-contain">
          {mensajes.map((m) => <Globo key={m.id} m={m} />)}
          {!total && !pensando && !d.error && <Vacio>{leadId && !d.datos ? "Cargando…" : "Escribe el primer mensaje."}</Vacio>}
          {pensando && <p role="status" className="self-end px-2 py-1 text-suave">{tarda ? "Está tardando más de lo normal. Puedes esperar o revisar «Qué hizo la IA»." : "El agente está pensando…"}</p>}
        </div>
        {d.error && <Aviso>{d.error}</Aviso>}
        <Formulario boton="Enviar" className="mt-4 gap-3 border-t border-linea pt-4" alEnviar={async () => {
          await api("/pruebas/mensajes", "POST", { conversacion: n, texto: texto.trim() });
          setEnviadoTras(ultimo); setTexto("");
        }}>
          <Campo etiqueta="Mensaje del cliente ficticio"><Area name="texto" required maxLength={2000} value={texto} onChange={(e) => setTexto(e.target.value)} /></Campo>
        </Formulario>
      </Tarjeta>
      <div className="flex min-w-0 flex-col gap-4">
        {!l && <Tarjeta titulo="Lo que quedó registrado"><Vacio>Aparecerá aquí después del primer mensaje.</Vacio></Tarjeta>}
        {l && (
          <Tarjeta titulo={l.cliente} accion={<span className="flex flex-wrap gap-1.5"><Marcas l={l} /></span>}>
            <p><b>{REPARTO[l.reparto]}</b> · {l.asesor ?? "Sin asesor"}</p>
            {tiempo && <p className="font-bold text-oro">{tiempo}</p>}
            {l.propiedad && <p className="break-words text-suave">{l.propiedad}</p>}
            {l.reparto === "AVISADO" && <div className="mt-3 flex flex-wrap gap-2"><Orden hace={() => api(`/pruebas/leads/${l.id}/aceptar`, "POST")}>Simular que el asesor acepta</Orden></div>}
            <div className="mt-3"><DatosFicha l={l} /></div>
            <Link href={`/clientes/${l.id}`} className="mt-2 inline-flex min-h-11 items-center font-bold text-oro hover:underline">Abrir en Clientes</Link>
          </Tarjeta>
        )}
        {leadId && <Datos de={ia}>{(a) => <>{a.resumen && <Resumen texto={a.resumen} />}<QueHizo a={a} abierto />{a.seguimientos.length > 0 && <Seguimientos a={a} />}</>}</Datos>}
      </div>
    </div>
  );
}
