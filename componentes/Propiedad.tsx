"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { api, ErrorApi } from "@/lib/api";
import { grupo } from "@/lib/embudo";
import { dia, dinero, PROPIEDADES, rango } from "@/lib/formato";
import { captura, opera, publicita } from "@/lib/permisos";
import type { DetallePropiedad, Fila, Propiedad } from "@/lib/tipos";
import { clavesDe } from "@/lib/enlaces";
import { useDatos } from "@/lib/usar";
import { ClientesPara } from "./Coincidencias";
import { Enlace } from "./Enlace";
import { Frescura } from "./Frescura";
import { Icono } from "./Icono";
import { useYo } from "./Sesion";
import { Boton, claseBoton, Datos, Dialogo, Etiqueta, Orden, Vacio } from "./ui";

/** El inventario cambia poco: fuera de su propia pantalla se pide una vez. */
export const usePropiedades = () => useDatos<Propiedad[]>("/propiedades", false);

/** La foto autorizada o, si no hay (o no carga), un marcador neutro. */
export function Foto({ p, alt = "", t = 28 }: { p?: Pick<Propiedad, "fotoUrl"> | null; alt?: string; t?: number }) {
  const [mala, setMala] = useState<string | null>(null), url = p?.fotoUrl?.startsWith("https://") ? p.fotoUrl : null;
  if (!url || url === mala) return <span className="sinfoto"><Icono n="house" t={t} /></span>;
  return <span className="foto"><Image src={url} alt={alt} fill sizes="50vw" unoptimized referrerPolicy="no-referrer" onError={() => setMala(url)} /></span>;
}
export const operacion = (p: Propiedad) => (p.operacion === "RENTA" ? "Renta" : "Venta");
export const Precio = ({ p }: { p: Propiedad }) => <div className="ag-price">{dinero(p.precio)} <small>{p.moneda}{p.operacion === "RENTA" && " / mes"}</small></div>;
export function Medidas({ p, corto, className = "ag-specs" }: { p: Propiedad; corto?: boolean; className?: string }) {
  // «superficieM2» puede ser cualquiera de las dos: solo se usa si no se sabe cuál es.
  const m2 = [[p.construccion, corto ? "const." : "de construcción"], [p.terreno, corto ? "terr." : "de terreno"]].filter((x): x is [number, string] => x[0] != null); if (!m2.length && p.superficieM2 != null) m2.push([p.superficieM2, ""]);
  if (p.recamaras == null && p.banos == null && p.estacionamientos == null && !m2.length) return null;
  return (
    <div className={className}>
      {p.recamaras != null && <span><Icono n="bed-double" t={16} />{p.recamaras} {corto ? "rec." : p.recamaras === 1 ? "recámara" : "recámaras"}</span>}
      {p.banos != null && <span><Icono n="bath" t={16} />{p.banos} {p.banos === 1 ? "baño" : "baños"}</span>}
      {m2.map(([n, de]) => <span key={de}><Icono n="ruler" t={16} />{n.toLocaleString("es-MX")} m² {de}</span>)}
      {!corto && p.estacionamientos != null && <span>{p.estacionamientos} {p.estacionamientos === 1 ? "estacionamiento" : "estacionamientos"}</span>}
    </div>
  );
}

/** Las fotos del celular pesan mucho: se achican aquí, antes de subirlas. */
async function achicar(f: File): Promise<Blob> {
  const i = await createImageBitmap(f), k = Math.min(1, 2000 / Math.max(i.width, i.height)), c = document.createElement("canvas");
  c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext("2d")!.drawImage(i, 0, 0, c.width, c.height); i.close();
  return new Promise((ok, mal) => c.toBlob((b) => (b ? ok(b) : mal(new Error())), "image/jpeg", 0.85));
}
function SubirFotos({ p, alSubir }: { p: Propiedad; alSubir: () => unknown }) {
  const [dice, setDice] = useState(""), [ocupado, setOcupado] = useState(false);
  const subir = async (fs: File[]) => {
    setOcupado(true); let n = 0;
    try {
      for (const f of fs) {
        setDice(`Subiendo ${n + 1} de ${fs.length}…`);
        const b = await achicar(f).catch(() => { throw new ErrorApi(400, `No se pudo leer ${f.name}`); }), c = new FormData();
        c.append("archivo", b, "foto.jpg"); await api(`/propiedades/${p.id}/fotos`, "POST", c); n++;
      }
      setDice(n === 1 ? "Foto guardada." : `${n} fotos guardadas.`);
    } catch (e) { setDice(`${n ? `Se guardaron ${n}. ` : ""}${e instanceof ErrorApi ? e.message : "No se pudo subir. Intente otra vez"}`); }
    setOcupado(false); if (n) alSubir();
  };
  return (
    <div className="my-3">
      <label className="block">Agregar fotos <input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={ocupado} className="mt-1 block w-full" onChange={(e) => { const fs = [...(e.target.files ?? [])]; e.target.value = ""; if (fs.length) void subir(fs); }} /></label>
      <p className="muted" role="status">{dice}</p>
    </div>
  );
}
/** La portada y las demás fotos. */
function Galeria({ p, sube }: { p: Propiedad; sube: boolean }) {
  const { datos, recargar } = useDatos<string[]>(`/propiedades/${p.id}/fotos`, false), [cual, setCual] = useState(0), xs = datos ?? [];
  const subir = sube && <SubirFotos p={p} alSubir={recargar} />;
  if (xs.length < 2) return <><Foto p={xs.length ? { fotoUrl: xs[0] } : p} alt={p.titulo} t={44} />{subir}</>;
  const mueve = (n: number) => setCual((c) => (c + n + xs.length) % xs.length);
  return (
    <>
      <Foto p={{ fotoUrl: xs[cual] }} alt={`${p.titulo}, foto ${cual + 1}`} t={44} />
      <div className="my-2 flex items-center justify-between gap-2">
        <button type="button" className={claseBoton()} onClick={() => mueve(-1)}>Anterior</button><span className="muted" aria-live="polite">Foto {cual + 1} de {xs.length}</span><button type="button" className={claseBoton()} onClick={() => mueve(1)}>Siguiente</button>
      </div>
      {subir}
    </>
  );
}

/** Lo demás que 21Online tiene de la propiedad. Si no trae nada, no ocupa lugar. */
function De21({ id }: { id: number }) {
  const { datos } = useDatos<{ nombre: string; valor: string }[]>(`/propiedades/${id}/21online`, false);
  return datos?.length ? <section className="mb-3"><h3>Más datos de 21Online</h3><dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm">{datos.map((d) => <div key={d.nombre} className="contents"><dt className="text-muted">{d.nombre}</dt><dd className="break-words">{d.valor}</dd></div>)}</dl></section> : null;
}

const fecha = (t: string) => rango(dia(t), dia(t));
/** 21Online ya no informa si el precio se publica: lo que no se sabe no se le dice a un cliente. */
function PrecioPublico({ p }: { p: Propiedad }) {
  const puede = captura(useYo()), [oculto, setOculto] = useState(p.precioOculto), [sabe, setSabe] = useState(p.precioOcultoDe !== "SIN_DATO"); if (p.precioOculto === undefined || (!oculto && !puede)) return null;
  const guarda = (publico: boolean) => async () => { await api(`/propiedades/${p.id}/precio`, "PUT", { publico }); setOculto(!publico); setSabe(true); };
  return <div className="mb-3 flex flex-wrap items-center gap-2 text-sm"><span>{!sabe ? "No se sabe si el precio se publica: mientras tanto no se le dice a clientes ni se recomienda." : oculto ? "El precio no se publica." : "El precio se puede decir a clientes."}</span>
    {puede && (oculto || !sabe) && <Orden className="small" listo="Guardado" hace={guarda(true)}>Sí se puede decir</Orden>}{puede && (!oculto || !sabe) && <Orden className="small" listo="Guardado" hace={guarda(false)}>No se publica</Orden>}</div>;
}
/** De dónde sale, qué cambios de precio se conocen y qué otras se le parecen. */
function MasDeLaFicha({ p, alVer }: { p: Propiedad; alVer?: (id: number) => void }) {
  const de = useDatos<DetallePropiedad>(`/propiedades/${p.id}/detalle`, false);
  return <Datos de={de}>{(d) => <>
    <p className="muted mb-3 text-sm">{d.de21 ? `Fuente: 21Online${d.leida ? `, vista por última vez ${fecha(d.leida)}` : ""}` : "Fuente: capturada en Salvia"} · Última actualización: {fecha(p.actualizadaEn)}</p>
    <section className="mb-4"><h3>Cambios de precio</h3>
      {d.precios.length ? <ul className="mt-1 text-sm">{d.precios.map((x) => <li key={x.en + x.antes} className="break-words">{fecha(x.en)}: de {dinero(x.antes)} a <b>{dinero(x.despues)}</b> {p.moneda}{x.despues < x.antes ? " (bajó)" : " (subió)"}</li>)}</ul> : <p className="muted text-sm">Sin cambios registrados.</p>}
      {d.registroDesde && <p className="muted text-sm">Salvia los anota desde el {fecha(d.registroDesde)}; los anteriores no se conocen.</p>}
    </section>
    {d.parecidas.length > 0 && <section className="mb-4"><h3>Propiedades parecidas</h3>{d.parecidas.map((x) => { const dice = <><span className="min-w-0 break-words text-left"><b>{x.titulo}</b><small className="muted block">{x.zona} · {x.razones.join(", ")}</small></span><span>{dinero(x.precio)} {x.moneda}</span></>; return alVer ? <button key={x.id} type="button" className="ag-line w-full border-b border-line py-3" onClick={() => alVer(x.id)}>{dice}</button> : <div key={x.id} className="ag-line border-b border-line py-3">{dice}</div>; })}</section>}
  </>}</Datos>;
}

export function VerPropiedad({ p, captador = p.captador ?? undefined, claves, enlaza = false, alEditar, alVer, alCerrar }: { p: Propiedad; captador?: string; claves?: string[]; enlaza?: boolean; alEditar?: () => void; alVer?: (id: number) => void; alCerrar: () => void }) {
  const yo = useYo(), leads = useDatos<Fila[]>(publicita(yo) || enlaza ? null : `/leads?propiedad=${p.id}`), [enlazando, setEnlazando] = useState(enlaza), todas = useDatos<Propiedad[]>(enlazando && !claves ? "/propiedades" : null, false);
  if (enlazando) return <Dialogo titulo={`Enlace de WhatsApp · ${p.clave21 ?? p.clave}`} alCerrar={alCerrar}><div className="ag-detail"><p className="mb-3 break-words"><b>{p.titulo}</b><span className="muted block text-sm">{p.tipo} · {p.zona}</span></p><Enlace p={p} captador={captador} claves={claves ?? clavesDe(todas.datos ?? [], p.id)} />{!enlaza && <Boton className="mt-4" onClick={() => setEnlazando(false)}><Icono n="arrow-left" t={16} />Volver a la propiedad</Boton>}</div></Dialogo>;
  return (
    <Dialogo titulo={p.titulo} alCerrar={alCerrar}>
      <div className="ag-detail">
        <Galeria p={p} sube={!!alEditar} />
        <div className="ag-line"><span className="min-w-0 break-words">{p.tipo} · {p.zona}</span><small className="muted">ID {p.clave}{p.origenId && ` · 21Online ${p.origenId}`}</small></div>
        <Precio p={p} />
        <PrecioPublico p={p} />
        <Frescura de="Property" texto="Confirmen que siga disponible y su precio antes de ofrecerla." />
        <div className="mt-3"><Medidas p={p} /></div>
        <p className="mb-3 flex flex-wrap gap-2"><Etiqueta tono={p.estado === "ACTIVA" ? "bien" : "aviso"}>{PROPIEDADES[p.estado]}</Etiqueta><Etiqueta>{operacion(p)}</Etiqueta></p>
        {p.caracteristicas && <p className="mb-3 whitespace-pre-wrap break-words">{p.caracteristicas}</p>}
        {p.descripcion && <p className="mb-3 whitespace-pre-wrap break-words">{p.descripcion}</p>}
        <De21 id={p.id} />
        {captador && <p className="muted mb-4">Asesor en la ficha: {captador}. <small>No acredita quién tiene el contrato de captación.</small></p>}
        <MasDeLaFicha p={p} alVer={alVer} />
        {!publicita(yo) && <><h3>Prospectos que preguntaron por ella</h3>
        <Datos de={leads}>{(ls) => {
          const xs = ls.filter((l) => l.propiedadId === p.id);
          return xs.length ? xs.map((l) => <Link key={l.id} href={`/clientes/${l.id}`} className="ag-line border-b border-line py-3"><b>{l.cliente}</b><span className="muted">{grupo(l.etapa).nombre} <Icono n="chevron-right" t={15} /></span></Link>) : <Vacio>Sin prospectos vinculados.</Vacio>;
        }}</Datos></>}
        {opera(yo) && <ClientesPara id={p.id} />}
        <div className="mt-4 flex flex-wrap gap-2">
          {!yo.demo && <Boton tono="principal" onClick={() => setEnlazando(true)}><Icono n="message-circle" t={16} />Generar enlace de WhatsApp</Boton>}
          {alEditar && <button type="button" className={claseBoton()} onClick={alEditar}><Icono n="square-pen" t={16} />Editar</button>}
          {p.fichaUrl?.startsWith("https://") && <a href={p.fichaUrl} target="_blank" rel="noopener noreferrer" className={claseBoton()}>Abrir ficha <Icono n="arrow-up-right" t={16} /></a>}
          {!publicita(yo) && <Link href="/agenda" className={claseBoton(yo.demo ? "principal" : "normal")}><Icono n="calendar-days" t={17} />Ver agenda</Link>}
        </div>
      </div>
    </Dialogo>
  );
}
