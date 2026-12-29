import { plano, PROPIEDADES } from "./formato";
import type { PropiedadDatos } from "./tipos";

/** Excel en español suele guardar en Windows-1252; si el archivo no es UTF-8 válido se lee así. */
export function decodificar(b: ArrayBuffer) {
  try { return new TextDecoder("utf-8", { fatal: true }).decode(b); } catch { return new TextDecoder("windows-1252").decode(b); }
}

/** Para abrir en Excel: con acentos, comillas donde hacen falta y sin que una celda se ejecute como fórmula. */
export function escribirCsv(filas: (string | number | null)[][]) {
  return "\uFEFF" + filas.map((f) => f.map((v) => { const t = String(v ?? ""), s = typeof v === "string" && /^[=+\-@\t\r]/.test(t) ? "'" + t : t; return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(",")).join("\r\n");
}
export function descargar(archivo: string, texto: string) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([texto], { type: "text/csv;charset=utf-8" })); a.download = archivo; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Lector de CSV: comillas, saltos dentro de comillas, y coma o punto y coma según el encabezado. */
export function leerCsv(texto: string): { linea: number; celdas: string[] }[] {
  const t = texto.replace(/^\uFEFF/, "");
  const encabezado = t.split(/\r?\n/, 1)[0];
  const sep = encabezado.split(";").length > encabezado.split(",").length ? ";" : ",";
  const filas: { linea: number; celdas: string[] }[] = [];
  let celdas: string[] = [], celda = "", dentro = false, linea = 1, inicio = 1;
  const cerrar = () => {
    celdas.push(celda.trim());
    if (celdas.some((c) => c)) filas.push({ linea: inicio, celdas });
    celdas = []; celda = "";
  };
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (c === "\n") linea++;
    if (dentro) {
      if (c !== '"') celda += c;
      else if (t[i + 1] === '"') { celda += '"'; i++; } else dentro = false;
    } else if (c === '"' && !celda.trim()) { celda = ""; dentro = true; }
    else if (c === sep) { celdas.push(celda.trim()); celda = ""; }
    else if (c === "\n") { cerrar(); inicio = linea; }
    else if (c !== "\r") celda += c;
  }
  if (dentro) throw new Error(`Hay unas comillas sin cerrar en el renglón ${inicio}`);
  cerrar();
  return filas;
}

export const COLUMNAS = ["clave", "titulo", "operacion", "tipo", "zona", "precio", "estado", "caracteristicas", "ficha", "captador", "recamaras", "banos", "superficie", "foto"];
const OBLIGATORIAS = COLUMNAS.slice(0, 7);
export type Renglon = { linea: number; clave: string; titulo: string; errores: string[]; datos: PropiedadDatos | null };

/** Revisa cada renglón con las mismas reglas del servidor. Nunca completa lo que falta. */
export function revisar(texto: string, asesores: { id: number; nombre: string }[]): Renglon[] {
  const [cabeza, ...filas] = leerCsv(texto);
  if (!cabeza) throw new Error("El archivo está vacío");
  const nombres = cabeza.celdas.map(plano);
  const faltan = OBLIGATORIAS.filter((c) => !nombres.includes(c));
  if (faltan.length) throw new Error("Faltan columnas: " + faltan.join(", "));
  if (!filas.length) throw new Error("El archivo no tiene propiedades");
  if (filas.length > 1000) throw new Error("Son más de 1,000 propiedades: divida el archivo");

  const vistas = new Map<string, number>();
  return filas.map(({ linea, celdas }) => {
    const v = (c: string) => celdas[nombres.indexOf(c)] ?? "";
    const errores: string[] = [];
    const texto = (c: string, max: number, pide = true) => {
      const x = v(c);
      if (pide && !x) errores.push(`falta ${c}`);
      if (x.length > max) errores.push(`${c} pasa de ${max} letras`);
      return x;
    };
    const clave = texto("clave", 40);
    if (clave && !/^[A-Za-z0-9-]+$/.test(clave)) errores.push("la clave solo lleva letras, números y guiones");
    const antes = vistas.get(clave.toLowerCase());
    if (clave && antes) errores.push(`clave repetida (renglón ${antes})`); else vistas.set(clave.toLowerCase(), linea);
    const titulo = texto("titulo", 200), tipo = texto("tipo", 60), zona = texto("zona", 120);
    const operacion = v("operacion").toUpperCase();
    if (!["VENTA", "RENTA"].includes(operacion)) errores.push("operación debe ser VENTA o RENTA");
    const estado = plano(v("estado")).toUpperCase().replace(/\s+/g, "_");
    if (!Object.hasOwn(PROPIEDADES, estado)) errores.push("estado no válido");
    const numero = v("precio").replace(/^(mxn)?\s*\$?\s*/i, "").replace(/\s*mxn$/i, "");
    const precio = /^(\d+|\d{1,3}(,\d{3})+)(\.\d{1,2})?$/.test(numero) ? Number(numero.replaceAll(",", "")) : NaN;
    if (!(precio > 0 && precio < 1e12)) errores.push("precio no válido");
    if (nombres.includes("moneda") && !["", "MXN"].includes(v("moneda").toUpperCase())) errores.push("solo se aceptan precios en MXN");
    const caracteristicas = texto("caracteristicas", 600, false), fichaUrl = texto("ficha", 500, false);
    if (fichaUrl && !/^https:\/\/.+/.test(fichaUrl)) errores.push("la ficha debe empezar con https://");
    const medida = (c: string, ok: (n: number) => boolean) => {
      const x = v(c);
      if (!x) return null;
      const n = /^\d+(\.\d+)?$/.test(x) ? Number(x) : NaN;
      if (!ok(n)) errores.push(`${c} no válido`);
      return n;
    };
    const recamaras = medida("recamaras", (n) => Number.isInteger(n) && n <= 99), banos = medida("banos", (n) => Number.isInteger(n * 2) && n <= 99), superficieM2 = medida("superficie", (n) => n > 0 && n < 1e7);
    const fotoUrl = texto("foto", 500, false) || null;
    if (fotoUrl && !/^https:\/\/.+/.test(fotoUrl)) errores.push("la foto debe empezar con https://");
    const quien = plano(v("captador"));
    const iguales = quien ? asesores.filter((a) => plano(a.nombre) === quien) : [];
    if (quien && iguales.length !== 1) errores.push(iguales.length ? "hay varios asesores con ese nombre" : "ese captador no está en Asesores");
    return {
      linea, clave, titulo, errores,
      datos: errores.length ? null : { clave, titulo, operacion, tipo, zona, precio, estado, caracteristicas, fichaUrl, captadorId: iguales[0]?.id ?? null, recamaras, banos, superficieM2, fotoUrl },
    };
  });
}
