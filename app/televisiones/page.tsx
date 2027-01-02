"use client";
import { useEffect, useState } from "react";
import { Ambiente } from "@/componentes/Ambiente";
import { Icono } from "@/componentes/Icono";
import { Aviso, Boton, Campo, Datos, Dialogo, Entrada, Etiqueta, Formulario, Interruptor, notificar, Orden, Pagina, Tarjeta, Vacio, valor } from "@/componentes/ui";
import { api } from "@/lib/api";
import { cuando, hace } from "@/lib/formato";
import { codigo, comoEsta, mide, PASOS, type Paso, type Solicitud, type Televisiones, type Televisor } from "@/lib/televisiones";
import { useAccion, useDatos } from "@/lib/usar";

/** El QR trae el código después del «#»: esa parte no viaja a ningún servidor ni queda en registros. */
const delQr = () => codigo(decodeURIComponent(location.hash.slice(1)));

export default function Gestion() {
  const de = useDatos<Televisiones>("/televisiones"), [vincula, setVincula] = useState<string | null>(() => delQr() || null), [id, setId] = useState<string | null>(null);
  useEffect(() => {
    const ver = () => { const c = delQr(); if (!c) return; setVincula(c); history.replaceState(null, "", location.pathname); };
    if (location.hash) history.replaceState(null, "", location.pathname);
    addEventListener("hashchange", ver); return () => removeEventListener("hashchange", ver);
  }, []);
  const t = de.datos?.televisiones.find((x) => x.id === id);
  return (
    <Pagina sobre="Administración" titulo="Gestión de televisiones" nota="Las pantallas de la oficina. Cada una tiene su propio permiso y solo puede ver el tablero: nada más del CRM."
      accion={<Boton tono="principal" onClick={() => setVincula("")}><Icono n="plus" t={16} />Vincular televisión</Boton>}>
      <Datos de={de}>{(d) => {
        const suyas = d.televisiones.filter((x) => x.estado !== "REVOCADA"), fuera = d.televisiones.filter((x) => x.estado === "REVOCADA");
        return <>
          {!d.alDia && <p className="nota aviso mb-3">La última lectura de 21Online está atrasada. Las pantallas lo indican y se ponen al día solas; la lectura rápida empieza cuando hay una televisión encendida.</p>}
          <Tarjeta titulo="Televisiones">{!suyas.length ? <Vacio>Todavía no hay televisiones. En la televisión abran {location.host}/tv y escaneen el código que aparece.</Vacio> : <Filas xs={suyas} alDia={d.alDia} abrir={setId} />}</Tarjeta>
          {fuera.length > 0 && <Tarjeta titulo="Desvinculadas" className="mt-4"><Filas xs={fuera} alDia={d.alDia} abrir={setId} /></Tarjeta>}
        </>;
      }}</Datos>
      <Ambiente />
      {vincula !== null && <Vincular key={vincula} de={vincula} alCerrar={() => setVincula(null)} />}
      {t && <Ficha t={t} alDia={!!de.datos?.alDia} alCerrar={() => setId(null)} />}
    </Pagina>
  );
}

const Filas = ({ xs, alDia, abrir }: { xs: Televisor[]; alDia: boolean; abrir: (id: string) => void }) => <ul className="divide-y divide-line">{xs.map((t) => {
  const [texto, tono] = comoEsta(t, alDia);
  return <li key={t.id}><button type="button" aria-haspopup="dialog" onClick={() => abrir(t.id)} className="flex min-h-14 w-full flex-wrap items-center gap-3 py-3 text-left">
    <Icono n="monitor" /><span className="min-w-0 flex-1 basis-40"><b className="block break-words">{t.nombre}</b><span className="block break-words text-sm text-muted">{[t.ubicacion, t.vista_en ? `última conexión ${hace(t.vista_en)}` : "todavía no se conecta"].filter(Boolean).join(" · ")}</span></span>
    <Etiqueta tono={tono}>{texto}</Etiqueta><Icono n="chevron-right" t={16} /></button></li>;
})}</ul>;

function Vincular({ de, alCerrar }: { de: string; alCerrar: () => void }) {
  const [c, setC] = useState(de), [s, setS] = useState<Solicitud | null>(null), { hacer, ocupado, error } = useAccion();
  const buscar = () => hacer(async () => setS(await api<Solicitud>("/televisiones/solicitud", "POST", { codigo: c })));
  return <Dialogo titulo="Vincular televisión" alCerrar={alCerrar}>{!s ? <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); void buscar(); }}>
    <Campo etiqueta="Código de la televisión" ayuda="Son 8 letras y números. Cambia cada 5 minutos."><Entrada name="codigo" value={c} onChange={(e) => setC(codigo(e.target.value))} required minLength={9} autoCapitalize="characters" spellCheck={false} className="text-center text-2xl font-bold tracking-widest" /></Campo>
    {error && <Aviso>{error}</Aviso>}<Boton type="submit" tono="principal" disabled={ocupado}>{ocupado ? "Un momento…" : "Continuar"}</Boton></form>
    : <div className="flex flex-col gap-4">
      <p className="text-center text-3xl font-bold tracking-widest">{c}</p>
      <p className="muted text-center text-sm">{s.navegador} · pidió permiso a las {cuando(s.creada_en)}</p>
      <Formulario boton="Autorizar televisión" icono="check" alEnviar={(f) => api("/televisiones/autorizar", "POST", { codigo: c, nombre: valor(f, "nombre"), ubicacion: valor(f, "ubicacion") })} alListo={() => { notificar("Televisión autorizada: la pantalla se abre en unos segundos"); alCerrar(); }}>
        <Campo etiqueta="Nombre"><Entrada name="nombre" required maxLength={60} placeholder="TV Recepción" /></Campo>
        <Campo etiqueta="Ubicación (opcional)"><Entrada name="ubicacion" maxLength={80} placeholder="Planta baja" /></Campo>
        <Interruptor required>El código {c} es el que se ve ahora en la televisión</Interruptor>
      </Formulario>
      <Orden tono="peligro" icono="x" hace={async () => { await api("/televisiones/rechazar", "POST", { codigo: c }); notificar("Solicitud rechazada"); alCerrar(); }}>Rechazar solicitud</Orden>
    </div>}</Dialogo>;
}

const SEGUROS = {
  suspender: ["Suspender", "Dejará de mostrar información hasta que la reactiven. No hay que volver a vincularla."],
  desvincular: ["Desvincular", "Pierde el permiso de inmediato y habrá que vincularla otra vez con un código. Úsenlo si se vendió, se cambió o la robaron."],
} as const;
function Ficha({ t, alDia, alCerrar }: { t: Televisor; alDia: boolean; alCerrar: () => void }) {
  const h = useDatos<Paso[]>(`/televisiones/${t.id}/historial`), [seguro, setSeguro] = useState<keyof typeof SEGUROS | null>(null);
  const manda = (a: string) => () => api(`/televisiones/${t.id}/${a}`, "POST"), viva = t.estado !== "REVOCADA", si = (x: boolean | null) => (x === null ? "Sin dato" : x ? "Sí" : "No");
  const datos: [string, string][] = [["Estado", comoEsta(t, alDia)[0]], ["Última conexión", t.vista_en ? cuando(t.vista_en) : "Todavía no se conecta"], ["Datos que muestra", t.datos_en ? `De las ${cuando(t.datos_en)}` : "Sin dato"], ["Equipo", t.navegador], ["Pantalla", mide(t.pantalla)], ["Sonido activado", si(t.sonido)], ["Pantalla completa", si(t.completa)],
    ["Vinculada", `${cuando(t.autorizada_en)}, por ${t.autorizada_por}`], ["Versión", t.version ?? "Sin dato"], ["Identificador", t.id.slice(0, 8)]];
  return <Dialogo titulo={t.nombre} alCerrar={alCerrar}><div className="flex flex-col gap-4">
    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm">{datos.map(([k, v]) => <div key={k} className="contents"><dt className="text-muted">{k}</dt><dd className="break-words">{v}</dd></div>)}</dl>
    {viva && t.orden && <p className="muted text-sm">{t.orden === "RECARGAR" ? "Recarga" : "Actualización"} pedida {hace(t.orden_en!)}: {t.orden_hecha_en ? "la televisión ya la recibió." : "falta que la televisión la reciba. Si no está conectada, se cancela en 10 minutos."}</p>}
    {viva && !seguro && <div className="flex flex-wrap gap-2">
      {t.estado === "ACTIVA" ? <><Orden icono="refresh-cw" listo="Pedido: tarda unos segundos" hace={manda("actualizar")}>Actualizar datos</Orden><Orden icono="rotate-ccw" listo="Pedido: tarda unos segundos" hace={manda("recargar")}>Recargar pantalla</Orden><Boton onClick={() => setSeguro("suspender")}><Icono n="pause" t={16} />Suspender</Boton></>
        : <Orden tono="principal" icono="play" listo="Televisión reactivada" hace={manda("reactivar")}>Reactivar</Orden>}
      <Boton tono="peligro" onClick={() => setSeguro("desvincular")}><Icono n="x" t={16} />Desvincular</Boton></div>}
    {seguro && <div className="nota aviso flex-col items-start"><p><b>¿{SEGUROS[seguro][0]} «{t.nombre}»?</b> {SEGUROS[seguro][1]}</p><div className="flex flex-wrap gap-2">
      <Orden tono="peligro" listo={seguro === "suspender" ? "Televisión suspendida" : "Televisión desvinculada"} hace={async () => { await manda(seguro)(); setSeguro(null); }}>Sí, {SEGUROS[seguro][0].toLowerCase()}</Orden><Boton onClick={() => setSeguro(null)}>Cancelar</Boton></div></div>}
    {viva && <Formulario boton="Guardar" tono="normal" listo="Guardado" alEnviar={(f) => api(`/televisiones/${t.id}`, "PUT", { nombre: valor(f, "nombre"), ubicacion: valor(f, "ubicacion") })}>
      <Campo etiqueta="Nombre"><Entrada name="nombre" required maxLength={60} defaultValue={t.nombre} /></Campo><Campo etiqueta="Ubicación"><Entrada name="ubicacion" maxLength={80} defaultValue={t.ubicacion} /></Campo></Formulario>}
    <Datos de={h}>{(ps) => <><h3>Historial</h3><ul className="flex flex-col gap-2 text-sm">{ps.map((p, i) => <li key={i}><span className="text-muted">{cuando(p.en)} · {p.quien}</span><span className="block break-words">{PASOS[p.accion] ?? p.accion}{p.accion === "TV_CAMBIO" && `: ${p.detalle}`}</span></li>)}</ul></>}</Datos>
  </div></Dialogo>;
}
