"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Cliente } from "@/componentes/Cliente";
import { Marcas } from "@/componentes/Marcas";
import { Boton, Datos, Entrada, Etiqueta, Pagina, Vacio } from "@/componentes/ui";
import { filtrar } from "@/lib/filtros";
import { hace, queda, REPARTO } from "@/lib/formato";
import type { Fila } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";

export default function Pagina_() { return <Suspense><Bandeja /></Suspense>; }

function Bandeja() {
  const de = useDatos<Fila[]>("/leads"), ir = useRouter();
  const elegido = Number(useSearchParams().get("cliente")) || null;
  const [q, setQ] = useState(""), [limite, setLimite] = useState(60);
  return (
    <Pagina titulo="Bandeja">
      <div className="grid items-start gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className={`${elegido ? "hidden lg:flex" : "flex"} min-w-0 flex-col gap-3 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)]`}>
          <Entrada type="search" aria-label="Buscar conversación" placeholder="Buscar" value={q} onChange={(e) => setQ(e.target.value)} />
          <Datos de={de}>{(todos) => {
            const xs = filtrar(todos, { q, etapa: "", asesor: "", reparto: "" });
            return xs.length ? (
              <ul className="min-h-0 overflow-y-auto rounded-[20px] bg-tarjeta">
                {xs.slice(0, limite).map((l) => (
                  <li key={l.id} className="border-b border-linea last:border-0">
                    <button type="button" aria-current={l.id === elegido || undefined} onClick={() => ir.push(`/bandeja?cliente=${l.id}`, { scroll: false })} className="flex w-full flex-col gap-1 px-4 py-3 text-left hover:bg-alta aria-[current]:bg-alta">
                      <span className="flex justify-between gap-3"><b className="min-w-0 break-words">{l.cliente}</b><span className="flex-none text-sm text-suave">{hace(l.llegoEn)}</span></span>
                      <span className="text-[15px] text-suave">{l.asesor ?? "Sin asesor"}</span>
                      {(l.prueba || l.temperatura) && <span className="flex flex-wrap gap-1.5"><Marcas l={l} /></span>}
                      {l.reparto !== "ATENDIDO" && !["GANADO", "PERDIDO"].includes(l.etapa) && <span><Etiqueta tono="oro">{REPARTO[l.reparto]}</Etiqueta>{queda(l) && <span className="ml-2 text-sm font-bold text-oro">{queda(l)}</span>}</span>}
                    </button>
                  </li>
                ))}
                {xs.length > limite && <li className="p-3"><Boton className="w-full" onClick={() => setLimite(limite + 60)}>Mostrar más</Boton></li>}
              </ul>
            ) : <Vacio>{todos.length ? "Nadie coincide." : "Todavía no hay conversaciones."}</Vacio>;
          }}</Datos>
        </div>
        <div className={elegido ? "min-w-0" : "hidden lg:block"}>
          {elegido ? <>
            <Boton tono="texto" className="mb-1 !px-0 lg:!hidden" onClick={() => ir.push("/bandeja")}>‹ Bandeja</Boton>
            <Cliente key={elegido} id={elegido} />
          </> : <Vacio>Elige una conversación de la lista.</Vacio>}
        </div>
      </div>
    </Pagina>
  );
}
