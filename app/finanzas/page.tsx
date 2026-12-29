import { Icono } from "@/componentes/Icono";
import { Etiqueta, Pagina, Tarjeta } from "@/componentes/ui";

const PARTES = [["Ingresos", "arrow-up-right"], ["Gastos", "arrow-down-right"], ["Comisiones", "handshake"], ["Por cobrar", "clock-3"]];

/** Solo la vista: no consulta nada y no muestra cifras hasta que existan datos reales. */
export default function Finanzas() {
  return (
    <Pagina sobre="Administración" titulo="Finanzas">
      <Tarjeta titulo="Resumen del mes" accion={<Etiqueta tono="aviso">Próximamente</Etiqueta>}>
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">{PARTES.map(([nombre, icono]) => (
          <div key={nombre} className="rounded-[10px] bg-soft px-4 py-3">
            <dt className="flex items-center gap-2 text-sm text-muted"><Icono n={icono} t={16} />{nombre}</dt>
            <dd className="mt-1 text-xl font-semibold"><span aria-hidden="true">—</span><span className="sr-only">Sin datos</span></dd>
          </div>
        ))}</dl>
        <p className="mt-4 text-muted">Este apartado todavía no tiene datos.</p>
      </Tarjeta>
    </Pagina>
  );
}
