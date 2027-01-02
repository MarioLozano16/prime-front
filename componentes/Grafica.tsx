"use client";
import { useEffect, useId, useRef, useState } from "react";
import { cambio, curva, marcas } from "@/lib/grafica";
import { diaCorto } from "@/lib/formato";
import type { Resumen } from "@/lib/tipos";
import { Icono } from "./Icono";

const Degradado = ({ id, fuerza }: { id: string; fuerza: number }) => <defs><linearGradient id={id} x2="0" y2="1"><stop stopColor="var(--acento)" stopOpacity={fuerza} /><stop offset="1" stopColor="var(--acento)" stopOpacity="0" /></linearGradient></defs>;
const corto = (d: string) => diaCorto(d).replace(".", "");
const cuantos = (n: number) => `${n} ${n === 1 ? "prospecto" : "prospectos"}`;

export function Kpi({ icono, nombre, de }: { icono: string; nombre: string; de: Resumen["nuevos"] }) {
  const id = useId(), pct = cambio(de.total, de.anterior), max = Math.max(1, ...de.serie), n = de.serie.length;
  const linea = curva(de.serie.map((v, i) => [n > 1 ? (i * 96) / (n - 1) : 48, 35 - (v / max) * 29]));
  return (
    <div className="ovKpi">
      <span><Icono n={icono} t={17} /> {nombre}</span><b>{de.total.toLocaleString("es-MX")}</b>
      <small>{pct === null ? "Sin datos del periodo anterior"
        : <><strong className={pct < 0 ? "baja" : ""}>{pct !== 0 && <Icono n={pct > 0 ? "arrow-up-right" : "arrow-down-right"} t={14} />}{pct > 0 && "+"}{pct.toLocaleString("es-MX")}%</strong> vs. periodo anterior</>}</small>
      {de.total > 0 && n > 1 && <svg viewBox="-1 0 98 40" aria-hidden="true"><Degradado id={id} fuerza={0.22} /><path d={`${linea} L96 40H0Z`} fill={`url(#${id})`} /><path d={linea} fill="none" stroke="var(--acento)" strokeLinecap="round" strokeWidth="1.6" /></svg>}
    </div>
  );
}

/** Prospectos por día. Con el dedo o el ratón se elige un día; para lectores de pantalla va la misma tabla. */
export function PorDia({ dias }: { dias: Resumen["dias"] }) {
  const caja = useRef<HTMLDivElement>(null), id = useId();
  const [{ w, h }, medir] = useState({ w: 0, h: 0 }), [toca, setToca] = useState<number | null>(null);
  useEffect(() => {
    const o = new ResizeObserver(([e]) => medir({ w: e.contentRect.width, h: e.contentRect.height }));
    if (caja.current) o.observe(caja.current);
    return () => o.disconnect();
  }, []);
  const n = dias.length, chico = w < 470, arriba = 46, abajo = h - 44, izq = chico ? 24 : 32, der = w - (chico ? 15 : 20);
  const ejes = marcas(Math.max(0, ...dias.flatMap((d) => [d.actual, d.anterior]))), tope = ejes[4];
  const x = (i: number) => (n > 1 ? izq + ((der - izq) * i) / (n - 1) : (izq + der) / 2), y = (v: number) => abajo - ((abajo - arriba) * v) / tope;
  const linea = (k: "actual" | "anterior") => curva(dias.map((d, i) => [x(i), y(d[k])]));
  const mayor = dias.reduce((m, d, i) => (d.actual > dias[m].actual ? i : m), 0), i = Math.min(toca ?? mayor, n - 1), d = dias[i];
  const cada = Math.max(1, Math.ceil((n - 1) / (chico ? 4 : 13))), ancho = chico ? 136 : 160;
  return <>
    <div id="chart" ref={caja} aria-hidden="true" onPointerLeave={() => setToca(null)}
      onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setToca(Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left - izq) / (der - izq)) * (n - 1))))); }}>
      {w > 0 && h > 0 && d && (
        <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} fontSize={chico ? 10 : 12} fill="var(--muted)">
          <Degradado id={id} fuerza={0.28} />
          {ejes.map((v) => <g key={v}><text x="0" y={y(v) + 4}>{v}</text><path d={`M${izq} ${y(v)}H${der}`} stroke="var(--line)" strokeDasharray={v ? "3 4" : undefined} /></g>)}
          {dias.map((k, j) => (n - 1 - j) % cada === 0 && <text key={k.fecha} x={x(j)} y={h - 19} textAnchor="middle">{j < cada || k.fecha.endsWith("-01") || cada > 3 ? corto(k.fecha) : Number(k.fecha.slice(8))}</text>)}
          {n > 1 && <>
            <path d={`${linea("actual")} L${der} ${abajo}H${izq}Z`} fill={`url(#${id})`} />
            <path d={linea("anterior")} fill="none" stroke="var(--muted)" strokeWidth="1.7" strokeDasharray="5 6" strokeLinecap="round" />
            <path d={linea("actual")} fill="none" stroke="var(--acento)" strokeWidth="2.6" strokeLinecap="round" />
          </>}
          <path d={`M${x(i)} ${y(d.actual) + 6}V${abajo}`} stroke="var(--acento)" opacity=".7" strokeDasharray="4 3" />
          <circle cx={x(i)} cy={y(d.actual)} r="10" fill="#e5c588" opacity=".18" /><circle cx={x(i)} cy={y(d.actual)} r="4.6" stroke="var(--acento)" strokeWidth="2.4" fill="#231e14" />
          <g transform={`translate(${Math.max(0, Math.min(w - ancho, x(i) - ancho / 2))} ${Math.max(2, y(d.actual) - 43)})`}>
            <rect width={ancho} height="27" rx="6" fill="var(--primary)" /><text x={ancho / 2} y="18" fontWeight="600" textAnchor="middle" fill="var(--on-primary)">{corto(d.fecha)} · {cuantos(d.actual)}</text>
          </g>
        </svg>
      )}
    </div>
    <table className="sr-only"><caption>Prospectos por día</caption><thead><tr><th>Día</th><th>Periodo actual</th><th>Periodo anterior</th></tr></thead><tbody>{dias.map((k) => <tr key={k.fecha}><td>{corto(k.fecha)}</td><td>{k.actual}</td><td>{k.anterior}</td></tr>)}</tbody></table>
  </>;
}
