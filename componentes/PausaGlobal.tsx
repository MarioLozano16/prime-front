"use client";
import { api } from "@/lib/api";
import { manda } from "@/lib/permisos";
import type { Integraciones } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";
import { useYo } from "./Sesion";
import { Dialogo, Formulario } from "./ui";

/** Encender o detener las respuestas automáticas de toda la oficina. Siempre pide confirmación. */
export function PausaGlobal({ activo, alCerrar }: { activo: boolean; alCerrar: () => void }) {
  const int = useDatos<Integraciones>(manda(useYo()) ? "/integraciones" : null, false), n = int.datos?.whatsapp.soloNumeros ?? 0;
  return (
    <Dialogo titulo={activo ? "Pausar al agente" : "Reactivar al agente"} alCerrar={alCerrar}>
      <Formulario boton={activo ? "Sí, pausar" : "Sí, reactivar"} tono={activo ? "peligro" : "principal"} listo={activo ? "Agente en pausa" : "Agente reactivado"} alListo={alCerrar} alEnviar={() => api("/ajustes/bot_activo", "PUT", { valor: activo ? "no" : "si" })}>
        <p>{activo ? "Dejará de contestar a todos los clientes de inmediato. Su equipo podrá seguir atendiendo a mano." : n > 0 ? `Contestará solo a los ${n} números de prueba permitidos.` : "Empezará a contestar a clientes reales. Los chats que tomó una persona siguen en pausa."}</p>
      </Formulario>
    </Dialogo>
  );
}
