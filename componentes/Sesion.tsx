"use client";
import Image from "next/image";
import { createContext, use, useCallback, useEffect, useState, type ReactNode } from "react";
import { api, ErrorApi, siSePierdeLaSesion } from "@/lib/api";
import type { Yo } from "@/lib/tipos";
import { encender } from "@/lib/vivo";
import { Aviso, Boton, Campo, Entrada, Formulario, valor } from "./ui";

type Estado = { que: "cargando" } | { que: "error"; texto: string } | { que: "fuera"; primerAdmin: boolean } | { que: "dentro"; yo: Yo };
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

  const revisar = useCallback(async () => {
    try {
      const { primerAdmin } = await api<{ primerAdmin: boolean }>("/auth/inicio");
      try { entrar(await api<Yo>("/auth/yo")); } catch (x) {
        if (!(x instanceof ErrorApi) || x.estado !== 401) throw x;
        poner({ que: "fuera", primerAdmin });
      }
    } catch (x) { poner((a) => (a.que === "dentro" ? a : { que: "error", texto: (x as Error).message })); }
  }, [entrar]);

  useEffect(() => {
    siSePierdeLaSesion(() => poner((a) => (a.que === "dentro" ? { que: "fuera", primerAdmin: false } : a)));
    void Promise.resolve().then(revisar);
  }, [revisar]);

  const listo = e.que === "dentro" && !e.yo.debeCambiar, quien = e.que === "dentro" ? e.yo.id : 0;
  useEffect(() => (listo ? encender() : undefined), [listo, quien]);

  async function salir() {
    await api("/auth/salir", "POST");
    location.reload(); // recarga completa: no queda nada del usuario anterior en memoria
  }

  if (e.que === "dentro" && !e.yo.debeCambiar) return <Contexto value={{ yo: e.yo, entrar, salir }}>{children}</Contexto>;
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[400px] flex-col justify-center gap-6 px-5 py-10">
      <div className="rounded-2xl bg-black p-3"><Image src="/logo.png" alt="CENTURY 21 JL Prime" width={1200} height={316} priority unoptimized className="h-auto w-full" /></div>
      {e.que === "cargando" && <p role="status" className="text-center text-suave">Conectando… La primera vez del día puede tardar un minuto.</p>}
      {e.que === "error" && <><Aviso>{e.texto}</Aviso><Boton tono="oro" onClick={() => { poner({ que: "cargando" }); void revisar(); }}>Intentar de nuevo</Boton></>}
      {e.que === "fuera" && (e.primerAdmin ? <PrimerAdmin alEntrar={entrar} /> : <Entrar alEntrar={entrar} />)}
      {e.que === "dentro" && <>
        <div><h1 className="text-[28px] leading-tight">Cambia tu contraseña</h1><p className="mt-1 text-suave">La que tienes es temporal. Elige una tuya para continuar.</p></div>
        <CambiarClave correo={e.yo.correo} alListo={entrar} />
        <Boton tono="texto" onClick={() => void salir().catch(() => location.reload())}>Salir</Boton>
      </>}
    </main>
  );
}

function Entrar({ alEntrar }: { alEntrar: (yo: Yo) => void }) {
  return (
    <>
      <h1 className="text-[28px] leading-tight">Entrar</h1>
      <Formulario boton="Entrar" alEnviar={async (f) => alEntrar(await api<Yo>("/auth/entrar", "POST", { correo: valor(f, "correo"), clave: String(f.get("clave")) }))}>
        <Campo etiqueta="Correo"><Entrada name="correo" type="email" autoComplete="username" required maxLength={200} /></Campo>
        <Campo etiqueta="Contraseña"><Entrada name="clave" type="password" autoComplete="current-password" required maxLength={72} /></Campo>
      </Formulario>
    </>
  );
}
function PrimerAdmin({ alEntrar }: { alEntrar: (yo: Yo) => void }) {
  return (
    <>
      <div><h1 className="text-[28px] leading-tight">Crear el primer administrador</h1><p className="mt-1 text-suave">Solo se hace una vez. Necesitas el código temporal del servidor.</p></div>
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
      <Campo etiqueta="Repite la nueva"><Entrada name="otra" type="password" autoComplete="new-password" required minLength={12} maxLength={72} /></Campo>
    </Formulario>
  );
}
