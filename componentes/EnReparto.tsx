"use client";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { enReparto } from "@/lib/embudo";
import { hace, nombre, NIVELES, queda, REPARTO } from "@/lib/formato";
import type { Fila } from "@/lib/tipos";
import { estaConectado, verEstado } from "@/lib/vivo";
import { Marcas } from "./Marcas";
import { Etiqueta, Vacio } from "./ui";

export function EnReparto({ leads, grande = false }: { leads: Fila[]; grande?: boolean }) {
  const xs = enReparto(leads);
  if (!xs.length) return <Vacio>Nadie está esperando.</Vacio>;
  return (
    <ul className={`grid gap-4 ${grande ? "grid-cols-[repeat(auto-fill,minmax(min(100%,420px),1fr))]" : "sm:grid-cols-2 xl:grid-cols-3"}`}>
      {xs.map((l) => {
        const urge = l.quedan !== null ? l.quedan <= 3 : l.reparto === "MANUAL";
        const cuerpo = (
          <div className={`panel flex h-full flex-col gap-2 p-5 ${urge ? "!border-red" : ""}`}>
            <div className="flex flex-wrap gap-1.5"><Etiqueta tono={urge ? "alerta" : "normal"}>{REPARTO[l.reparto]}</Etiqueta><Marcas l={l} /></div>
            <b className={`break-words leading-tight ${grande ? "text-3xl" : "text-lg"}`}>{l.cliente}</b>
            <p className={grande ? "text-2xl" : "text-sm"}>{l.asesor ? <>Con <b>{l.asesor}</b></> : "Sin asesor"}{l.nivel && l.asesor && <span className="text-muted"> · {nombre(NIVELES, l.nivel)}</span>}</p>
            <p className={`mt-auto font-semibold ${grande ? "text-3xl" : ""} ${urge ? "text-red" : "text-green"}`}>{queda(l) ?? (l.reparto === "AVISADO" ? "El aviso no ha salido" : l.reparto === "MANUAL" ? (l.nivel === "DIRECCION" ? "Le toca a dirección" : "Hay que asignarlo") : "En espera")}</p>
            <p className="text-sm text-muted">Llegó {hace(l.llegoEn)}</p>
          </div>
        );
        return <li key={l.id}>{grande ? cuerpo : <Link href={`/clientes/${l.id}`} className="block h-full rounded-[14px]">{cuerpo}</Link>}</li>;
      })}
    </ul>
  );
}
export function EnVivo() {
  const si = useSyncExternalStore(verEstado, estaConectado, () => false);
  return <Etiqueta tono={si ? "bien" : "normal"}>{si ? "En vivo" : "Se actualiza cada 15 segundos"}</Etiqueta>;
}
