"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Marcas } from "@/componentes/Marcas";
import { useYo } from "@/componentes/Sesion";
import { Area, Boton, Campo, Datos, Dialogo, Entrada, Etiqueta, Formulario, Lista, Pagina, Vacio, valor } from "@/componentes/ui";
import { api } from "@/lib/api";
import { filtrar } from "@/lib/filtros";
import { CANALES, ETAPAS, hace, nombre, REPARTO, telefono, TIPOS } from "@/lib/formato";
import { manda } from "@/lib/permisos";
import type { Fila } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";

export default function Pagina_() { return <Suspense><Clientes /></Suspense>; }

function Clientes() {
  const yo = useYo(), inicial = useSearchParams().get("etapa") ?? "";
  const de = useDatos<Fila[]>("/leads");
  const [q, setQ] = useState(""), [etapa, setEtapa] = useState(inicial), [asesor, setAsesor] = useState(""), [reparto, setReparto] = useState("");
  const [limite, setLimite] = useState(60), [nuevo, setNuevo] = useState(false);
  return (
    <Pagina titulo="Clientes" accion={manda(yo) && <Boton tono="oro" onClick={() => setNuevo(true)}>Agregar cliente</Boton>}>
      <Datos de={de}>{(todos) => {
        const asesores = [...new Map(todos.filter((l) => l.asesorId).map((l) => [String(l.asesorId), l.asesor ?? ""])).entries()].sort((a, b) => a[1].localeCompare(b[1], "es"));
        const xs = filtrar(todos, { q, etapa, asesor, reparto });
        return <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
            <Entrada className="col-span-2 lg:col-span-1" type="search" aria-label="Buscar por nombre, teléfono o propiedad" placeholder="Nombre, teléfono o propiedad" value={q} onChange={(e) => setQ(e.target.value)} />
            <Lista aria-label="Etapa" vacia="Todas las etapas" opciones={ETAPAS} value={etapa} onChange={(e) => setEtapa(e.target.value)} />
            <Lista aria-label="Reparto" vacia="Todo el reparto" opciones={REPARTO} value={reparto} onChange={(e) => setReparto(e.target.value)} />
            {yo.rol !== "ASESOR" && <Lista aria-label="Asesor" className="col-span-2 lg:col-span-1" vacia="Todos los asesores" opciones={[["ninguno", "Sin asesor"], ...asesores]} value={asesor} onChange={(e) => setAsesor(e.target.value)} />}
          </div>
          <p role="status" className="text-suave">{xs.length} {xs.length === 1 ? "cliente" : "clientes"}{todos.length >= 500 && ". Solo se revisan los 500 más recientes"}</p>
          {xs.length ? (
            <ul className="overflow-hidden rounded-[20px] bg-tarjeta">
              {xs.slice(0, limite).map((l) => (
                <li key={l.id} className="border-b border-linea last:border-0">
                  <Link href={`/clientes/${l.id}`} className="grid gap-x-4 gap-y-1 px-4 py-3 hover:bg-alta sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1.4fr)_minmax(0,1fr)] sm:items-center">
                    <span className="min-w-0"><b className="block break-words">{l.cliente}</b><span className="text-[15px] text-suave">{telefono(l.telefono)} · {hace(l.llegoEn)}</span></span>
                    <span className="min-w-0 text-[15px] text-suave"><span className="block break-words">{l.propiedad ?? "Sin propiedad"}</span>{l.asesor ?? "Sin asesor"}</span>
                    <span className="flex flex-wrap gap-1.5 sm:justify-end"><Marcas l={l} /><Etiqueta>{ETAPAS[l.etapa]}</Etiqueta>{l.reparto !== "ATENDIDO" && !["GANADO", "PERDIDO"].includes(l.etapa) && <Etiqueta tono="oro">{REPARTO[l.reparto]}</Etiqueta>}{l.detenido && <Etiqueta tono="alerta">Detenido</Etiqueta>}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <Vacio>{todos.length ? "Nadie coincide con esa búsqueda." : "Todavía no hay clientes. Aparecerán aquí cuando escriban o cuando los agregues."}</Vacio>}
          {xs.length > limite && <Boton onClick={() => setLimite(limite + 60)}>Mostrar más</Boton>}
        </>;
      }}</Datos>
      {nuevo && <Nuevo alCerrar={() => setNuevo(false)} />}
    </Pagina>
  );
}
function Nuevo({ alCerrar }: { alCerrar: () => void }) {
  const ir = useRouter();
  const sin = (m: Record<string, string>, k: string) => Object.entries(m).filter(([x]) => x !== k);
  return (
    <Dialogo titulo="Agregar cliente" alCerrar={alCerrar}>
      <Formulario boton="Agregar" alEnviar={async (f) => {
        if (!valor(f, "telefono") && !valor(f, "correo")) throw new Error("Escribe un teléfono o un correo");
        const x = Object.fromEntries(["nombre", "telefono", "correo", "canal", "tipo", "clave", "texto"].map((k) => [k, valor(f, k)]));
        const { id } = await api<{ id: number }>("/leads", "POST", x);
        ir.push(`/clientes/${id}`);
      }}>
        <Campo etiqueta="Nombre"><Entrada name="nombre" required maxLength={120} /></Campo>
        <Campo etiqueta="Teléfono" ayuda="10 dígitos. Si ya existe, se abre su mismo expediente."><Entrada name="telefono" type="tel" maxLength={30} /></Campo>
        <Campo etiqueta="Correo"><Entrada name="correo" type="email" maxLength={200} /></Campo>
        <div className="grid grid-cols-2 gap-3">
          <Campo etiqueta="¿Por dónde llegó?"><Lista name="canal" required vacia="Elige…" opciones={sin(CANALES, "WHATSAPP")} /></Campo>
          <Campo etiqueta="Busca"><Lista name="tipo" vacia={nombre(TIPOS, "SIN_TIPO")} opciones={sin(TIPOS, "SIN_TIPO")} /></Campo>
        </div>
        <Campo etiqueta="Clave de la propiedad" ayuda="Si preguntó por una del inventario."><Entrada name="clave" maxLength={40} /></Campo>
        <Campo etiqueta="Qué dijo"><Area name="texto" maxLength={2000} /></Campo>
      </Formulario>
    </Dialogo>
  );
}
