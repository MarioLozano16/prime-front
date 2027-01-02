"use client";
import { useState } from "react";
import { useYo } from "@/componentes/Sesion";
import { Aviso, Boton, Datos, Dialogo, Etiqueta, Formulario, Tarjeta } from "@/componentes/ui";
import { api } from "@/lib/api";
import { cuando, usd } from "@/lib/formato";
import { ESTADOS_ACCESO, MODOS, type Modo, type ResumenInterno } from "@/lib/interno";
import { configura } from "@/lib/permisos";
import { useDatos } from "@/lib/usar";

const PASOS: Record<Modo, [string, string]> = {
  ACTIVO: ["Activar", "Contestará a todas las personas con acceso activo."], PRUEBAS: ["Modo de pruebas", "Contestará solo a las personas marcadas como «de prueba»."], PAUSA: ["Pausar", "Dejará de contestar. Los accesos y la configuración se conservan."],
  MANTENIMIENTO: ["Mantenimiento", "Contestará solo el aviso de mantenimiento."], APAGADO: ["Apagar", "Dejará de atender por completo."],
};
export function Cifra({ t, n, nota }: { t: string; n: React.ReactNode; nota?: string }) {
  return <div className="min-w-0 rounded-[10px] bg-soft px-4 py-3"><span className="text-sm text-muted">{t}</span><b className="block break-words text-xl">{n}</b>{nota && <small className="text-muted">{nota}</small>}</div>;
}
export function Resumen() {
  const yo = useYo(), de = useDatos<ResumenInterno>("/asistente"), [pide, setPide] = useState<Modo | "ENVIAR" | "PARAR" | null>(null);
  return <Datos de={de}>{(r) => {
    const modo = pide && pide !== "ENVIAR" && pide !== "PARAR" ? pide : null;
    return <div className="flex flex-col gap-4">
      {!r.encendido && <Aviso>Falta conectar su número de WhatsApp. No recibe ni contesta mensajes; el simulador sí funciona.</Aviso>}
      <Tarjeta titulo="Estado" accion={<span className="flex flex-wrap gap-2"><Etiqueta tono={r.estado === "ACTIVO" ? "bien" : r.estado === "APAGADO" ? "normal" : "aviso"}>{MODOS[r.estado]}</Etiqueta><Etiqueta tono={r.envia ? "bien" : "normal"}>{r.envia ? "Envía respuestas" : "Sin envíos"}</Etiqueta></span>}>
        {r.pruebasFijas && r.estadoPedido === "ACTIVO" && <p className="mb-3">Se pidió activarlo, pero Render lo mantiene en pruebas (INTERNAL_ASSISTANT_TEST_MODE).</p>}
        {r.faltan.length > 0 && <div className="mb-4"><p className="text-muted">Falta en Render:</p><ul className="ml-5 list-disc">{r.faltan.map((f) => <li key={f} className="break-all">{f}{f === "INTERNAL_ASSISTANT_SHARED_NUMBER" && ": para usar el mismo número de las fichas. Los botones y respuestas de una ficha siguen con su flujo de siempre"}</li>)}</ul></div>}
        {configura(yo) && <div className="flex flex-wrap gap-2">
          {(Object.keys(PASOS) as Modo[]).filter((m) => m !== r.estadoPedido).map((m) => <Boton key={m} tono={m === "APAGADO" ? "peligro" : "normal"} onClick={() => setPide(m)}>{PASOS[m][0]}</Boton>)}
          {r.enviosPermitidos ? <Boton tono="peligro" onClick={() => setPide("PARAR")}>Detener envíos</Boton> : <Boton onClick={() => setPide("ENVIAR")}>Permitir envíos</Boton>}
        </div>}
      </Tarjeta>
      <Tarjeta titulo="Conexiones"><div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Cifra t="Número" n={r.numero ?? "Sin confirmar"} nota={r.compartido ? "El mismo de las fichas" : undefined} /><Cifra t="WhatsApp de Meta" n={r.meta === "LISTO" ? "Conectado" : r.meta === "APAGADO" ? "Sin encender" : "Llave rechazada"} /><Cifra t="OpenAI" n={r.openai ? "No disponible" : "Disponible"} nota={r.openai ?? undefined} /><Cifra t="Prospectos de 21Online" n={r.prospectos ? cuando(r.prospectos) : "Sin dato"} nota="Última lectura" />
        <Cifra t="Herramientas" n={`${r.herramientasActivas} de ${r.herramientas}`} nota="encendidas" /><Cifra t="Solicitudes por revisar" n={r.solicitudes} /><Cifra t="Consultas del mes" n={r.mensajesMes} nota={`${r.rechazadosMes} no atendidas`} /><Cifra t="Última actividad" n={r.ultimaActividad ? cuando(r.ultimaActividad) : "Ninguna este mes"} />
      </div></Tarjeta>
      <Tarjeta titulo="Hoy"><div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Cifra t="Mensajes" n={r.mensajesHoy} nota={`${r.personasHoy} personas`} /><Cifra t="Respuestas enviadas" n={r.enviadosHoy} nota={`${r.retenidos} retenidas · ${r.enviosFallidos} fallidas`} /><Cifra t="Números no autorizados" n={r.desconocidosHoy} nota={`${r.bloqueadosHoy} bloqueos por otros motivos`} /><Cifra t="Gasto de IA" n={usd(r.gastoHoy)} nota={`de ${usd(r.topeDia)} al día`} />
        <Cifra t="Gasto del mes" n={usd(r.gastoMes)} nota={`de ${usd(r.topeMes)}`} /><Cifra t="Respuestas sin IA disponible" n={r.sinIaHoy} /><Cifra t="Mensajes con falla" n={r.fallasHoy} /><Cifra t="Inventario leído" n={r.inventario ? cuando(r.inventario) : "Sin dato"} />
      </div></Tarjeta>
      <Tarjeta titulo="Preparación"><ul className="ml-5 list-disc"><li>Accesos: {r.accesos.length ? r.accesos.map((a) => `${a.total} ${ESTADOS_ACCESO[a.estado].toLowerCase()}`).join(", ") : "nadie todavía"}</li><li>Instrucciones publicadas: {r.instruccion ? `versión ${r.instruccion}` : "ninguna"}</li><li>Documentos publicados: {r.documentos}</li></ul></Tarjeta>
      {modo && <Dialogo titulo={`¿${PASOS[modo][0]} el asistente interno?`} alCerrar={() => setPide(null)}><Formulario boton="Sí, continuar" alListo={() => setPide(null)} alEnviar={() => api("/asistente/estado", "POST", { estado: modo })}><p>{PASOS[modo][1]} Queda en la auditoría.</p></Formulario></Dialogo>}
      {(pide === "ENVIAR" || pide === "PARAR") && <Dialogo titulo={pide === "ENVIAR" ? "¿Permitir envíos?" : "¿Detener todos los envíos?"} alCerrar={() => setPide(null)}><Formulario boton="Sí, continuar" tono={pide === "PARAR" ? "peligro" : "principal"} alListo={() => setPide(null)} alEnviar={() => api("/asistente/envios", "POST", { envia: pide === "ENVIAR" })}>
        <p>{pide === "ENVIAR" ? "Las respuestas podrán salir por WhatsApp si Render también lo permite. Solo se contesta a quien escribió." : "Nada saldrá por WhatsApp. Lo que estaba por salir se retiene y no se manda después."}</p></Formulario></Dialogo>}
    </div>;
  }}</Datos>;
}
