"use client";
import type { Frescura as F } from "@/lib/estado";
import { cuando } from "@/lib/formato";
import { useDatos } from "@/lib/usar";
import { Aviso } from "./ui";

/** Solo aparece si 21Online lleva rato sin contestar: lo que se ve es lo último que se leyó bien. */
export function Frescura({ de, texto }: { de: F["tipo"]; texto: string }) {
  const x = useDatos<F[]>("/integraciones/frescura", false).datos?.find((f) => f.tipo === de);
  return x?.vieja ? <Aviso>{x.bien ? `21Online no se lee bien desde ${cuando(x.bien)}.` : "21Online todavía no se ha leído."} {texto}</Aviso> : null;
}
