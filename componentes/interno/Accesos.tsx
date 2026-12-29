"use client";
import { useState } from "react";
import { useYo } from "@/componentes/Sesion";
import { Area, Boton, Campo, Datos, Dialogo, Entrada, Etiqueta, Formulario, Interruptor, Lista, Orden, Tarjeta, Vacio, valor } from "@/componentes/ui";
import { api } from "@/lib/api";
import { cuando, usd } from "@/lib/formato";
import { type Acceso, type AccesoVista, type Catalogo, DIAS_SEMANA, efectivos, ESTADOS_ACCESO, type EstadoAcceso, grupos, MOTIVOS, type Permiso } from "@/lib/interno";
import { administra, configura } from "@/lib/permisos";
import type { Asesor, Usuario } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";

export function Accesos() {
  const yo = useYo(), de = useDatos<AccesoVista[]>("/asistente/accesos"), cat = useDatos<Catalogo>("/asistente/permisos"), [edita, setEdita] = useState<AccesoVista | "nuevo" | null>(null), [busca, setBusca] = useState("");
  return (
    <Tarjeta titulo="Personas con acceso" accion={configura(yo) && cat.datos && <Boton tono="principal" onClick={() => setEdita("nuevo")}>Dar acceso</Boton>}>
      <p className="mb-3 text-muted">Solo contesta a estos números, completos. Suspender o revocar tiene efecto en el siguiente mensaje.</p>
      <Datos de={de}>{(xs) => {
        const ve = xs.filter((x) => `${x.acceso.nombre} ${x.acceso.apellidos} ${x.acceso.telefono} ${x.acceso.puesto ?? ""}`.toLowerCase().includes(busca.toLowerCase()));
        return !xs.length ? <Vacio>Nadie tiene acceso todavía.</Vacio> : <>
          <Campo etiqueta="Buscar"><Entrada type="search" value={busca} onChange={(e) => setBusca(e.target.value)} /></Campo>
          <ul className="mt-3">{ve.map((x) => {
            const a = x.acceso, rol = cat.datos?.roles.find((r) => r.rol === a.rol)?.nombre ?? a.rol, nombre = `${a.nombre} ${a.apellidos}`.trim();
            return <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-3">
              <span className="min-w-0"><b className="block break-words">{nombre}</b><span className="text-sm text-muted">{a.telefono} · {rol} · {x.efectivos.length} permisos · {x.mensajesMes} mensajes este mes · {usd(x.costoMes)}{x.ultimo && ` · último ${cuando(x.ultimo)}`}</span></span>
              <span className="flex flex-wrap items-center gap-2">{a.prueba && <Etiqueta>De prueba</Etiqueta>}<Etiqueta tono={x.impide ? "aviso" : "bien"}>{x.impide ? MOTIVOS[x.impide] ?? x.impide : "Activo"}</Etiqueta>
                {configura(yo) && <><Boton className="small" aria-label={`Editar a ${nombre}`} onClick={() => setEdita(x)}>Editar</Boton>
                  {a.estado === "ACTIVO" ? <Orden className="small" aria-label={`Suspender a ${nombre}`} hace={() => api(`/asistente/accesos/${a.id}/estado`, "POST", { estado: "SUSPENDIDO" })} listo="Acceso suspendido">Suspender</Orden> : a.estado !== "REVOCADO" && <Orden className="small" aria-label={`Activar a ${nombre}`} hace={() => api(`/asistente/accesos/${a.id}/estado`, "POST", { estado: "ACTIVO" })} listo="Acceso activo">Activar</Orden>}</>}</span>
            </li>;
          })}</ul>{!ve.length && <Vacio>Nadie coincide.</Vacio>}
        </>;
      }}</Datos>
      {edita && cat.datos && <Dialogo titulo={edita === "nuevo" ? "Dar acceso" : `Editar a ${edita.acceso.nombre}`} alCerrar={() => setEdita(null)}><Ficha x={edita === "nuevo" ? null : edita.acceso} cat={cat.datos} alListo={() => setEdita(null)} /></Dialogo>}
    </Tarjeta>
  );
}

function Ficha({ x, cat, alListo }: { x: AccesoVista["acceso"] | null; cat: Catalogo; alListo: () => void }) {
  const yo = useYo(), as = useDatos<Asesor[]>("/asesores", false), us = useDatos<Usuario[]>("/usuarios", false), [rol, setRol] = useState(x?.rol ?? "ASESOR"), [suyos, setSuyos] = useState<Record<string, boolean>>(x?.permisos ?? {});
  const elegido = cat.roles.find((r) => r.rol === rol), num = (f: FormData, k: string) => (valor(f, k) === "" ? null : Number(valor(f, k))), opc = (f: FormData, k: string) => valor(f, k) || null;
  if (!as.datos) return <Datos de={as}>{() => null}</Datos>;
  if (!us.datos) return <Datos de={us}>{() => null}</Datos>;
  return (
    <Formulario boton="Guardar" listo="Acceso guardado" alListo={alListo} alEnviar={(f) => {
      const a: Acceso = { id: x?.id ?? null, nombre: valor(f, "nombre"), apellidos: valor(f, "apellidos"), telefono: valor(f, "telefono"), correo: opc(f, "correo"), puesto: opc(f, "puesto"), departamento: opc(f, "departamento"), oficina: opc(f, "oficina"), usuarioId: num(f, "usuarioId"), asesorId: num(f, "asesorId"), rol, permisos: suyos, estado: valor(f, "estado") as EstadoAcceso,
        inicia: opc(f, "inicia"), vence: opc(f, "vence"), desdeHora: opc(f, "desdeHora"), hastaHora: opc(f, "hastaHora"), dias: f.getAll("dias").map(Number), limiteDia: num(f, "limiteDia"), limiteMes: num(f, "limiteMes"), presupuestoMesUsd: num(f, "presupuesto"), prueba: f.has("prueba"), notas: valor(f, "notas") };
      if (!a.dias.length) throw new Error("Elija al menos un día.");
      return x ? api(`/asistente/accesos/${x.id}`, "PUT", a) : api("/asistente/accesos", "POST", a);
    }}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo etiqueta="Nombre"><Entrada name="nombre" required maxLength={120} defaultValue={x?.nombre} /></Campo><Campo etiqueta="Apellidos"><Entrada name="apellidos" maxLength={120} defaultValue={x?.apellidos} /></Campo>
        <Campo etiqueta="WhatsApp" ayuda="Completo: 10 dígitos o con código de país."><Entrada name="telefono" type="tel" required maxLength={20} defaultValue={x?.telefono} /></Campo><Campo etiqueta="Correo"><Entrada name="correo" type="email" maxLength={200} defaultValue={x?.correo ?? ""} /></Campo>
        <Campo etiqueta="Puesto"><Entrada name="puesto" maxLength={120} defaultValue={x?.puesto ?? ""} /></Campo><Campo etiqueta="Departamento"><Entrada name="departamento" maxLength={120} defaultValue={x?.departamento ?? ""} /></Campo>
        <Campo etiqueta="Oficina"><Entrada name="oficina" maxLength={120} defaultValue={x?.oficina ?? ""} /></Campo><Campo etiqueta="Estado"><Lista name="estado" opciones={ESTADOS_ACCESO} defaultValue={x?.estado ?? "PENDIENTE"} /></Campo>
        <Campo etiqueta="Asesor que le corresponde" ayuda="Sin él no puede ver sus citas ni prospectos."><Lista name="asesorId" vacia="Ninguno" opciones={as.datos.map((a) => [String(a.id), a.nombre])} defaultValue={x?.asesorId ?? ""} /></Campo>
        <Campo etiqueta="Usuario de Salvia" ayuda="Si se le quita la entrada a Salvia, también pierde el asistente."><Lista name="usuarioId" vacia="Ninguno" opciones={us.datos.map((u) => [String(u.id), u.nombre])} defaultValue={x?.usuarioId ?? ""} /></Campo>
        <Campo etiqueta="Desde el día"><Entrada name="inicia" type="date" defaultValue={x?.inicia ?? ""} /></Campo><Campo etiqueta="Vence el día"><Entrada name="vence" type="date" defaultValue={x?.vence ?? ""} /></Campo>
        <Campo etiqueta="De la hora"><Entrada name="desdeHora" type="time" defaultValue={x?.desdeHora?.slice(0, 5) ?? ""} /></Campo><Campo etiqueta="A la hora"><Entrada name="hastaHora" type="time" defaultValue={x?.hastaHora?.slice(0, 5) ?? ""} /></Campo>
      </div>
      <fieldset><legend className="mb-1">Días</legend><div className="flex flex-wrap gap-x-4">{DIAS_SEMANA.map((d, i) => <Interruptor key={d} name="dias" value={i + 1} defaultChecked={!x || x.dias.includes(i + 1)}>{d}</Interruptor>)}</div></fieldset>
      <div className="grid gap-4 sm:grid-cols-3">
        <Campo etiqueta="Mensajes al día" ayuda={`Rol: ${elegido?.limiteDia ?? "general"}`}><Entrada name="limiteDia" type="number" min={0} defaultValue={x?.limiteDia ?? ""} /></Campo><Campo etiqueta="Mensajes al mes" ayuda={`Rol: ${elegido?.limiteMes ?? "general"}`}><Entrada name="limiteMes" type="number" min={0} defaultValue={x?.limiteMes ?? ""} /></Campo><Campo etiqueta="IA al mes, en dólares" ayuda={`Rol: ${elegido?.presupuestoMesUsd ?? 1}`}><Entrada name="presupuesto" type="number" min={0} step="0.01" defaultValue={x?.presupuestoMesUsd ?? ""} /></Campo>
      </div>
      <Campo etiqueta="Rol"><Lista value={rol} onChange={(e) => setRol(e.target.value)} opciones={cat.roles.filter((r) => administra(yo) || !r.permisos.includes("*") || r.rol === x?.rol).map((r) => [r.rol, r.nombre])} /></Campo>
      <details className="rounded-[10px] border border-line p-4"><summary className="cursor-pointer">Permisos de esta persona ({efectivos(elegido, cat.permisos, suyos).length} de {cat.permisos.length})</summary>
        <p className="my-3 text-sm text-muted">«Como el rol» sigue los cambios del rol. Negar siempre gana.</p>
        <Excepciones permisos={cat.permisos} rol={(k) => !!elegido && (elegido.permisos.includes("*") || elegido.permisos.includes(k))} suyos={suyos} alCambiar={setSuyos} />
      </details>
      <Interruptor name="prueba" defaultChecked={x?.prueba ?? false}>Es de prueba: recibe respuesta en modo de pruebas</Interruptor>
      <Campo etiqueta="Observaciones"><Area name="notas" maxLength={1000} defaultValue={x?.notas} /></Campo>
      {x && <Orden hace={() => api(`/asistente/accesos/${x.id}/olvidar`, "POST")} listo="Memoria borrada">Borrar lo que recuerda de esta persona</Orden>}
    </Formulario>
  );
}
function Excepciones({ permisos, rol, suyos, alCambiar }: { permisos: Permiso[]; rol: (k: string) => boolean; suyos: Record<string, boolean>; alCambiar: (x: Record<string, boolean>) => void }) {
  const pon = (k: string, v: string) => { const n = { ...suyos }; if (v === "") delete n[k]; else n[k] = v === "si"; alCambiar(n); };
  return <>{grupos(permisos).map((g) => <section key={g.grupo} className="mt-4"><h3>{g.grupo}</h3>{g.permisos.map((p) => (
    <label key={p.clave} className="flex min-h-12 flex-wrap items-center justify-between gap-2 border-t border-line py-1.5"><span className="min-w-0 flex-1 basis-40">{p.nombre}{p.nota && <small className="block text-muted">{p.nota}</small>}</span>
      <Lista className="entrada !w-auto" value={suyos[p.clave] === undefined ? "" : suyos[p.clave] ? "si" : "no"} onChange={(e) => pon(p.clave, e.target.value)} opciones={[["", `Como el rol: ${rol(p.clave) ? "sí" : "no"}`], ["si", "Permitir"], ["no", "Negar"]]} /></label>))}</section>)}</>;
}

export function Roles() {
  const yo = useYo(), de = useDatos<Catalogo>("/asistente/permisos"), [cual, setCual] = useState("ASESOR");
  return <Tarjeta titulo="Roles y permisos"><Datos de={de}>{(c) => {
    const r = c.roles.find((x) => x.rol === cual) ?? c.roles[0], todo = r.permisos.includes("*");
    return <><div className="mb-4 max-w-sm"><Campo etiqueta="Rol"><Lista value={r.rol} onChange={(e) => setCual(e.target.value)} opciones={c.roles.map((x) => [x.rol, x.nombre])} /></Campo></div>
      <Formulario key={r.rol + r.permisos.join()} boton="Guardar rol" listo="Rol guardado" alEnviar={(f) => { if (todo || !configura(yo)) throw new Error("Este rol no se puede cambiar."); const n = (k: string) => (valor(f, k) === "" ? null : Number(valor(f, k))); return api(`/asistente/roles/${r.rol}`, "PUT", { permisos: f.getAll("p"), limiteDia: n("dia"), limiteMes: n("mes"), presupuestoMesUsd: n("gasto") }); }}>
        <p className="text-muted">{todo ? "Siempre tiene todos los permisos." : "Los cambios valen desde el siguiente mensaje para todas las personas con este rol. Lo que no esté marcado queda negado."}</p>
        <fieldset disabled={todo || !configura(yo)} className="grid gap-x-8 gap-y-5 md:grid-cols-2">{grupos(c.permisos).map((g) => <div key={g.grupo}><h3>{g.grupo}</h3>{g.permisos.map((p) => <Interruptor key={p.clave} name="p" value={p.clave} defaultChecked={todo || r.permisos.includes(p.clave)}>{p.nombre}{p.nota && <small className="block text-muted">{p.nota}</small>}</Interruptor>)}</div>)}</fieldset>
        <div className="grid gap-4 sm:grid-cols-3"><Campo etiqueta="Mensajes al día"><Entrada name="dia" type="number" min={0} defaultValue={r.limiteDia ?? ""} /></Campo><Campo etiqueta="Mensajes al mes"><Entrada name="mes" type="number" min={0} defaultValue={r.limiteMes ?? ""} /></Campo><Campo etiqueta="IA al mes, en dólares"><Entrada name="gasto" type="number" min={0} step="0.01" defaultValue={r.presupuestoMesUsd ?? ""} /></Campo></div>
      </Formulario></>;
  }}</Datos></Tarjeta>;
}
