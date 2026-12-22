"use client";
import Image from "next/image";
import { createContext, use, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { api, entrarDemo, ErrorApi, siSePierdeLaSesion } from "@/lib/api";
import { ROLES } from "@/lib/formato";
import type { Rol, Yo } from "@/lib/tipos";
import { encender } from "@/lib/vivo";
import { Icono } from "./Icono";
import { Tema } from "./Tema";
import { Aviso, Boton, Campo, Entrada, Formulario, Orden, valor } from "./ui";

type Estado = { que: "cargando" } | { que: "error"; texto: string } | { que: "fuera"; primerAdmin: boolean; demo: boolean } | { que: "dentro"; yo: Yo };
const Contexto = createContext<{ yo: Yo; entrar: (yo: Yo) => void; salir: () => Promise<void> } | null>(null);
export function useSesion() {
  const x = use(Contexto);
  if (!x) throw new Error("Hace falta una sesión");
  return x;
}
export const useYo = () => useSesion().yo;

export function Sesion({ children }: { children: ReactNode }) {
  const [e, poner] = useState<Estado>({ que: "cargando" });
  const entrar = useCallback((yo: Yo) => poner({ que: "dentro", yo }), []);

  const demo = useRef(false);
  const revisar = useCallback(async () => {
    try {
      const inicio = await api<{ primerAdmin: boolean; demo?: boolean }>("/auth/inicio");
      demo.current = !!inicio.demo;
      try { entrar(await api<Yo>("/auth/yo")); } catch (x) {
        if (!(x instanceof ErrorApi) || x.estado !== 401) throw x;
        poner({ que: "fuera", primerAdmin: inicio.primerAdmin, demo: demo.current });
      }
    } catch (x) { poner((a) => (a.que === "dentro" ? a : { que: "error", texto: (x as Error).message })); }
  }, [entrar]);

  useEffect(() => {
    siSePierdeLaSesion(() => poner((a) => (a.que === "dentro" ? { que: "fuera", primerAdmin: false, demo: demo.current } : a)));
    void Promise.resolve().then(revisar);
  }, [revisar]);

  const listo = e.que === "dentro" && !e.yo.debeCambiar, quien = e.que === "dentro" ? `${e.yo.id}-${e.yo.rol}` : "";
  useEffect(() => (listo ? encender() : undefined), [listo, quien]);
  // Otra pestaña pudo cambiar de usuario o de rol: al volver a esta se confirma quién es.
  useEffect(() => {
    if (!listo) return;
    const ver = () => { if (document.visibilityState === "visible") api<Yo>("/auth/yo").then(entrar, () => {}); };
    document.addEventListener("visibilitychange", ver);
    return () => document.removeEventListener("visibilitychange", ver);
  }, [listo, entrar]);

  async function salir() {
    await api("/auth/salir", "POST");
    location.reload(); // recarga completa: no queda nada del usuario anterior en memoria
  }

  if (e.que === "dentro" && !e.yo.debeCambiar) return <Contexto key={quien} value={{ yo: e.yo, entrar, salir }}>{children}</Contexto>;
  return (
    <main className="acGrid">
      <section className="acCover">
        <Icono n="house" className="acCasa" />
        <div className="acBrand"><Image src="/logo.png" alt="CENTURY 21 JL Prime" width={1200} height={316} priority unoptimized /></div>
        <div className="acFoot">CUERNAVACA &nbsp; / &nbsp; MORELOS</div>
      </section>
      <section className="acAccess">
        <Tema />
        <div>
          {e.que === "cargando" && <p role="status" className="muted">Conectando… La primera vez del día puede tardar un minuto.</p>}
          {e.que === "error" && <div className="flex flex-col gap-4"><h1>Sin conexión</h1><Aviso>{e.texto}</Aviso><Boton tono="principal" onClick={() => { poner({ que: "cargando" }); void revisar(); }}>Intentar de nuevo</Boton></div>}
          {e.que === "fuera" && e.demo && <EntrarDemo alEntrar={entrar} />}
          {e.que === "fuera" && (e.primerAdmin ? <PrimerAdmin alEntrar={entrar} /> : <Entrar alEntrar={entrar} segundo={e.demo} />)}
          {e.que === "dentro" && <>
            <div className="eyebrow">JL Prime · Primer acceso</div><h1>Cambie su contraseña</h1><p className="muted mb-6">La que tiene es temporal. Elija una propia para continuar.</p>
            <CambiarClave correo={e.yo.correo} alListo={entrar} />
            <Boton tono="texto" onClick={() => void salir().catch(() => location.reload())}>Salir</Boton>
          </>}
        </div>
      </section>
    </main>
  );
}

function EntrarDemo({ alEntrar }: { alEntrar: (yo: Yo) => void }) {
  return (
    <section>
      <div className="eyebrow">JL Prime · Acceso de demostración</div>
      <h1>Bienvenido</h1>
      <p className="muted">Elija un rol para probar sin contraseña. Todo lo que verá es ficticio.</p>
      <div className="acRoles">
        {(Object.keys(ROLES) as Rol[]).map((r) => <Orden key={r} tono={r === "ADMIN" ? "principal" : "normal"} icono={r === "ADMIN" ? "fingerprint" : undefined} hace={async () => alEntrar(await entrarDemo(r))}>{ROLES[r]}</Orden>)}
      </div>
    </section>
  );
}
function Entrar({ alEntrar, segundo }: { alEntrar: (yo: Yo) => void; segundo: boolean }) {
  return (
    <>
      {segundo ? <h2 className="mb-4 border-t border-line pt-6">Entrar con su cuenta</h2> : <><div className="eyebrow">JL Prime · Acceso</div><h1>Bienvenido</h1><p className="muted mb-6">Entre con su cuenta para continuar.</p></>}
      <Formulario boton="Entrar" icono="log-in" alEnviar={async (f) => alEntrar(await api<Yo>("/auth/entrar", "POST", { correo: valor(f, "correo"), clave: String(f.get("clave")) }))}>
        <Campo etiqueta="Correo"><Entrada name="correo" type="email" autoComplete="username" required maxLength={200} /></Campo>
        <Campo etiqueta="Contraseña"><Entrada name="clave" type="password" autoComplete="current-password" required maxLength={72} /></Campo>
      </Formulario>
    </>
  );
}
function PrimerAdmin({ alEntrar }: { alEntrar: (yo: Yo) => void }) {
  return (
    <>
      <h1>Crear el primer administrador</h1><p className="muted mb-6">Solo se hace una vez. Necesita el código temporal del servidor.</p>
      <Formulario boton="Crear y entrar" alEnviar={async (f) => alEntrar(await api<Yo>("/auth/primer-admin", "POST", {
        codigo: valor(f, "codigo"), nombre: valor(f, "nombre"), correo: valor(f, "correo"), clave: String(f.get("clave")),
      }))}>
        <Campo etiqueta="Código temporal"><Entrada name="codigo" type="password" autoComplete="off" required /></Campo>
        <Campo etiqueta="Nombre completo"><Entrada name="nombre" autoComplete="name" required maxLength={120} /></Campo>
        <Campo etiqueta="Correo"><Entrada name="correo" type="email" autoComplete="username" required maxLength={200} /></Campo>
        <Campo etiqueta="Contraseña" ayuda="Al menos 12 caracteres."><Entrada name="clave" type="password" autoComplete="new-password" required minLength={12} maxLength={72} /></Campo>
      </Formulario>
    </>
  );
}
export function CambiarClave({ correo, alListo }: { correo: string; alListo: (yo: Yo) => void }) {
  return (
    <Formulario boton="Cambiar contraseña" alEnviar={async (f) => {
      if (f.get("nueva") !== f.get("otra")) throw new Error("Las dos contraseñas nuevas no son iguales");
      alListo(await api<Yo>("/auth/clave", "POST", { actual: String(f.get("actual")), nueva: String(f.get("nueva")) }));
    }} alListo={(f) => f.reset()}>
      <input type="hidden" name="usuario" autoComplete="username" value={correo} readOnly />
      <Campo etiqueta="Contraseña actual"><Entrada name="actual" type="password" autoComplete="current-password" required maxLength={72} /></Campo>
      <Campo etiqueta="Contraseña nueva" ayuda="Al menos 12 caracteres."><Entrada name="nueva" type="password" autoComplete="new-password" required minLength={12} maxLength={72} /></Campo>
      <Campo etiqueta="Repita la nueva"><Entrada name="otra" type="password" autoComplete="new-password" required minLength={12} maxLength={72} /></Campo>
    </Formulario>
  );
}
