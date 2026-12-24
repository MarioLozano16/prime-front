"use client";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, ErrorApi } from "@/lib/api";
import type { OpcionSeleccion, SeleccionCliente } from "@/lib/tipos";
import { Icono } from "./Icono";
import { Tema } from "./Tema";
import { Aviso, Boton, claseBoton, Dialogo, Orden } from "./ui";

type Marca = "FAVORITA" | "DESCARTADA" | null;
const NUMEROS = ["", "Una propiedad elegida", "Dos propiedades elegidas", "Tres propiedades elegidas"];

/** Lo que abre el cliente desde WhatsApp: ve sus propiedades y marca las que le gustan, sin cuenta. */
export function Seleccion({ llave }: { llave: string }) {
  const ruta = `/seleccion/${encodeURIComponent(llave)}`;
  const [s, setS] = useState<SeleccionCliente | null>(null), [error, setError] = useState<ErrorApi | null>(null);
  const [marcas, setMarcas] = useState<Record<number, Marca>>({}), [comentario, setComentario] = useState(""), [enviada, setEnviada] = useState(false);
  const cargar = useCallback(async () => {
    try {
      const x = await api<SeleccionCliente>(ruta);
      setS(x); setError(null); setMarcas(Object.fromEntries(x.propiedades.map((p) => [p.numero, p.marca ?? null]))); setComentario(x.comentario ?? ""); setEnviada(x.respondida);
    } catch (e) { setError(e as ErrorApi); }
  }, [ruta]);
  useEffect(() => { void Promise.resolve().then(cargar); }, [cargar]);

  const hay = s?.propiedades.filter((p) => p.disponible) ?? [], con = (m: Marca) => hay.filter((p) => marcas[p.numero] === m).map((p) => p.numero);
  const si = con("FAVORITA"), no = con("DESCARTADA");
  const marcar = (n: number, m: Marca) => { setMarcas((a) => ({ ...a, [n]: a[n] === m ? null : m })); setEnviada(false); };
  const enviar = (ninguna: boolean) => async () => {
    await api(ruta, "POST", { favoritas: ninguna ? [] : si, descartadas: ninguna ? [] : no, ninguna, comentario: comentario.trim() || null });
    if (ninguna) setMarcas(Object.fromEntries(hay.map((p) => [p.numero, "DESCARTADA" as const])));
    setEnviada(true);
  };

  return (
    <div className="sel">
      <header className="selHead"><Image src="/logo.png" alt="CENTURY 21 JL Prime" width={1200} height={316} priority unoptimized /><Tema /></header>
      <main>
        {!s && !error && <p role="status" className="muted selEspera">Abriendo su selección… Puede tardar un minuto.</p>}
        {!s && error && <div className="selEspera"><h1>{error.estado === 404 ? "Este enlace ya no está disponible" : "No se pudo abrir"}</h1><p className="muted">{error.estado === 404 ? "Escríbanos por WhatsApp y con gusto le preparamos otra selección." : error.message}</p>{error.estado !== 404 && <Boton tono="principal" onClick={() => void cargar()}>Intentar de nuevo</Boton>}</div>}
        {s && <>
          <h1>{NUMEROS[s.propiedades.length] ?? "Propiedades elegidas"} para usted</h1>
          <p className="muted">{s.abierta ? "Vea las fotografías con calma y marque las que le interesen. Puede elegir más de una." : "Esta selección ya se cerró. Puede verla aquí y seguir la conversación por WhatsApp."}</p>
          <div className="selLista">{s.propiedades.map((p) => <Tarjeta key={p.numero} p={p} ruta={ruta} marca={marcas[p.numero] ?? null} marcar={s.abierta ? (m) => marcar(p.numero, m) : null} />)}</div>
          {s.abierta && hay.length > 0 && <>
            <label className="selNota">¿Algo que debamos saber? <span className="muted">Opcional</span>
              <textarea rows={3} maxLength={500} value={comentario} placeholder="Por ejemplo: prefiero un jardín más grande" onChange={(e) => { setComentario(e.target.value); setEnviada(false); }} />
            </label>
            <div className="selPie">
              <div className="selPieDentro">
                <p role="status">{enviada ? <><Icono n="check" /><b>Recibimos su selección.</b> Puede continuar por WhatsApp.</> : si.length ? `Sus favoritas: ${si.map((n) => String(n).padStart(2, "0")).join(", ")}` : "Marque sus favoritas"}</p>
                {!enviada && <>
                  <Orden hace={enviar(true)} disabled={si.length > 0}>Ninguna me convenció</Orden>
                  <Orden tono="principal" hace={enviar(false)} disabled={!si.length && !no.length}>Enviar mi selección</Orden>
                </>}
              </div>
            </div>
          </>}
        </>}
      </main>
    </div>
  );
}

function Tarjeta({ p, ruta, marca, marcar }: { p: OpcionSeleccion; ruta: string; marca: Marca; marcar: ((m: Marca) => void) | null }) {
  const [ver, setVer] = useState(false), num = String(p.numero).padStart(2, "0"), fotos = p.fotos ?? [];
  if (!p.disponible) return <article className="selCard"><div className="selCuerpo"><h2><span>{num}</span> {p.titulo}</h2><Aviso>Esta propiedad ya no está disponible.</Aviso></div></article>;
  return (
    <article className={`selCard ${marca === "FAVORITA" ? "si" : marca === "DESCARTADA" ? "no" : ""}`} aria-label={`${num} ${p.titulo}`}>
      <Galeria fotos={fotos} titulo={p.titulo} />
      <div className="selCuerpo">
        <h2><span>{num}</span> {p.titulo}</h2>
        <p className="selPrecio">{p.precio}</p>
        {!!p.medidas?.length && <p className="selMedidas">{p.medidas.join(" · ")}</p>}
        {!!p.destaca?.length && <><h3>Destaca por</h3><ul>{p.destaca.map((d) => <li key={d}>{d}</li>)}</ul></>}
        <h3>A considerar</h3><p className="muted">{p.considerar}</p>
        <div className="selLigas">
          {fotos.length > 0 && <Boton onClick={() => setVer(true)}><Icono n="expand" t={16} />Ver fotografías</Boton>}
          <a className={claseBoton()} href={`/api/v1${ruta}/fichas/${p.numero}`} download><Icono n="file-text" t={16} />Descargar ficha PDF</a>
        </div>
        {marcar && <div className="selVoto">
          <button type="button" aria-pressed={marca === "FAVORITA"} className="si" onClick={() => marcar("FAVORITA")}><span aria-hidden="true">{marca === "FAVORITA" ? "♥" : "♡"}</span> Me interesa</button>
          <button type="button" aria-pressed={marca === "DESCARTADA"} className="no" onClick={() => marcar("DESCARTADA")}><Icono n="x" t={16} /> La descarto</button>
        </div>}
        <p className="muted selClave">Clave {p.clave}</p>
      </div>
      {ver && <Dialogo titulo={p.titulo} alCerrar={() => setVer(false)}><div className="selTodas">{fotos.map((f, i) => <Image key={f} src={f} alt={`Fotografía ${i + 1} de ${fotos.length}`} width={1200} height={900} loading="lazy" unoptimized referrerPolicy="no-referrer" />)}</div></Dialogo>}
    </article>
  );
}

function Galeria({ fotos, titulo }: { fotos: string[]; titulo: string }) {
  const tira = useRef<HTMLDivElement>(null), [i, setI] = useState(0);
  if (!fotos.length) return <div className="selFotos"><span className="sinfoto"><Icono n="house" t={40} /></span></div>;
  const ir = (n: number) => { const t = tira.current; t?.scrollTo({ left: n * t.clientWidth, behavior: "smooth" }); };
  return (
    <div className="selFotos">
      <div ref={tira} className="selTira" tabIndex={0} role="group" aria-label={`Fotografías de ${titulo}`} onScroll={(e) => setI(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        {fotos.map((f, n) => <Image key={f} src={f} alt={`${titulo}, fotografía ${n + 1}`} width={1200} height={900} loading={n ? "lazy" : "eager"} unoptimized referrerPolicy="no-referrer" />)}
      </div>
      {fotos.length > 1 && <>
        <button type="button" className="selFlecha izq" aria-label="Fotografía anterior" disabled={i === 0} onClick={() => ir(i - 1)}><Icono n="chevron-left" /></button>
        <button type="button" className="selFlecha der" aria-label="Fotografía siguiente" disabled={i === fotos.length - 1} onClick={() => ir(i + 1)}><Icono n="chevron-right" /></button>
        <span className="selCuenta">{i + 1} / {fotos.length}</span>
      </>}
    </div>
  );
}
