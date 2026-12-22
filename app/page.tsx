"use client";
import Link from "next/link";
import { useYo } from "@/componentes/Sesion";
import { EnReparto } from "@/componentes/EnReparto";
import { Datos, Etiqueta, Orden, Pagina, Tarjeta, Vacio } from "@/componentes/ui";
import { api } from "@/lib/api";
import { diaLargo, estadoAgente, ETAPAS, hace, hoy } from "@/lib/formato";
import { manda, puedeSoltar } from "@/lib/permisos";
import type { AgenteEstado, Fila, Tablero } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";

export default function Hoy() {
  const yo = useYo(), de = useDatos<Tablero>("/tablero"), leads = useDatos<Fila[]>(yo.asesorId ? "/leads" : null);
  const ia = useDatos<AgenteEstado>(manda(yo) ? "/agente/estado" : null);
  const mios = (leads.datos ?? []).filter((l) => puedeSoltar(yo, l));
  return (
    <Pagina titulo="Hoy" nota={<span className="inline-block first-letter:uppercase">{diaLargo(hoy())}</span>}>
      {mios.length > 0 && <section className="flex flex-col gap-3"><h2>Te toca responder</h2><EnReparto leads={mios} /></section>}
      <Datos de={de}>{(t) => {
        const tope = Math.max(1, ...t.etapas.map((e) => e.total));
        return <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Cifra n={t.llegaron} de="Llegaron hoy" />
            <Cifra n={t.atendidos} de="De hoy, ya atendidos" />
            <Cifra n={t.esperan} de="Esperan respuesta" alerta={t.esperan > 0} a="/reparto" />
            <Cifra n={t.minutos === null ? "—" : `${t.minutos} min`} de={t.minutos === null ? "Sin respuestas que medir hoy" : "Tiempo promedio de respuesta"} />
          </div>
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <Tarjeta titulo={`Alertas${t.alertas.length ? ` (${t.alertas.length})` : ""}`}>
              {t.alertas.length ? <ul>{t.alertas.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-linea py-3 first:border-0 first:pt-0">
                  <div className="min-w-0 flex-1 basis-52">
                    {a.urgente && <Etiqueta tono="alerta">Urgente</Etiqueta>}
                    <p className="break-words">{a.texto}</p>
                    <p className="text-[15px] text-suave">{hace(a.en)}{a.leadId && <> · <Link href={`/clientes/${a.leadId}`} className="inline-flex min-h-11 items-center font-bold text-oro hover:underline">Ver cliente</Link></>}</p>
                  </div>
                  {manda(yo) && <Orden hace={() => api(`/alertas/${a.id}/resolver`, "POST")}>Resuelta</Orden>}
                </li>
              ))}</ul> : <Vacio>No hay alertas pendientes.</Vacio>}
            </Tarjeta>
            <div className="flex flex-col gap-4">
              <Tarjeta titulo="Sistema">
                <Renglon de="Oficina" bien={t.abierto}>{t.abierto ? "Abierta" : "Cerrada: los relojes están detenidos"}</Renglon>
                <Renglon de="WhatsApp" bien={t.whatsapp}>{t.whatsapp ? "Configurado" : "Sin conectar: no salen mensajes"}</Renglon>
                <Renglon de="Bot" bien={t.bot && t.whatsapp}>{!t.bot ? "Apagado" : t.whatsapp ? "Encendido" : "Encendido, pero no puede contestar sin WhatsApp"}</Renglon>
                {ia.datos && <Renglon de="Agente de IA" bien={estadoAgente(ia.datos).bien}>{estadoAgente(ia.datos).texto}</Renglon>}
                {ia.error && !ia.datos && <Renglon de="Agente de IA" bien={false}>No se pudo consultar</Renglon>}
              </Tarjeta>
              <Tarjeta titulo="Clientes por etapa">
                <ul>{t.etapas.map((e) => (
                  <li key={e.etapa}><Link href={`/clientes?etapa=${e.etapa}`} className="grid min-h-11 grid-cols-[104px_minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-1 hover:bg-alta">
                    <span>{ETAPAS[e.etapa]}</span>
                    <span aria-hidden="true">{e.total > 0 && <i className="block h-2 rounded-r bg-marca" style={{ width: `${Math.max(2, (e.total / tope) * 100)}%` }} />}</span>
                    <span className="text-right tabular-nums">{e.detenidos > 0 && <span className="mr-2 text-[15px] font-bold text-alerta-texto">{e.detenidos} {e.detenidos === 1 ? "detenido" : "detenidos"}</span>}<b>{e.total}</b></span>
                  </Link></li>
                ))}</ul>
              </Tarjeta>
            </div>
          </div>
        </>;
      }}</Datos>
    </Pagina>
  );
}
function Cifra({ n, de, alerta, a }: { n: number | string; de: string; alerta?: boolean; a?: string }) {
  const c = <><b className={`block text-[34px] leading-tight tabular-nums ${alerta ? "text-oro" : ""}`}>{n}</b><span className="text-[15px] leading-snug text-suave">{de}</span></>;
  const clase = "block rounded-[20px] bg-tarjeta px-4 py-3.5";
  return a ? <Link href={a} className={clase}>{c}</Link> : <div className={clase}>{c}</div>;
}
function Renglon({ de, bien, children }: { de: string; bien: boolean; children: string }) {
  return <p className="flex min-h-11 items-center justify-between gap-4 border-b border-linea py-1.5 last:border-0"><span>{de}</span><span className={`text-right font-bold ${bien ? "text-bien-texto" : "text-suave"}`}>{children}</span></p>;
}
