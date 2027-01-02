"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ErrorApi } from "./api";
import { avisar, escuchar, leer } from "./vivo";

/** Datos de la API que se mantienen al día (con «alDia» en falso se piden una sola vez). Si un sondeo falla, se conserva lo último que llegó y se avisa. */
export function useDatos<T>(ruta: string | null, alDia = true) {
  const [x, poner] = useState<{ ruta: string | null; texto: string; datos: T | null; error: string | null }>({ ruta: null, texto: "", datos: null, error: null });
  const turno = useRef(0), visto = useRef(0);       // vale toda respuesta más nueva que la que se ve: si el servidor va lento, no se descartan una tras otra
  const recargar = useCallback(async () => {
    if (!ruta) return;
    const mio = ++turno.current;
    try {
      const datos = await leer<T>(ruta);
      if (mio < visto.current) return;
      visto.current = mio;
      const texto = JSON.stringify(datos);
      poner((a) => (a.ruta === ruta && a.texto === texto && !a.error ? a : { ruta, texto, datos, error: null }));
    } catch (e) {
      // Si ya no existe o ya no es suyo, lo anterior deja de mostrarse.
      const fuera = e instanceof ErrorApi && [403, 404].includes(e.estado);
      if (mio === turno.current) poner((a) => ({ ...(a.ruta === ruta && !fuera ? a : { texto: "", datos: null }), ruta, error: (e as Error).message }));
    }
  }, [ruta]);
  useEffect(() => {
    visto.current = turno.current + 1;       // lo que se pidió para otra ruta ya no cuenta
    // La primera carga es una petición; el estado cambia cuando responde.
    void Promise.resolve().then(recargar);
    return alDia ? escuchar(recargar) : undefined;
  }, [recargar, alDia]);
  const esta = x.ruta === ruta;
  return { datos: esta ? x.datos : null, error: esta ? x.error : null, recargar };
}

/** Una orden al servidor: evita el doble toque, guarda el error y al terminar refresca todas las pantallas. */
export function useAccion() {
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const corriendo = useRef(false);
  async function hacer(f: () => Promise<unknown>) {
    if (corriendo.current) return false;
    corriendo.current = true; setOcupado(true); setError(null);
    try { await f(); avisar(); return true; }
    catch (e) { setError((e as Error).message); return false; }
    finally { corriendo.current = false; setOcupado(false); }
  }
  return { hacer, ocupado, error };
}
