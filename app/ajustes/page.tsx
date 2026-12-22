"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { CambiarClave, useSesion, useYo } from "@/componentes/Sesion";
import { Area, Boton, Campo, Datos, Dialogo, Entrada, Etiqueta, Formulario, Interruptor, Lista, Orden, Pagina, Pestanas, Tarjeta, Vacio, valor } from "@/componentes/ui";
import { api } from "@/lib/api";
import { cuando, dinero, nombre, ROLES, TIPOS } from "@/lib/formato";
import { AJUSTES, dirige } from "@/lib/permisos";
import type { Ajuste, Asesor, Auditoria, Evaluacion, Integraciones, Lectura, Prompt, Usuario } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";

const PARTES: Record<string, () => React.ReactNode> = { cuenta: Cuenta, reglas: Reglas, integraciones: Conexiones, prompts: Prompts, usuarios: Usuarios, auditoria: Bitacora };
export default function Pagina_() { return <Suspense><Ajustes /></Suspense>; }

function Ajustes() {
  const yo = useYo(), ir = useRouter(), pide = useSearchParams().get("ver");
  const partes = AJUSTES.filter((a) => a.ve(yo)), activa = partes.find((a) => a.id === pide) ?? partes[0];
  const Parte = PARTES[activa.id];
  return (
    <Pagina titulo="Ajustes">
      {partes.length > 1 && <Pestanas etiqueta="Partes de Ajustes" activa={activa.id} alElegir={(id) => ir.replace(`/ajustes?ver=${id}`, { scroll: false })} opciones={partes.map((a) => [a.id, a.nombre])} />}
      <Parte />
    </Pagina>
  );
}

function Cuenta() {
  const { yo, entrar, salir } = useSesion();
  const [claro, setClaro] = useState(() => document.documentElement.dataset.tema === "claro"), [listo, setListo] = useState(false);
  function tema(x: boolean) {
    setClaro(x);
    if (x) document.documentElement.dataset.tema = "claro"; else delete document.documentElement.dataset.tema;
    try { localStorage.setItem("jl-tema", x ? "claro" : "oscuro"); } catch { /* sin almacenamiento el tema dura lo que la pestaña */ }
  }
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <Tarjeta titulo={yo.nombre}>
        <p className="break-words text-suave">{yo.correo} · {ROLES[yo.rol]}</p>
        <div className="my-3"><Interruptor checked={claro} onChange={(e) => tema(e.target.checked)}>Tema claro</Interruptor></div>
        <Orden tono="peligro" className="w-full" hace={salir}>Salir</Orden>
      </Tarjeta>
      <Tarjeta titulo="Cambiar contraseña">
        {listo && <p role="status" className="mb-4 rounded-xl bg-bien px-4 py-3 text-bien-texto">Contraseña cambiada. Se cerraron tus otras sesiones.</p>}
        <CambiarClave correo={yo.correo} alListo={(x) => { entrar(x); setListo(true); }} />
      </Tarjeta>
    </div>
  );
}

function Reglas() {
  const yo = useYo(), de = useDatos<Ajuste[]>("/ajustes"), int = useDatos<Integraciones>("/integraciones");
  const [bot, setBot] = useState(false), [edita, setEdita] = useState<Ajuste | null>(null);
  return (
    <Datos de={de}>{(xs) => {
      const b = xs.find((a) => a.clave === "bot_activo"), si = b?.valor === "si";
      return (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <Tarjeta titulo="Bot" accion={<Etiqueta tono={si ? "bien" : "normal"}>{si ? "Encendido" : "Apagado"}</Etiqueta>}>
            <p className="mb-4 text-suave">{si ? "Contesta solo a los clientes que escriben." : "Los mensajes se guardan y se reparten, pero nadie contesta en automático."}{int.datos && !int.datos.whatsapp.listo && " WhatsApp no está conectado, así que hoy no sale ningún mensaje."}</p>
            {dirige(yo) && <Boton tono={si ? "peligro" : "oro"} onClick={() => setBot(true)}>{si ? "Apagar bot" : "Encender bot"}</Boton>}
          </Tarjeta>
          <Tarjeta titulo="Reglas del reparto">
            <ul>{xs.filter((a) => a.clave !== "bot_activo").map((a) => (
              <li key={a.clave} className="flex min-h-14 items-center justify-between gap-3 border-b border-linea py-1.5 last:border-0">
                <span className="min-w-0">{a.nota}</span>
                <span className="flex items-center gap-2 text-right"><b className="break-words">{a.valor}</b>{dirige(yo) && <Boton aria-label={`Cambiar ${a.nota}`} onClick={() => setEdita(a)}>Cambiar</Boton>}</span>
              </li>
            ))}</ul>
          </Tarjeta>
          {bot && (
            <Dialogo titulo={si ? "¿Apagar el bot?" : "¿Encender el bot?"} alCerrar={() => setBot(false)}>
              <Formulario boton={si ? "Sí, apagar" : "Sí, encender"} tono={si ? "peligro" : "oro"} alListo={() => setBot(false)} alEnviar={() => api("/ajustes/bot_activo", "PUT", { valor: si ? "no" : "si" })}>
                <p>{si ? "Dejará de contestar a todos los clientes de inmediato." : (int.datos?.whatsapp.soloNumeros ?? 0) > 0 ? `Contestará solo a los ${int.datos!.whatsapp.soloNumeros} números de prueba permitidos.` : "Empezará a contestar a clientes reales."}</p>
              </Formulario>
            </Dialogo>
          )}
          {edita && (
            <Dialogo titulo={edita.nota} alCerrar={() => setEdita(null)}>
              <Formulario boton="Guardar" alListo={() => setEdita(null)} alEnviar={(f) => api(`/ajustes/${encodeURIComponent(edita.clave)}`, "PUT", { valor: valor(f, "valor") })}>
                <Campo etiqueta="Valor" ayuda={edita.clave.endsWith("_recordatorios") ? "Minutos separados por comas, por ejemplo 10,18." : undefined}><Entrada name="valor" required maxLength={200} defaultValue={edita.valor} /></Campo>
              </Formulario>
            </Dialogo>
          )}
        </div>
      );
    }}</Datos>
  );
}

function Conexiones() {
  const de = useDatos<Integraciones>("/integraciones");
  return (
    <Datos de={de}>{({ whatsapp: w, openai: o }) => {
      const completo = w.listo && !w.faltan.length;
      return (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <Tarjeta titulo="WhatsApp" accion={<Etiqueta tono={completo ? "bien" : "alerta"}>{completo ? "Configurado" : "Sin conectar"}</Etiqueta>}>
            {completo ? <p>Tiene todo lo necesario. Compruébalo con un mensaje real: aquí no se prueba la conexión con Meta.</p> : <Faltan xs={w.faltan} />}
            {w.soloNumeros > 0 && <p className="mt-3">Modo de prueba: solo atiende a {w.soloNumeros} {w.soloNumeros === 1 ? "número permitido" : "números permitidos"}.</p>}
          </Tarjeta>
          <Tarjeta titulo="OpenAI" accion={<Etiqueta tono={o.listo ? "bien" : "alerta"}>{o.listo ? "Configurado" : "Sin conectar"}</Etiqueta>}>
            {o.listo ? <p>Tiene todo lo necesario. Pruébalo en «Instrucciones de la IA».</p> : <>
              <p className="mb-3">Mientras tanto, los mensajes se leen con reglas fijas.</p>
              <p>Revisa estas variables en el servidor; el sistema no dice cuál falta:</p>
              <Variables xs={["OPENAI_ENABLED", "OPENAI_API_KEY", "OPENAI_MODEL_CLASSIFICATION"]} />
            </>}
          </Tarjeta>
        </div>
      );
    }}</Datos>
  );
}
const Faltan = ({ xs }: { xs: string[] }) => <><p>Faltan estas variables en el servidor:</p><Variables xs={xs} /></>;
const Variables = ({ xs }: { xs: string[] }) => <ul className="mt-2 flex flex-col gap-1">{xs.map((x) => <li key={x}><code className="break-all rounded bg-alta px-2 py-0.5 text-[15px]">{x}</code></li>)}</ul>;

function Prompts() {
  const de = useDatos<Prompt[]>("/prompts"), int = useDatos<Integraciones>("/integraciones");
  const [clave, setClave] = useState("GENERAL"), [id, setId] = useState<number | null>(null), [borrador, setBorrador] = useState<string | null>(null), [publica, setPublica] = useState(false);
  return (
    <Datos de={de}>{(todos) => {
      const claves = [...new Set(todos.map((p) => p.clave))], versiones = todos.filter((p) => p.clave === clave);
      const p = versiones.find((x) => x.id === id) ?? versiones.find((x) => x.publicado) ?? versiones[0];
      if (!p) return <Vacio>No hay instrucciones guardadas.</Vacio>;
      const cambiar = (c: string) => { setClave(c); setId(null); setBorrador(null); };
      return (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <Tarjeta titulo="Instrucciones" accion={p.publicado ? <Etiqueta tono="bien">Publicada</Etiqueta> : <Etiqueta>Borrador</Etiqueta>}>
            <div className="flex flex-col gap-4">
              {int.datos && !int.datos.openai.listo && <p className="rounded-xl bg-alta px-4 py-3">La IA no está conectada: publicar una versión todavía no cambia nada.</p>}
              <div className="grid grid-cols-2 gap-3">
                <Campo etiqueta="Tema"><select className="entrada" value={clave} disabled={borrador !== null} onChange={(e) => cambiar(e.target.value)}>{claves.map((c) => <option key={c} value={c}>{c === "GENERAL" ? "General" : nombre(TIPOS, c)}</option>)}</select></Campo>
                <Campo etiqueta="Versión"><select className="entrada" value={p.id} disabled={borrador !== null} onChange={(e) => setId(Number(e.target.value))}>{versiones.map((v) => <option key={v.id} value={v.id}>{v.version}{v.publicado ? " (publicada)" : ""}</option>)}</select></Campo>
              </div>
              {borrador === null ? <>
                <p className="max-h-96 overflow-y-auto whitespace-pre-wrap break-words rounded-xl bg-alta px-4 py-3">{p.contenido}</p>
                <p className="text-[15px] text-suave">{p.autor} · {cuando(p.en)}</p>
                <div className="flex flex-wrap gap-2"><Boton onClick={() => setBorrador(p.contenido)}>Crear borrador desde esta</Boton>{!p.publicado && <Boton tono="oro" onClick={() => setPublica(true)}>Publicar</Boton>}</div>
              </> : (
                <Formulario boton="Guardar borrador" alEnviar={async () => { const r = await api<{ id: number }>(`/prompts/${encodeURIComponent(clave)}`, "POST", { contenido: borrador }); setId(r.id); setBorrador(null); }}>
                  <Campo etiqueta="Texto del borrador"><Area rows={10} required maxLength={12000} value={borrador} onChange={(e) => setBorrador(e.target.value)} /></Campo>
                  <Boton onClick={() => setBorrador(null)}>Descartar</Boton>
                </Formulario>
              )}
            </div>
          </Tarjeta>
          <Evaluar key={p.id} p={p} />
          {publica && (
            <Dialogo titulo={`¿Publicar la versión ${p.version}?`} alCerrar={() => setPublica(false)}>
              <Formulario boton="Sí, publicar" alListo={() => setPublica(false)} alEnviar={() => api(`/prompts/${p.id}/publicar`, "POST")}><p>Reemplaza a la versión publicada. Puedes volver a la anterior cuando quieras.</p></Formulario>
            </Dialogo>
          )}
        </div>
      );
    }}</Datos>
  );
}
const MODOS = {
  IA_REAL: ["bien", "Respondió la IA real", "La IA leyó el mensaje con esta versión."],
  IA_FALLO: ["alerta", "La IA falló", "La IA está configurada, pero no respondió. Lo de abajo son solo reglas fijas."],
  SOLO_REGLAS: ["normal", "Solo reglas fijas", "La IA no está conectada: esta versión no se evaluó. Lo de abajo son solo reglas fijas."],
} as const;
function Evaluar({ p }: { p: Prompt }) {
  const [r, setR] = useState<Evaluacion | null>(null);
  return (
    <Tarjeta titulo={`Probar la versión ${p.version}`}>
      <Formulario boton="Probar" tono="normal" alEnviar={async (f) => { setR(null); setR(await api<Evaluacion>(`/prompts/${p.id}/evaluar`, "POST", { texto: valor(f, "texto") })); }}>
        <Campo etiqueta="Mensaje de prueba" ayuda="No se guarda ni se envía a nadie. No escribas datos de clientes."><Area name="texto" required maxLength={4000} /></Campo>
      </Formulario>
      {r && (
        <div role="status" className="mt-4 flex flex-col gap-3 border-t border-linea pt-4">
          <div><Etiqueta tono={MODOS[r.modo][0]}>{MODOS[r.modo][1]}</Etiqueta><p className="mt-1">{MODOS[r.modo][2]}</p></div>
          {r.ia && <Leido titulo="Lo que entendió la IA" x={r.ia} />}
          <Leido titulo="Lo que entienden las reglas fijas" x={r.reglas} />
        </div>
      )}
    </Tarjeta>
  );
}
function Leido({ titulo, x }: { titulo: string; x: Lectura }) {
  const datos: [string, string | null][] = [["Busca", x.tipo && nombre(TIPOS, x.tipo)], ["Zona", x.zona], ["Presupuesto", x.presupuesto === null ? null : dinero(x.presupuesto)], ["Forma de pago", x.formaPago], ["Plazo", x.plazo]];
  return <div className="rounded-xl bg-alta px-4 py-3"><h3>{titulo}</h3><dl>{datos.map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="text-suave">{k}</dt><dd className="min-w-0 break-words text-right">{v ?? "No lo dice"}</dd></div>)}</dl></div>;
}

function Usuarios() {
  const de = useDatos<Usuario[]>("/usuarios"), as = useDatos<Asesor[]>("/asesores");
  const [edita, setEdita] = useState<Usuario | "nuevo" | null>(null);
  const u = edita === "nuevo" ? null : edita;
  return (
    <Tarjeta titulo="Usuarios" accion={<Boton tono="oro" onClick={() => setEdita("nuevo")}>Agregar usuario</Boton>}>
      <Datos de={de}>{(xs) => <ul>{xs.map((x) => (
        <li key={x.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-linea py-3">
          <span className="min-w-0"><b className="block break-words">{x.nombre}</b><span className="break-all text-[15px] text-suave">{x.correo}</span></span>
          <span className="flex flex-wrap items-center gap-2"><Etiqueta>{ROLES[x.rol]}</Etiqueta>{!x.activo && <Etiqueta tono="alerta">Sin acceso</Etiqueta>}{x.activo && x.debeCambiar && <Etiqueta>Clave temporal</Etiqueta>}<Boton aria-label={`Editar a ${x.nombre}`} onClick={() => setEdita(x)}>Editar</Boton></span>
        </li>
      ))}</ul>}</Datos>
      {edita && (
        <Dialogo titulo={u ? `Editar a ${u.nombre}` : "Agregar usuario"} alCerrar={() => setEdita(null)}>
          <Datos de={as}>{(xs) => (
            <Formulario boton="Guardar" alListo={() => setEdita(null)} alEnviar={(f) => {
              const correo = u?.correo ?? valor(f, "correo").toLowerCase();
              if (!u && de.datos?.some((x) => x.correo === correo)) throw new Error("Ya hay un usuario con ese correo. Edítalo en la lista.");
              return api("/usuarios", "PUT", { correo, nombre: valor(f, "nombre"), rol: valor(f, "rol"), asesorId: Number(f.get("asesorId")) || null, activo: f.has("activo"), clave: String(f.get("clave")) || null });
            }}>
              {u ? <p className="break-all text-suave">{u.correo}</p> : <Campo etiqueta="Correo"><Entrada name="correo" type="email" required maxLength={200} /></Campo>}
              <Campo etiqueta="Nombre"><Entrada name="nombre" required maxLength={120} defaultValue={u?.nombre} /></Campo>
              <Campo etiqueta="Rol"><Lista name="rol" required vacia="Elige…" opciones={ROLES} defaultValue={u?.rol ?? ""} /></Campo>
              <Campo etiqueta="Asesor que le corresponde" ayuda="Obligatorio para el rol Asesor."><Lista name="asesorId" vacia="Ninguno" opciones={xs.map((a) => [String(a.id), a.nombre])} defaultValue={u?.asesorId ?? ""} /></Campo>
              <Campo etiqueta={u ? "Contraseña temporal nueva" : "Contraseña temporal"} ayuda={`Al menos 12 caracteres. Tendrá que cambiarla al entrar.${u ? " Déjala vacía para no cambiarla." : ""}`}><Entrada name="clave" type="password" autoComplete="new-password" required={!u} minLength={12} maxLength={72} /></Campo>
              <Interruptor name="activo" defaultChecked={u?.activo ?? true}>Puede entrar</Interruptor>
              {u && <p className="text-suave">Al guardar se cierran sus sesiones abiertas.</p>}
            </Formulario>
          )}</Datos>
        </Dialogo>
      )}
    </Tarjeta>
  );
}

function Bitacora() {
  const de = useDatos<Auditoria[]>("/auditoria");
  return (
    <Tarjeta titulo="Auditoría">
      <p className="mb-3 text-suave">Los últimos 200 movimientos.</p>
      <Datos de={de}>{(xs) => xs.length ? <ul>{xs.map((x) => (
        <li key={x.id} className="grid gap-x-4 border-t border-linea py-2.5 sm:grid-cols-[150px_minmax(0,1fr)_minmax(0,2fr)]">
          <span className="text-suave">{cuando(x.en)}</span><b className="break-words">{x.quien}</b><span className="break-words">{x.accion.replaceAll("_", " ").toLowerCase()} · {x.objeto}{x.detalle && ` · ${x.detalle}`}</span>
        </li>
      ))}</ul> : <Vacio>Sin movimientos.</Vacio>}</Datos>
    </Tarjeta>
  );
}
