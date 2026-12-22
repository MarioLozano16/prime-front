"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import { CITAS, dia, hora, hoy, titular } from "@/lib/formato";
import { opera } from "@/lib/permisos";
import type { Cita } from "@/lib/tipos";
import { useYo } from "./Sesion";
import { Area, Boton, Campo, Etiqueta, Formulario, Orden, valor } from "./ui";

const CONFIRMAN = [["cliente", "Cliente", "okCliente"], ["asesor", "Asesor", "okAsesor"], ["acceso", "Acceso", "okAcceso"]] as const;
export const abierta = (c: Cita) => c.estado === "PROPUESTA" || c.estado === "CONFIRMADA";
/** «cliente y acceso»: lo que falta para darla por confirmada. */
export const falta = (c: Cita) => (abierta(c) ? CONFIRMAN.filter(([, , k]) => !c[k]).map(([x]) => x).join(" y ") : "");
export const cuandoEs = (c: Cita) => `${dia(c.inicio) === hoy() ? "Hoy" : titular(dia(c.inicio))} · ${hora(c.inicio)} h`;
export const estadoCita = (c: Cita) => (abierta(c) ? `Visita ${CITAS[c.estado].toLowerCase()}` : `Visita: ${CITAS[c.estado].toLowerCase()}`);

export function Visita({ cita: c }: { cita: Cita }) {
  const yo = useYo();
  const [abre, setAbre] = useState<"reporte" | "cancelar" | null>(null);
  const [ahora] = useState(() => Date.now()); // basta con la hora en que se abrió la pantalla; el servidor vuelve a revisar
  const paso = Date.parse(c.inicio) <= ahora, viva = abierta(c);
  const mover = (accion: string) => () => api(`/citas/${c.id}/${accion}`, "POST");
  return (
    <article className="flex flex-col gap-3 border-b border-line py-4 first-of-type:pt-0 last:border-0 last:pb-0">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0"><h3>{cuandoEs(c)}</h3><p className="muted break-words">{c.lugar}</p></div>
        <Etiqueta tono={c.estado === "CONFIRMADA" || c.estado === "REALIZADA" ? "bien" : c.estado === "PROPUESTA" ? "aviso" : "alerta"}>{CITAS[c.estado]}</Etiqueta>
      </div>
      {c.reporte && <p className="nota whitespace-pre-wrap">{c.reporte}</p>}
      {viva && c.estado === "PROPUESTA" && falta(c) && <p className="text-sm text-bronze">Falta confirmar: {falta(c)}.</p>}
      {viva && (
        <div className="flex flex-wrap items-center gap-2">
          {CONFIRMAN.map(([accion, texto, campo]) => c[campo]
            ? <Etiqueta key={accion} tono="bien">✓ {texto}</Etiqueta>
            : opera(yo) ? <Orden key={accion} listo={`${texto}: confirmado`} hace={mover(accion)}>Confirmar {texto.toLowerCase()}</Orden>
            : <Etiqueta key={accion}>Falta {texto.toLowerCase()}</Etiqueta>)}
        </div>
      )}
      {viva && opera(yo) && !abre && (
        <div className="flex flex-wrap gap-2">
          {paso && c.estado === "CONFIRMADA" && <Boton tono="principal" onClick={() => setAbre("reporte")}>Escribir reporte</Boton>}
          {paso && <Orden hace={mover("no_llego")}>No llegó</Orden>}
          <Boton tono="peligro" onClick={() => setAbre("cancelar")}>Cancelar visita</Boton>
        </div>
      )}
      {abre === "reporte" && (
        <Formulario boton="Guardar reporte" listo="Reporte guardado" alEnviar={(f) => api(`/citas/${c.id}/reporte`, "PUT", { texto: valor(f, "texto") })} alListo={() => setAbre(null)}>
          <Campo etiqueta="¿Cómo fue la visita?" ayuda="Al guardarlo, el prospecto avanza a la etapa Visita."><Area name="texto" rows={5} required maxLength={4000} /></Campo>
          <Boton onClick={() => setAbre(null)}>Volver</Boton>
        </Formulario>
      )}
      {abre === "cancelar" && (
        <Formulario boton="Sí, cancelar" tono="peligro" listo="Visita cancelada" alEnviar={mover("cancelar")} alListo={() => setAbre(null)}>
          <p>¿Cancelar esta visita? Quedará una alerta para ofrecer dos horarios nuevos. El sistema no le avisa al cliente.</p>
          <Boton onClick={() => setAbre(null)}>No cancelar</Boton>
        </Formulario>
      )}
    </article>
  );
}
