import Link from "next/link";
import { Pagina } from "@/componentes/ui";

export default function NoExiste() {
  return <Pagina titulo="Esta página no existe"><Link href="/" className="text-oro underline">Ir a Hoy</Link></Pagina>;
}
