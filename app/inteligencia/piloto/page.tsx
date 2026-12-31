"use client";
import { useEffect, useState } from "react";
import { Caso, Conversaciones, Eventos, Fichas, orden } from "@/componentes/Centurionsito";
import { useYo } from "@/componentes/Sesion";
import { Area, Aviso, Boton, Datos, Dialogo, Etiqueta, Formulario, Interruptor, Orden, Pagina, Tarjeta, Vacio, valor } from "@/componentes/ui";
import { cuando, usd } from "@/lib/formato";
import { configura } from "@/lib/permisos";
import type { Piloto } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";

const MODOS = { APAGADO: "Apagado", OBSERVA: "Solo redacta", RESPONDE: "Contesta" };
const COMANDOS = ["/reiniciar", "/cliente_nuevo", "/cliente_existente", "/perfil", "/asignacion", "/resumen", "/estado", "/detener"];

export default function PaginaPiloto() {
  const yo = useYo();
  return configura(yo) ? <Centro /> : <Pagina titulo="Asistente comercial"><Vacio>Solo Dirección puede ver esta pantalla.</Vacio></Pagina>;
}

function Centro() {
  const de = useDatos<Piloto>("/piloto"), [enciende, setEnciende] = useState(false), [abre, setAbre] = useState(false), { recargar } = de;
  useEffect(() => { const x = setInterval(() => { if (document.visibilityState === "visible") void recargar(); }, 4000); return () => clearInterval(x); }, [recargar]); // una conversación en curso se ve casi al momento
  return (
    <Pagina sobre="Inteligencia" titulo="Asistente comercial" nota="Centurionsito contesta en el WhatsApp institucional, conoce al cliente, le propone propiedades y lo deja listo para su asesora. Los asesores atienden en Omnicanal de 21Online, sin entrar a Salvia."
      accion={de.datos && (de.datos.paro
        ? <Orden hace={() => orden("/paro", { paro: false })} disabled={de.datos.paroFijo} listo="Se quitó el paro; el piloto sigue apagado">Quitar paro de emergencia</Orden>
        : <Orden tono="peligro" icono="pause" hace={() => orden("/paro", { paro: true })} listo="Todo quedó detenido">Paro de emergencia</Orden>)}>
      <Datos de={de}>{(p) => <div className="flex flex-col gap-5">
        {p.paro && <Aviso>El paro de emergencia está puesto{p.paroFijo ? " en Render (ZERNIO_EMERGENCY_STOP)" : ""}: no se lee ni se contesta nada.</Aviso>}
        {p.error && <Aviso>{p.error}</Aviso>}
        <Conversaciones />
        <Fichas />
        <Caso titulo="Prueba aislada" c={p.ensayo} vacio="Escriba como cliente para ver qué contestaría. Usa la IA y el inventario reales, y nada sale de Salvia."
          accion={<Orden hace={() => orden("/ensayo")} disabled={p.paro}>Empezar de nuevo</Orden>}
          pie={p.ensayo && <>
            <div className="row mt-4 flex-wrap" role="group" aria-label="Comandos de prueba">{COMANDOS.map((x) => <Orden key={x} hace={() => orden("/ensayo/mensajes", { texto: x, persona: false })} disabled={p.paro}>{x}</Orden>)}</div>
            <Formulario className="mt-4" boton="Enviar" alEnviar={(f) => orden("/ensayo/mensajes", { texto: valor(f, "texto"), persona: f.get("persona") === "on" })} alListo={(f) => f.reset()}>
            <Area name="texto" required maxLength={3000} aria-label="Mensaje de prueba" placeholder="Busco casa en Palmira, hasta 4 millones" />
            <Interruptor name="persona">Escribir como asesor, para ver que Centurionsito se calla</Interruptor>
            </Formulario>
          </>} />
        <div className="grid gap-5 lg:grid-cols-2">
          <Tarjeta titulo="Estado" accion={<Etiqueta tono={p.modo === "RESPONDE" ? "bien" : "normal"}>{MODOS[p.modo]}</Etiqueta>}>
            <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 text-sm">
              <dt className="muted">A quién atiende</dt><dd>{p.alcance === "TODOS" ? "A todos los clientes" : "Solo al teléfono de prueba"}</dd>
              <dt className="muted">Teléfono de prueba</dt><dd>{p.telefono ? `Termina en ${p.telefono}` : "Sin configurar"}</dd>
              <dt className="muted">Zernio</dt><dd>{p.faltan.length ? "Sin conectar" : p.error ? "Con error" : "Configurado"}</dd>
              <dt className="muted">Envío</dt><dd>{p.envia ? "Permitido" : "Bloqueado en Render"}</dd>
              <dt className="muted">Resumen a 21Online</dt><dd>{!p.notas?.permitidas ? "La credencial no tiene permiso para notas" : p.notas.solas ? "Se guarda solo como nota del prospecto" : "Solo cuando Dirección lo pide"}</dd>
              <dt className="muted">Inventario</dt><dd>{p.inventario.activas} propiedades activas{p.inventario.actualizado && `, al ${cuando(p.inventario.actualizado)}`}</dd>
              <dt className="muted">IA del piloto hoy</dt><dd>{usd(p.consumoHoy)}</dd>
            </dl>
            {p.faltan.length > 0 && <p className="mt-4 text-sm">Falta en Render: <span className="break-words">{p.faltan.join(", ")}</span></p>}
            <div className="row mt-5 flex-wrap">
              {p.notas?.permitidas && <Orden hace={() => orden("/notas", { solas: !p.notas!.solas })}>{p.notas.solas ? "Dejar de mandar el resumen a 21Online" : "Mandar siempre el resumen a 21Online"}</Orden>}
              {p.modo !== "RESPONDE" && <Boton tono="principal" disabled={p.paro || !p.envia || p.faltan.length > 0} onClick={() => setEnciende(true)}>Encender respuestas</Boton>}
              {p.modo !== "OBSERVA" && <Orden hace={() => orden("/modo", { modo: "OBSERVA" })} disabled={p.paro || p.faltan.length > 0}>Solo redactar</Orden>}
              {p.modo !== "APAGADO" && <Orden hace={() => orden("/modo", { modo: "APAGADO" })}>Apagar</Orden>}
              {p.alcance === "TODOS" ? <Orden hace={() => orden("/alcance", { alcance: "PILOTO" })} disabled={p.paro} listo="Volvió a atender solo al teléfono de prueba">Dejar solo la prueba</Orden> : <Boton disabled={p.paro || p.faltan.length > 0} onClick={() => setAbre(true)}>Abrir a todos los clientes</Boton>}
            </div>
          </Tarjeta>
          <Tarjeta titulo="Movimientos"><Eventos xs={p.eventos} /></Tarjeta>
        </div>
        <Caso titulo="Conversación del piloto" c={p.caso} vacio="Aún no se ha iniciado una prueba real."
          accion={<Orden hace={() => orden("/iniciar")} disabled={p.modo === "APAGADO"} listo="Prueba lista: ya puede escribir desde el teléfono autorizado">Iniciar prueba limpia</Orden>} />
        {enciende && <Dialogo titulo="Encender respuestas" alCerrar={() => setEnciende(false)}>
          <p>{p.alcance === "TODOS" ? "Centurionsito contestará desde el número institucional a todos los clientes que escriban a partir de ahora." : `Centurionsito contestará desde el número institucional, únicamente al teléfono que termina en ${p.telefono}. Nadie más recibe mensajes.`}</p>
          <Formulario className="mt-4" boton="Encender" alEnviar={() => orden("/modo", { modo: "RESPONDE" })} alListo={() => setEnciende(false)} />
        </Dialogo>}
        {abre && <Dialogo titulo="Abrir a todos los clientes" alCerrar={() => setAbre(false)}>
          <p>{p.modo === "RESPONDE" ? "Centurionsito contestará a todos los clientes que escriban al WhatsApp institucional a partir de ahora." : "Con «Solo redactar» verá qué contestaría a cada cliente, sin enviar nada."}</p>
          <p className="muted mt-3 text-sm">No entra donde ya escribió una persona, no contesta lo atrasado y se calla en cuanto conteste una asesora.</p>
          <Formulario className="mt-4" boton="Abrir a todos" alEnviar={() => orden("/alcance", { alcance: "TODOS" })} alListo={() => setAbre(false)} />
        </Dialogo>}
      </div>}</Datos>
    </Pagina>
  );
}
