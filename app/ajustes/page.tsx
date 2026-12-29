"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState, type ReactNode } from "react";
import { PausaGlobal } from "@/componentes/PausaGlobal";
import { CambiarClave, useSesion, useYo } from "@/componentes/Sesion";
import { Tema } from "@/componentes/Tema";
import { Area, Boton, Campo, claseBoton, Datos, Dialogo, Entrada, Etiqueta, Formulario, Interruptor, Lista, Orden, Pagina, Pestanas, Tarjeta, Vacio, valor } from "@/componentes/ui";
import { api } from "@/lib/api";
import { cuando, estadoAgente, nombre, ROLES, TIPOS } from "@/lib/formato";
import { AJUSTES, configura, puedeDarRol } from "@/lib/permisos";
import type { AgenteEstado, Ajuste, Asesor, Auditoria, Integraciones, Prompt, Usuario } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";

const PARTES: Record<string, () => React.ReactNode> = { cuenta: Cuenta, reglas: Reglas, integraciones: Conexiones, prompts: Prompts, usuarios: Usuarios, auditoria: Bitacora };
export default function Pagina_() { return <Suspense><Ajustes /></Suspense>; }

function Ajustes() {
  const yo = useYo(), pide = useSearchParams().get("ver");
  const partes = AJUSTES.filter((a) => a.ve(yo)), activa = partes.find((a) => a.id === pide) ?? partes[0];
  const Parte = PARTES[activa.id];
  return (
    <Pagina sobre="Administración" titulo="Ajustes">
      {partes.length > 1 && <Pestanas etiqueta="Partes de Ajustes" activa={activa.id} opciones={partes.map((a) => ({ id: a.id, texto: a.nombre, ruta: `/ajustes?ver=${a.id}` }))} />}
      <Parte />
    </Pagina>
  );
}

function Cuenta() {
  const { yo, entrar, salir } = useSesion();
  const [listo, setListo] = useState(false);
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <Tarjeta titulo={yo.nombre}>
        <p className="break-words text-muted">{yo.correo} · {ROLES[yo.rol]}</p>
        <div className="my-3 flex min-h-11 items-center justify-between gap-3"><span>Apariencia clara u oscura</span><Tema /></div>
        <Orden tono="peligro" className="w-full" hace={salir}>Salir</Orden>
      </Tarjeta>
      {!yo.demo && <Tarjeta titulo="Cambiar contraseña">
        {listo && <p role="status" className="mb-4 rounded-[10px] bg-sage px-4 py-3 text-green">Contraseña cambiada. Se cerraron sus otras sesiones.</p>}
        <CambiarClave correo={yo.correo} alListo={(x) => { entrar(x); setListo(true); }} />
      </Tarjeta>}
    </div>
  );
}

function Reglas() {
  const yo = useYo(), de = useDatos<Ajuste[]>("/ajustes"), int = useDatos<Integraciones>("/integraciones");
  const [bot, setBot] = useState(false), [edita, setEdita] = useState<Ajuste | null>(null);
  const lista = (xs: Ajuste[]) => (
    <ul>{xs.map((a) => (
      <li key={a.clave} className="flex min-h-14 items-center justify-between gap-3 border-b border-line py-1.5 last:border-0">
        <span className="min-w-0">{a.nota}</span>
        <span className="flex items-center gap-2 text-right"><b className="break-words">{a.valor}</b>{configura(yo) && <Boton className="small" aria-label={`Cambiar ${a.nota}`} onClick={() => setEdita(a)}>Cambiar</Boton>}</span>
      </li>
    ))}</ul>
  );
  return (
    <Datos de={de}>{(xs) => {
      const b = xs.find((a) => a.clave === "bot_activo"), si = b?.valor === "si";
      return (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <Tarjeta titulo="Respuestas automáticas" accion={<Etiqueta tono={si ? "bien" : "normal"}>{si ? "Encendidas" : "En pausa"}</Etiqueta>}>
            <p className="mb-4 text-muted">{si ? "Contesta solo a los clientes que escriben." : "Los mensajes se guardan y se reparten, pero nadie contesta en automático."}{int.datos && !int.datos.whatsapp.listo && " WhatsApp no está conectado, así que hoy no sale ningún mensaje."}</p>
            {configura(yo) && <Boton tono={si ? "peligro" : "principal"} onClick={() => setBot(true)}>{si ? "Pausar agente" : "Reactivar agente"}</Boton>}
          </Tarjeta>
          <Agente>{lista(xs.filter((a) => a.clave.startsWith("ia_")))}</Agente>
          <Tarjeta titulo="Reglas del reparto">{lista(xs.filter((a) => !["bot_activo", "saludo"].includes(a.clave) && !a.clave.startsWith("ia_")))}</Tarjeta>
          {bot && <PausaGlobal activo={si} alCerrar={() => setBot(false)} />}
          {edita && (
            <Dialogo titulo={edita.nota} alCerrar={() => setEdita(null)}>
              <Formulario boton="Guardar" alListo={() => setEdita(null)} listo="Ajuste guardado" alEnviar={(f) => api(`/ajustes/${encodeURIComponent(edita.clave)}`, "PUT", { valor: valor(f, "valor") })}>
                <Campo etiqueta="Valor" ayuda={edita.clave.endsWith("_recordatorios") ? "Minutos separados por comas, por ejemplo 10,18." : undefined}><Entrada name="valor" required maxLength={200} defaultValue={edita.valor} /></Campo>
              </Formulario>
            </Dialogo>
          )}
        </div>
      );
    }}</Datos>
  );
}

function Agente({ children }: { children: ReactNode }) {
  const de = useDatos<AgenteEstado>("/agente/estado");
  return (
    <Tarjeta titulo="Agente de IA" accion={de.datos && <Etiqueta tono={estadoAgente(de.datos).bien ? "bien" : "alerta"}>{!de.datos.listo ? "Sin conectar" : estadoAgente(de.datos).bien ? "Configurado" : "En el tope"}</Etiqueta>}>
      <Datos de={de}>{(e) => (
        <div className="mb-3 flex flex-col gap-3">
          {e.listo ? <p className="text-muted">{estadoAgente(e).texto}{e.modelo && ` · ${e.modelo}`}</p> : <div><p className="mb-2 text-muted">Mientras tanto, contestan las reglas fijas.</p><Faltan xs={e.faltan} /></div>}
          <p><b>{e.turnosHoy}</b> turnos hoy · <b>{e.respaldosHoy}</b> con reglas fijas · <b className={e.fallosHoy ? "text-red" : ""}>{e.fallosHoy}</b> con falla</p>
          {e.ultimoError && <p className="break-words rounded-[10px] bg-rose px-4 py-3 text-sm text-red"><b>Última falla:</b> {e.ultimoError}</p>}
        </div>
      )}</Datos>
      {children}
    </Tarjeta>
  );
}

function Conexiones() {
  const de = useDatos<Integraciones>("/integraciones");
  return (
    <Datos de={de}>{({ whatsapp: w, openai: o, c21, cloudinary: f, redes: r }) => {
      const completo = w.listo && !w.faltan.length;
      return (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <Tarjeta titulo="WhatsApp" accion={<Etiqueta tono={completo ? "bien" : "alerta"}>{completo ? "Configurado" : "Sin conectar"}</Etiqueta>}>
            {completo ? <p>Tiene todo lo necesario. Compruébelo con un mensaje real: aquí no se prueba la conexión con Meta.</p> : <Faltan xs={w.faltan} />}
            {w.soloNumeros > 0 && <p className="mt-3">Modo de prueba: solo atiende a {w.soloNumeros} {w.soloNumeros === 1 ? "número permitido" : "números permitidos"}.</p>}
          </Tarjeta>
          {r && <Tarjeta titulo="Facebook e Instagram" accion={<Etiqueta tono={r.listo ? "bien" : "alerta"}>{r.listo ? "Configurado" : "Sin conectar"}</Etiqueta>}>
            {r.listo ? <p>{r.responde ? "Registra, reparte y contesta mensajes directos." : "Registra y reparte mensajes y formularios. El bot no contesta por aquí hasta que se permita."}</p> : <Faltan xs={r.faltan} />}
          </Tarjeta>}
          <Tarjeta titulo="OpenAI" accion={<Etiqueta tono={o.listo ? "bien" : "alerta"}>{o.listo ? "Configurado" : "Sin conectar"}</Etiqueta>}>
            {o.listo ? <p>Tiene todo lo necesario. Pruébelo en el <Link href="/inteligencia/agente" className="font-semibold text-green underline">simulador</Link>.</p> : <>
              <p className="mb-3">Mientras tanto, contestan las reglas fijas.</p>
              <Faltan xs={o.faltan} />
            </>}
          </Tarjeta>
          {f && <Tarjeta titulo="Fotos (Cloudinary)" accion={<Etiqueta tono={f.listo ? "bien" : "alerta"}>{f.listo ? "Configurado" : "Sin conectar"}</Etiqueta>}>
            {f.fotos != null && <p>{f.guardadas} de {f.fotos} fotos guardadas.</p>}
            {!f.listo && <><p className="my-3">Mientras tanto se ven desde el sitio de la oficina. Falta:</p><Variables xs={f.faltan} /></>}
          </Tarjeta>}
          {c21 && <Tarjeta titulo="21Online" accion={<Etiqueta tono={c21.listo ? "bien" : "alerta"}>{c21.listo ? "Configurado" : "Sin conectar"}</Etiqueta>}>
            {!!c21.espejo?.length && <ul className="mb-3">{c21.espejo.map((e) => <li key={e.tipo} className="flex flex-wrap justify-between gap-x-3 border-b border-line py-2"><span>{ESPEJO[e.tipo]}</span><span className={e.falla ? "text-red" : "text-muted"}><b className="tabular-nums">{e.total.toLocaleString("es-MX")}</b>{e.falla ? ` · ${e.falla}` : e.leido ? "" : " · Leyendo"}</span></li>)}</ul>}
            {Object.entries(c21.aplicado ?? {}).filter(([, r]) => r.startsWith("No se aplicó")).map(([k, r]) => <p key={k} className="mb-3 text-red">{k}: {r}</p>)}
            {c21.ultima ? <p>Inventario actualizado: {cuando(c21.ultima.cuando)}, {c21.ultima.fuente === "EXCEL" ? "con el Excel" : c21.ultima.fuente === "SITIO" ? "desde el sitio público de la oficina" : "por la API oficial"}.</p> : <p>Todavía no se importa el inventario.</p>}
            {!c21.listo && <><p className="my-3">Mientras tanto se actualiza a mano, en Propiedades › Importar de 21Online. Para que sea automático falta:</p><Variables xs={c21.faltan} /></>}
          </Tarjeta>}
        </div>
      );
    }}</Datos>
  );
}
const ESPEJO = { Office: "Oficinas", Member: "Personas", Property: "Propiedades publicadas", Client: "Clientes", Lead: "Prospectos" };
const Faltan = ({ xs }: { xs: string[] }) => <><p>Faltan estas variables en el servidor:</p><Variables xs={xs} /></>;
const Variables = ({ xs }: { xs: string[] }) => <ul className="mt-2 flex flex-col gap-1">{xs.map((x) => <li key={x}><code className="break-all rounded bg-soft px-2 py-0.5 text-sm">{x}</code></li>)}</ul>;

function Prompts() {
  const yo = useYo(), de = useDatos<Prompt[]>("/prompts"), int = useDatos<Integraciones>("/integraciones");
  const [clave, setClave] = useState("AGENTE"), [id, setId] = useState<number | null>(null), [borrador, setBorrador] = useState<string | null>(null), [publica, setPublica] = useState(false);
  return (
    <Datos de={de}>{(todos) => {
      const claves = [...new Set(todos.map((p) => p.clave))], actual = claves.includes(clave) ? clave : claves[0], versiones = todos.filter((p) => p.clave === actual);
      const p = versiones.find((x) => x.id === id) ?? versiones.find((x) => x.publicado) ?? versiones[0];
      if (!p) return <Vacio>No hay instrucciones guardadas.</Vacio>;
      const cambiar = (c: string) => { setClave(c); setId(null); setBorrador(null); };
      return (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <Tarjeta titulo="Instrucciones" accion={p.publicado ? <Etiqueta tono="bien">Publicada</Etiqueta> : <Etiqueta>Borrador</Etiqueta>}>
            <div className="flex flex-col gap-4">
              {int.datos && !int.datos.openai.listo && <p className="rounded-[10px] bg-soft px-4 py-3">La IA no está conectada: por ahora contestan las reglas fijas, no estas instrucciones.</p>}
              <div className="grid grid-cols-2 gap-3">
                <Campo etiqueta="Tema"><select className="entrada" value={actual} disabled={borrador !== null} onChange={(e) => cambiar(e.target.value)}>{claves.map((c) => <option key={c} value={c}>{c === "AGENTE" ? "Agente (personalidad y reglas)" : c === "PILOTO" ? "Piloto institucional" : nombre(TIPOS, c)}</option>)}</select></Campo>
                <Campo etiqueta="Versión"><select className="entrada" value={p.id} disabled={borrador !== null} onChange={(e) => setId(Number(e.target.value))}>{versiones.map((v) => <option key={v.id} value={v.id}>{v.version}{v.publicado ? " (publicada)" : ""}</option>)}</select></Campo>
              </div>
              {borrador === null ? <>
                <p className="max-h-96 overflow-y-auto whitespace-pre-wrap break-words rounded-[10px] bg-soft px-4 py-3">{p.contenido}</p>
                <p className="text-sm text-muted">{p.autor} · {cuando(p.en)}</p>
                {configura(yo) && <div className="flex flex-wrap gap-2"><Boton onClick={() => setBorrador(p.contenido)}>Crear borrador desde esta</Boton>{!p.publicado && <Boton tono="principal" onClick={() => setPublica(true)}>Publicar</Boton>}</div>}
              </> : (
                <Formulario boton="Guardar borrador" alEnviar={async () => { const r = await api<{ id: number }>(`/prompts/${encodeURIComponent(actual)}`, "POST", { contenido: borrador }); setId(r.id); setBorrador(null); }}>
                  <Campo etiqueta="Texto del borrador"><Area rows={10} required maxLength={12000} value={borrador} onChange={(e) => setBorrador(e.target.value)} /></Campo>
                  <Boton onClick={() => setBorrador(null)}>Descartar</Boton>
                </Formulario>
              )}
            </div>
          </Tarjeta>
          <Tarjeta titulo="Cómo se prueban">
            <p>En el simulador, las conversaciones usan la versión más nueva, aunque sea borrador.</p>
            <p className="mt-2">Los clientes reales solo reciben la versión publicada.</p>
            <Link href="/inteligencia/agente" className={`mt-4 w-full ${claseBoton()}`}>Probar al agente</Link>
          </Tarjeta>
          {publica && (
            <Dialogo titulo={`¿Publicar la versión ${p.version}?`} alCerrar={() => setPublica(false)}>
              <Formulario boton="Sí, publicar" alListo={() => setPublica(false)} alEnviar={() => api(`/prompts/${p.id}/publicar`, "POST")}><p>Reemplaza a la versión publicada. Puede volver a la anterior cuando quieras.</p></Formulario>
            </Dialogo>
          )}
        </div>
      );
    }}</Datos>
  );
}
function Usuarios() {
  const yo = useYo(), de = useDatos<Usuario[]>("/usuarios"), as = useDatos<Asesor[]>("/asesores");
  const [edita, setEdita] = useState<Usuario | "nuevo" | null>(null);
  const u = edita === "nuevo" ? null : edita;
  return (
    <Tarjeta titulo="Usuarios" accion={configura(yo) && <Boton tono="principal" onClick={() => setEdita("nuevo")}>Agregar usuario</Boton>}>
      <Datos de={de}>{(xs) => !xs.length ? <Vacio>{yo.demo ? "En la demostración no se muestran los usuarios reales." : "No hay usuarios."}</Vacio> : <ul>{xs.map((x) => (
        <li key={x.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-3">
          <span className="min-w-0"><b className="block break-words">{x.nombre}</b><span className="break-all text-sm text-muted">{x.correo}</span></span>
          <span className="flex flex-wrap items-center gap-2"><Etiqueta>{ROLES[x.rol]}</Etiqueta>{!x.activo && <Etiqueta tono="alerta">Sin acceso</Etiqueta>}{x.activo && x.debeCambiar && <Etiqueta>Clave temporal</Etiqueta>}{configura(yo) && puedeDarRol(yo, x.rol) && <Boton aria-label={`Editar a ${x.nombre}`} onClick={() => setEdita(x)}>Editar</Boton>}</span>
        </li>
      ))}</ul>}</Datos>
      {edita && (
        <Dialogo titulo={u ? `Editar a ${u.nombre}` : "Agregar usuario"} alCerrar={() => setEdita(null)}>
          <Datos de={as}>{(xs) => (
            <Formulario boton="Guardar" alListo={() => setEdita(null)} alEnviar={(f) => {
              const correo = u?.correo ?? valor(f, "correo").toLowerCase();
              if (!u && de.datos?.some((x) => x.correo === correo)) throw new Error("Ya hay un usuario con ese correo. Edítelo en la lista.");
              return api("/usuarios", "PUT", { correo, nombre: valor(f, "nombre"), rol: valor(f, "rol"), asesorId: Number(f.get("asesorId")) || null, activo: f.has("activo"), clave: String(f.get("clave")) || null });
            }}>
              {u ? <p className="break-all text-muted">{u.correo}</p> : <Campo etiqueta="Correo"><Entrada name="correo" type="email" required maxLength={200} /></Campo>}
              <Campo etiqueta="Nombre"><Entrada name="nombre" required maxLength={120} defaultValue={u?.nombre} /></Campo>
              <Campo etiqueta="Rol"><Lista name="rol" required vacia="Elija…" opciones={Object.entries(ROLES).filter(([r]) => puedeDarRol(yo, r))} defaultValue={u?.rol ?? ""} /></Campo>
              <Campo etiqueta="Asesor que le corresponde" ayuda="Obligatorio para el rol Asesor."><Lista name="asesorId" vacia="Ninguno" opciones={xs.map((a) => [String(a.id), a.nombre])} defaultValue={u?.asesorId ?? ""} /></Campo>
              <Campo etiqueta={u ? "Contraseña temporal nueva" : "Contraseña temporal"} ayuda={`Al menos 12 caracteres. Tendrá que cambiarla al entrar.${u ? " Déjela vacía para no cambiarla." : ""}`}><Entrada name="clave" type="password" autoComplete="new-password" required={!u} minLength={12} maxLength={72} /></Campo>
              <Interruptor name="activo" defaultChecked={u?.activo ?? true}>Puede entrar</Interruptor>
              {u && <p className="text-muted">Al guardar se cierran sus sesiones abiertas.</p>}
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
      <p className="mb-3 text-muted">Los últimos 200 movimientos.</p>
      <Datos de={de}>{(xs) => xs.length ? <ul>{xs.map((x) => (
        <li key={x.id} className="grid gap-x-4 border-t border-line py-2.5 sm:grid-cols-[150px_minmax(0,1fr)_minmax(0,2fr)]">
          <span className="text-muted">{cuando(x.en)}</span><b className="break-words">{x.quien}</b><span className="break-words">{x.accion.replaceAll("_", " ").toLowerCase()} · {x.objeto}{x.detalle && ` · ${x.detalle}`}</span>
        </li>
      ))}</ul> : <Vacio>Sin movimientos.</Vacio>}</Datos>
    </Tarjeta>
  );
}
