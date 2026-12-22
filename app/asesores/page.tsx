"use client";
import { useState } from "react";
import { useYo } from "@/componentes/Sesion";
import { Boton, Campo, Datos, Dialogo, Entrada, Etiqueta, Formulario, Interruptor, Lista, Orden, Pagina, Tarjeta, Vacio, valor } from "@/componentes/ui";
import { api } from "@/lib/api";
import { ESTADOS_ASESOR, hora, telefono } from "@/lib/formato";
import { configura } from "@/lib/permisos";
import type { Asesor, Fila } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";

export default function Asesores() {
  const yo = useYo(), de = useDatos<Asesor[]>("/asesores"), leads = useDatos<Fila[]>("/leads");
  const [edita, setEdita] = useState<Asesor | "nuevo" | null>(null);
  return (
    <Pagina titulo={yo.rol === "ASESOR" ? "Mi desempeño" : "Asesores"} accion={configura(yo) && <Boton tono="oro" onClick={() => setEdita("nuevo")}>Agregar asesor</Boton>}>
      <Datos de={de}>{(xs) => xs.length ? (
        <div className="grid items-start gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {xs.map((a) => {
            const suyos = leads.datos?.filter((l) => l.asesorId === a.id);
            const n = (f: (l: Fila) => boolean) => suyos?.filter(f).length ?? "—";
            return (
              <Tarjeta key={a.id} titulo={a.nombre} accion={<Etiqueta tono={a.estado === "ACTIVO" ? "bien" : "alerta"}>{ESTADOS_ASESOR[a.estado]}</Etiqueta>}>
                <p className="break-words text-suave">{telefono(a.telefono)}{a.correo && ` · ${a.correo}`}</p>
                {!a.recibe && <p className="text-suave">No recibe clientes del reparto.</p>}
                {!a.telefono && a.recibe && <p className="font-bold text-alerta-texto">Sin teléfono no le llegan avisos.</p>}
                <dl className="mt-4 grid grid-cols-3 gap-2">
                  <Numero n={a.recibidosHoy} de="recibidos hoy" /><Numero n={a.abiertos} de="abiertos" /><Numero n={n((l) => l.reparto !== "ATENDIDO" && !["GANADO", "PERDIDO"].includes(l.etapa))} de="por atender" />
                  <Numero n={n((l) => ["VISITA", "PROPUESTA", "NEGOCIACION"].includes(l.etapa))} de="de visita a trato" /><Numero n={n((l) => l.etapa === "GANADO")} de="ganados" /><Numero n={n((l) => l.etapa === "PERDIDO")} de="perdidos" />
                </dl>
                {a.faltas.length > 0 && (
                  <ul className="mt-4">{a.faltas.map((f) => (
                    <li key={f.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-linea py-2">
                      <span className="min-w-0 flex-1 basis-40"><b>{f.cuenta ? "Falta" : "Aviso, no cuenta"}</b> · {hora(f.en)}<span className="block text-[15px] text-suave">{f.motivo}</span></span>
                      {configura(yo) && <Orden hace={() => api(`/faltas/${f.id}`, "DELETE")}>Quitar</Orden>}
                    </li>
                  ))}</ul>
                )}
                {configura(yo) && <Boton className="mt-4 w-full" onClick={() => setEdita(a)}>Editar</Boton>}
              </Tarjeta>
            );
          })}
        </div>
      ) : <Vacio>{yo.rol === "ASESOR" ? "Tu usuario no está ligado a un asesor. Pídelo a tu administrador." : "Todavía no hay asesores."}</Vacio>}</Datos>
      {(leads.datos?.length ?? 0) >= 500 && <p className="text-suave">Por atender, ganados y perdidos se cuentan sobre los 500 clientes más recientes.</p>}
      {edita && <Editar a={edita === "nuevo" ? null : edita} alCerrar={() => setEdita(null)} />}
    </Pagina>
  );
}
const Numero = ({ n, de }: { n: number | string; de: string }) => <div className="flex flex-col-reverse rounded-xl bg-alta px-3 py-2"><dt className="text-sm leading-tight text-suave">{de}</dt><dd className="text-2xl font-bold tabular-nums">{n}</dd></div>;

function Editar({ a, alCerrar }: { a: Asesor | null; alCerrar: () => void }) {
  return (
    <Dialogo titulo={a ? `Editar a ${a.nombre}` : "Agregar asesor"} alCerrar={alCerrar}>
      <Formulario boton="Guardar" alListo={alCerrar} alEnviar={(f) => api(a ? `/asesores/${a.id}` : "/asesores", a ? "PUT" : "POST", {
        nombre: valor(f, "nombre"), telefono: valor(f, "telefono"), correo: valor(f, "correo"), estado: valor(f, "estado"), recibe: f.has("recibe"),
      })}>
        <Campo etiqueta="Nombre"><Entrada name="nombre" required maxLength={120} defaultValue={a?.nombre} /></Campo>
        <Campo etiqueta="WhatsApp" ayuda="A este número le llegan los avisos."><Entrada name="telefono" type="tel" maxLength={30} defaultValue={a?.telefono ?? ""} /></Campo>
        <Campo etiqueta="Correo"><Entrada name="correo" type="email" maxLength={200} defaultValue={a?.correo ?? ""} /></Campo>
        <Campo etiqueta="Estado"><Lista name="estado" opciones={ESTADOS_ASESOR} defaultValue={a?.estado ?? "ACTIVO"} /></Campo>
        <Interruptor name="recibe" defaultChecked={a?.recibe ?? true}>Recibe clientes del reparto</Interruptor>
      </Formulario>
    </Dialogo>
  );
}
