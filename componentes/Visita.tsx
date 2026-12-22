"use client";
import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/api";
import { CITAS, dia, diaLargo, hora } from "@/lib/formato";
import { opera } from "@/lib/permisos";
import type { Cita } from "@/lib/tipos";
import { useYo } from "./Sesion";
import { Area, Boton, Campo, Dialogo, Etiqueta, Formulario, Orden, valor } from "./ui";

const CONFIRMAN = [["cliente", "Cliente", "okCliente"], ["asesor", "Asesor", "okAsesor"], ["acceso", "Acceso", "okAcceso"]] as const;

export function Visita({ cita: c, cliente, asesor, propiedad }: { cita: Cita; cliente?: string; asesor?: string | null; propiedad?: string | null }) {
  const yo = useYo();
  const [abre, setAbre] = useState<"reporte" | "cancelar" | null>(null);
  const [ahora] = useState(() => Date.now()); // basta con la hora en que se abrió la pantalla; el servidor vuelve a revisar
  const abierta = c.estado === "PROPUESTA" || c.estado === "CONFIRMADA", paso = Date.parse(c.inicio) <= ahora;
  const mover = (accion: string) => () => api(`/citas/${c.id}/${accion}`, "POST");
  return (
    <article className="flex flex-col gap-3 border-b border-linea py-4 first-of-type:pt-0 last:border-0 last:pb-0">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-lg font-bold">{!cliente && <span className="inline-block first-letter:uppercase">{diaLargo(dia(c.inicio))},&nbsp;</span>}{hora(c.inicio)}{cliente && <> · <Link href={`/clientes/${c.leadId}`} className="hover:underline">{cliente}</Link></>}</p>
          <p className="break-words text-suave">{c.lugar}</p>
          {(asesor || propiedad) && <p className="break-words text-suave">{[asesor, propiedad].filter(Boolean).join(" · ")}</p>}
        </div>
        <Etiqueta tono={c.estado === "CONFIRMADA" || c.estado === "REALIZADA" ? "bien" : c.estado === "PROPUESTA" ? "normal" : "alerta"}>{CITAS[c.estado]}</Etiqueta>
      </div>
      {c.reporte && <p className="whitespace-pre-wrap break-words rounded-xl bg-alta px-4 py-3">{c.reporte}</p>}
      {abierta && (
        <div className="flex flex-wrap gap-2">
          {CONFIRMAN.map(([accion, texto, campo]) => c[campo]
            ? <span key={accion} className="inline-flex min-h-11 items-center rounded-xl bg-bien px-4 font-bold text-bien-texto">✓ {texto}</span>
            : opera(yo) ? <Orden key={accion} hace={mover(accion)}>Confirmar {texto.toLowerCase()}</Orden>
            : <span key={accion} className="inline-flex min-h-11 items-center px-2 text-suave">Falta {texto.toLowerCase()}</span>)}
        </div>
      )}
      {abierta && opera(yo) && (
        <div className="flex flex-wrap gap-2">
          {paso && c.estado === "CONFIRMADA" && <Boton tono="oro" onClick={() => setAbre("reporte")}>Escribir reporte</Boton>}
          {paso && <Orden hace={mover("no_llego")}>No llegó</Orden>}
          <Boton tono="peligro" onClick={() => setAbre("cancelar")}>Cancelar visita</Boton>
        </div>
      )}
      {abre === "reporte" && (
        <Dialogo titulo="Reporte de la visita" alCerrar={() => setAbre(null)}>
          <Formulario boton="Guardar reporte" alEnviar={(f) => api(`/citas/${c.id}/reporte`, "PUT", { texto: valor(f, "texto") })} alListo={() => setAbre(null)}>
            <Campo etiqueta="¿Cómo fue?" ayuda="Al guardarlo, el cliente avanza a la etapa Visita."><Area name="texto" rows={5} required maxLength={4000} /></Campo>
          </Formulario>
        </Dialogo>
      )}
      {abre === "cancelar" && (
        <Dialogo titulo="¿Cancelar esta visita?" alCerrar={() => setAbre(null)}>
          <Formulario boton="Sí, cancelar" tono="peligro" alEnviar={mover("cancelar")} alListo={() => setAbre(null)}><p>Quedará una alerta para ofrecer dos horarios nuevos. No se le avisa solo al cliente.</p></Formulario>
        </Dialogo>
      )}
    </article>
  );
}
