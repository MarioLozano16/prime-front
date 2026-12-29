"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { api, ErrorApi } from "@/lib/api";
import { grupo } from "@/lib/embudo";
import { dinero, PROPIEDADES } from "@/lib/formato";
import type { Fila, Propiedad } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";
import { Icono } from "./Icono";
import { claseBoton, Datos, Dialogo, Etiqueta, Vacio } from "./ui";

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
  if (p.recamaras == null && p.banos == null && p.superficieM2 == null) return null;
  return (
    <div className={className}>
      {p.recamaras != null && <span><Icono n="bed-double" t={16} />{p.recamaras} {corto ? "rec." : p.recamaras === 1 ? "recámara" : "recámaras"}</span>}
      {p.banos != null && <span><Icono n="bath" t={16} />{p.banos} {p.banos === 1 ? "baño" : "baños"}</span>}
      {p.superficieM2 != null && <span><Icono n="ruler" t={16} />{p.superficieM2.toLocaleString("es-MX")} m²</span>}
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

export function VerPropiedad({ p, captador, alEditar, alCerrar }: { p: Propiedad; captador?: string; alEditar?: () => void; alCerrar: () => void }) {
  const leads = useDatos<Fila[]>("/leads");
  return (
    <Dialogo titulo={p.titulo} alCerrar={alCerrar}>
      <div className="ag-detail">
        <Galeria p={p} sube={!!alEditar} />
        <div className="ag-line"><span className="min-w-0 break-words">{p.tipo} · {p.zona}</span><small className="muted">ID {p.clave}{p.origenId && ` · 21Online ${p.origenId}`}</small></div>
        <Precio p={p} />
        <div className="mt-3"><Medidas p={p} /></div>
        <p className="mb-3 flex flex-wrap gap-2"><Etiqueta tono={p.estado === "ACTIVA" ? "bien" : "aviso"}>{PROPIEDADES[p.estado]}</Etiqueta><Etiqueta>{operacion(p)}</Etiqueta></p>
        {p.caracteristicas && <p className="mb-3 whitespace-pre-wrap break-words">{p.caracteristicas}</p>}
        {p.descripcion && <p className="mb-3 whitespace-pre-wrap break-words">{p.descripcion}</p>}
        <De21 id={p.id} />
        {captador && <p className="muted mb-4">Captador: {captador}</p>}
        <h3>Prospectos interesados</h3>
        <Datos de={leads}>{(ls) => {
          const xs = ls.filter((l) => l.propiedadId === p.id);
          return xs.length ? xs.map((l) => <Link key={l.id} href={`/clientes/${l.id}`} className="ag-line border-b border-line py-3"><b>{l.cliente}</b><span className="muted">{grupo(l.etapa).nombre} <Icono n="chevron-right" t={15} /></span></Link>) : <Vacio>Sin prospectos vinculados.</Vacio>;
        }}</Datos>
        <div className="mt-4 flex flex-wrap gap-2">
          {alEditar && <button type="button" className={claseBoton()} onClick={alEditar}><Icono n="square-pen" t={16} />Editar</button>}
          {p.fichaUrl?.startsWith("https://") && <a href={p.fichaUrl} target="_blank" rel="noopener noreferrer" className={claseBoton()}>Abrir ficha <Icono n="arrow-up-right" t={16} /></a>}
          <Link href="/agenda" className={claseBoton("principal")}><Icono n="calendar-days" t={17} />Ver agenda</Link>
        </div>
      </div>
    </Dialogo>
  );
}
