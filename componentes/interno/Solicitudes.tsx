"use client";
import { useState } from "react";
import { Area, Boton, Campo, Datos, Dialogo, Etiqueta, Formulario, Tarjeta, Vacio, valor } from "@/componentes/ui";
import { api } from "@/lib/api";
import { cuando } from "@/lib/formato";
import { type Solicitud, SOLICITUDES } from "@/lib/interno";
import { useDatos } from "@/lib/usar";

export function Solicitudes() {
  const de = useDatos<Solicitud[]>("/asistente/solicitudes"), [pide, setPide] = useState<{ x: Solicitud; atendida: boolean } | null>(null);
  return <Tarjeta titulo="Solicitudes del equipo"><p className="mb-3 text-muted">Lo que el equipo pidió por WhatsApp. Registrarla no la aprueba ni cambia 21Online; los recordatorios y tareas personales no aparecen aquí.</p>
    <Datos de={de}>{(xs) => !xs.length ? <Vacio>Nadie ha pedido nada.</Vacio> : <ul>{xs.map((x) => <li key={x.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-3">
      <span className="min-w-0 flex-1 basis-60"><b className="break-words">{x.persona} · {SOLICITUDES[x.tipo] ?? x.tipo}</b><span className="block break-words">{x.detalle}</span><span className="text-sm text-muted">n.º {x.id} · {cuando(x.creadaEn)}{x.paraEl && ` · para ${cuando(x.paraEl)}`}{x.estado === "PENDIENTE" && x.venceEn && ` · vence ${cuando(x.venceEn)}`}{x.quien && x.resueltaEn && ` · ${x.quien}, ${cuando(x.resueltaEn)}`}{x.nota && ` · ${x.nota}`}</span></span>
      <span className="flex flex-wrap items-center gap-2"><Etiqueta tono={x.estado === "PENDIENTE" ? "aviso" : x.estado === "ATENDIDA" ? "bien" : "normal"}>{x.estado.toLowerCase()}</Etiqueta>{x.estado === "PENDIENTE" && <><Boton className="small" aria-label={`Marcar atendida la ${x.id}`} onClick={() => setPide({ x, atendida: true })}>Atendida</Boton><Boton className="small" aria-label={`Rechazar la ${x.id}`} onClick={() => setPide({ x, atendida: false })}>Rechazar</Boton></>}</span></li>)}</ul>}</Datos>
    {pide && <Dialogo titulo={pide.atendida ? "¿Ya quedó atendida?" : "¿Rechazar la solicitud?"} alCerrar={() => setPide(null)}><Formulario boton="Guardar" listo="Solicitud actualizada" alListo={() => setPide(null)} alEnviar={(f) => api(`/asistente/solicitudes/${pide.x.id}`, "POST", { atendida: pide.atendida, nota: valor(f, "nota") || null })}>
      <p>{pide.atendida ? "Salvia no hace el cambio: márquela cuando ya lo haya hecho usted, por ejemplo en 21Online." : "No se hará el cambio."} La persona lo verá al preguntar por sus solicitudes; no se le manda un aviso.</p>
      <Campo etiqueta={pide.atendida ? "Nota (opcional)" : "Por qué no procede"}><Area name="nota" maxLength={300} required={!pide.atendida} /></Campo></Formulario></Dialogo>}
  </Tarjeta>;
}
