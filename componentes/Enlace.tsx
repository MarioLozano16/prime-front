"use client";
import { useEffect, useRef, useState } from "react";
import { claveDe, enlace, llevaLiga, mensaje, PLANTILLAS, problema, sinEnlace } from "@/lib/enlaces";
import { api } from "@/lib/api";
import { dirige } from "@/lib/permisos";
import type { Propiedad } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";
import { useYo } from "./Sesion";
import qrcode from "@/public/tv/js/qrcode.js";
import { Icono } from "./Icono";
import { Area, Aviso, Boton, Campo, claseBoton, Datos, Entrada, Formulario, Interruptor, Lista, notificar, Vacio } from "./ui";

const copiar = (t: string, dice: string) => navigator.clipboard.writeText(t).then(() => notificar(dice), () => notificar("No se pudo copiar: selecciónenlo a mano"));
/** El código se dibuja en este equipo: no se manda a ningún servicio. */
function Codigo({ url, clave }: { url: string; clave: string }) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const q = qrcode(0, "M"), c = lienzo.current!, x = c.getContext("2d")!; q.addData(url); q.make();
    const n = q.getModuleCount(), k = Math.max(8, Math.ceil(1000 / (n + 8))); c.width = c.height = (n + 8) * k; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.fillStyle = "#000";
    for (let f = 0; f < n; f++) for (let i = 0; i < n; i++) if (q.isDark(f, i)) x.fillRect((i + 4) * k, (f + 4) * k, k, k);
  }, [url]);
  const bajar = () => { const a = document.createElement("a"); a.href = lienzo.current!.toDataURL("image/png"); a.download = `QR-${clave}.png`; a.click(); };
  return <div className="flex flex-wrap items-center gap-4"><canvas ref={lienzo} role="img" aria-label={`Código QR del enlace de la ${clave}`} className="h-44 w-44 rounded-[10px] border border-line" />
    <div className="min-w-0 flex-1 basis-48"><p className="muted mb-3 text-sm">Para lonas, carteles y fichas. Pruébenlo con un teléfono antes de imprimir.</p><Boton onClick={bajar}><Icono n="arrow-down-right" t={16} />Descargar QR</Boton></div></div>;
}
/** El enlace de WhatsApp de una propiedad. No manda nada: solo prepara lo que escribirá el cliente. */
export function Enlace({ p, claves, captador }: { p: Propiedad; claves: string[]; captador?: string }) {
  const yo = useYo(), de = useDatos<{ numero?: string }>("/propiedades/whatsapp", false), no = sinEnlace(p), clave = claveDe(p);
  const [plantilla, setPlantilla] = useState(p.operacion === "RENTA" ? "renta" : "consulta"), [liga, setLiga] = useState(llevaLiga(clave)), ficha = p.fichaUrl?.startsWith("https://") ? p.fichaUrl : null, base = mensaje(plantilla, clave, liga ? ficha : null), [suyo, setSuyo] = useState<string | null>(null), texto = suyo ?? base;
  if (no) return <Aviso>{no}</Aviso>;
  const mal = problema(texto, clave, claves);
  return <Datos de={de}>{({ numero }) => {
    if (!numero) return <Vacio>Falta poner el WhatsApp de la oficina en Ajustes, en «Reglas del reparto».</Vacio>;
    const url = enlace(numero, texto);
    return <div className="flex flex-col gap-4">
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm"><dt className="text-muted">Clave en 21Online</dt><dd><b>{clave}</b></dd><dt className="text-muted">Operación</dt><dd>{p.operacion === "RENTA" ? "Renta" : "Venta"}</dd><dt className="text-muted">La captó</dt><dd>{captador ?? "No se ve en la ficha"}</dd><dt className="text-muted">Llega al</dt><dd>+{numero.replace(/^(52)(\d{3})(\d{3})(\d{4})$/, "$1 $2 $3 $4")}</dd></dl>
      <Campo etiqueta="Para qué es"><Lista value={plantilla} onChange={(e) => { setPlantilla(e.target.value); setSuyo(null); }} opciones={PLANTILLAS.map(([k, t]) => [k, t])} /></Campo>
      {ficha && <Interruptor checked={liga} onChange={(e) => { setLiga(e.target.checked); setSuyo(null); }}>Agregar la liga de la ficha</Interruptor>}
      <Campo etiqueta="Mensaje que enviará el cliente" ayuda="Lo pueden cambiar, pero la clave se queda. Una sola propiedad por mensaje."><Area rows={4} maxLength={600} value={texto} onChange={(e) => setSuyo(e.target.value)} /></Campo>
      {suyo !== null && <Boton className="self-start" onClick={() => setSuyo(null)}><Icono n="rotate-ccw" t={16} />Volver al mensaje sugerido</Boton>}
      {!p.claveGi && <Aviso>Clave sin verificar: falta la GI que muestra su ficha en 21Online, así que no se garantiza que el cliente le llegue a quien captó la propiedad.{p.giSinVerificar && ` Un anuncio dice que es la ${p.giSinVerificar}; compruébenla en 21Online antes de usarla.`}</Aviso>}
      {!p.claveGi && dirige(yo) && <Formulario boton="Guardar clave" listo="Clave guardada" alEnviar={(f) => api(`/propiedades/${p.id}/ficha21`, "PUT", { claveGi: String(f.get("gi")).trim().toUpperCase() })}><Campo etiqueta="Clave GI de la ficha" ayuda="Cópienla de la ficha abierta en 21Online, no de un anuncio."><Entrada name="gi" required pattern="\s*[Gg][Ii]-[0-9]{5,9}\s*" title="GI- y de 5 a 9 números" placeholder="GI-" /></Campo></Formulario>}
      {mal ? <Aviso>{mal}</Aviso> : <>
        <p className="break-all rounded-[10px] bg-soft px-4 py-3 text-sm" aria-label="Enlace de WhatsApp">{url}</p>
        <div className="flex flex-wrap gap-2"><Boton tono="principal" onClick={() => copiar(url, "Enlace copiado")}>Copiar enlace</Boton><Boton onClick={() => copiar(texto, "Mensaje copiado")}>Copiar mensaje</Boton><a className={claseBoton()} href={url} target="_blank" rel="noopener noreferrer">Ver en WhatsApp <Icono n="arrow-up-right" t={16} /></a>
          {typeof navigator !== "undefined" && "share" in navigator && <Boton onClick={() => void navigator.share({ title: p.titulo, url }).catch(() => undefined)}><Icono n="send" t={16} />Compartir</Boton>}{ficha && <Boton onClick={() => copiar(ficha, "Liga de la ficha copiada")}>Copiar liga de la ficha</Boton>}</div>
        <Codigo url={url} clave={clave} />
      </>}
      <p className="muted text-sm">Si el cliente borra la clave, o si ya tenía asesora, 21Online lo reparte de otra forma. En Messenger e Instagram la clave no se reconoce: usen anuncios que abran WhatsApp.</p>
    </div>;
  }}</Datos>;
}
