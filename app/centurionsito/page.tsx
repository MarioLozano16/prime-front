"use client";
import { Conversaciones } from "@/componentes/Centurionsito";
import { Pagina } from "@/componentes/ui";

export default function Pagina_() {
  return (
    <Pagina titulo="Centurionsito" nota="Clientes que le entregó el asistente de WhatsApp o que usted tiene en 21Online, con todo lo que ya platicaron. Conteste desde la bandeja de 21Online: en cuanto lo haga, Centurionsito se calla.">
      <Conversaciones />
    </Pagina>
  );
}
