"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Cliente } from "@/componentes/Cliente";
import { Vacio } from "@/componentes/ui";

export default function Detalle() {
  const { id } = useParams<{ id: string }>();
  return (
    <div className="flex flex-col gap-2">
      <h1 className="sr-only">Detalle del cliente</h1>
      <Link href="/clientes" className="inline-flex min-h-11 items-center self-start text-oro hover:underline">‹ Clientes</Link>
      {/^\d+$/.test(id) ? <Cliente key={id} id={Number(id)} /> : <Vacio>Ese cliente no existe.</Vacio>}
    </div>
  );
}
