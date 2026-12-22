"use client";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { hace, nombre, NIVELES, queda, REPARTO } from "@/lib/formato";
import type { Fila } from "@/lib/tipos";
import { estaConectado, verEstado } from "@/lib/vivo";
import { Marcas } from "./Marcas";
import { Etiqueta, Vacio } from "./ui";

/** Los que siguen esperando que una persona les escriba; primero el que tiene menos tiempo. */
export const enReparto = (ls: Fila[]) => ls
  .filter((l) => l.reparto !== "ATENDIDO" && l.etapa !== "GANADO" && l.etapa !== "PERDIDO")
  .sort((a, b) => (a.quedan ?? -1) - (b.quedan ?? -1) || a.llegoEn.localeCompare(b.llegoEn));

export function EnReparto({ leads, grande = false }: { leads: Fila[]; grande?: boolean }) {
  const xs = enReparto(leads);
  if (!xs.length) return <Vacio>Nadie está esperando.</Vacio>;
  return (
    <ul className={`grid gap-4 ${grande ? "grid-cols-[repeat(auto-fill,minmax(min(100%,420px),1fr))]" : "sm:grid-cols-2 xl:grid-cols-3"}`}>
      {xs.map((l) => {
        const urge = l.quedan !== null ? l.quedan <= 3 : l.reparto === "MANUAL";
        const cuerpo = (
          <div className={`flex h-full flex-col gap-2 rounded-[20px] border-2 bg-tarjeta p-5 ${urge ? "border-alerta-texto" : "border-transparent"}`}>
            <div><Etiqueta tono={urge ? "alerta" : "normal"}>{REPARTO[l.reparto]}</Etiqueta> <Marcas l={l} /></div>
            <b className={`break-words leading-tight ${grande ? "text-3xl" : "text-xl"}`}>{l.cliente}</b>
            <p className={grande ? "text-2xl" : ""}>{l.asesor ? <>Con <b>{l.asesor}</b></> : "Sin asesor"}{l.nivel && l.asesor && <span className="text-suave"> · {nombre(NIVELES, l.nivel)}</span>}</p>
            <p className={`mt-auto font-bold ${grande ? "text-3xl" : "text-lg"} ${urge ? "text-alerta-texto" : "text-oro"}`}>{queda(l) ?? (l.reparto === "AVISADO" ? "El aviso no ha salido" : l.reparto === "MANUAL" ? (l.nivel === "DIRECCION" ? "Le toca a dirección" : "Hay que asignarlo") : "En espera")}</p>
            <p className="text-suave">Llegó {hace(l.llegoEn)}</p>
          </div>
        );
        return <li key={l.id}>{grande ? cuerpo : <Link href={`/clientes/${l.id}`} className="block h-full rounded-[20px]">{cuerpo}</Link>}</li>;
      })}
    </ul>
  );
}
export function EnVivo() {
  const si = useSyncExternalStore(verEstado, estaConectado, () => false);
  return <Etiqueta tono={si ? "bien" : "normal"}>{si ? "En vivo" : "Se actualiza cada 15 segundos"}</Etiqueta>;
}
