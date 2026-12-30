import type { Propiedad } from "./tipos";

/** Los mensajes que el cliente manda sin escribir nada. Siempre con una sola clave: 21Online la busca en el primer mensaje. */
export const PLANTILLAS: [string, string, string][] = [
  ["consulta", "Consulta general", "Hola, me interesa la propiedad [CLAVE]. ¿Me podrían proporcionar más información?"],
  ["compra", "Compra", "Hola, estoy interesado en comprar la propiedad [CLAVE]. ¿Me podrían compartir más detalles?"],
  ["renta", "Renta", "Hola, me interesa rentar la propiedad [CLAVE]. ¿Podrían proporcionarme información?"],
  ["visita", "Visita", "Hola, me interesa la propiedad [CLAVE]. ¿Podríamos agendar una visita?"],
  ["publicidad", "Anuncio", "Hola, vi su anuncio de la propiedad [CLAVE] y me gustaría recibir más información."],
];
/** Con clave de solo números se agrega la liga de la ficha: 21Online reconoce las dos y así no depende de una. */
export const llevaLiga = (clave: string) => !/^GI-/i.test(clave);
export function mensaje(plantilla: string, clave: string, ficha: string | null) {
  const t = (PLANTILLAS.find(([k]) => k === plantilla) ?? PLANTILLAS[0])[2].replace("[CLAVE]", clave);
  return ficha ? `${t}\n${ficha}` : t;
}
const palabras = (t: string) => t.toUpperCase().match(/[A-Z0-9]+(?:-+[A-Z0-9]+)*/g) ?? [];
/** Por qué 21Online no reconocería la propiedad con ese mensaje, o null si está bien. */
export function problema(texto: string, clave: string, otras: string[]): string | null {
  const hay = new Set(palabras(texto));
  if (!hay.has(clave.toUpperCase())) return `El mensaje ya no tiene la clave ${clave}. Sin ella, 21Online no sabe de qué propiedad se trata.`;
  const otra = otras.find((o) => o.toUpperCase() !== clave.toUpperCase() && hay.has(o.toUpperCase()));
  if (otra) return `El mensaje también nombra la ${otra}. Con dos propiedades 21Online no liga ninguna.`;
  return /\b(bit\.ly|tinyurl\.com|goo\.gl|t\.co|cutt\.ly|is\.gd|ow\.ly|rb\.gy|acortar\.link)\//i.test(texto) ? "Quiten la liga acortada: 21Online no la reconoce." : null;
}
export const enlace = (numero: string, texto: string) => `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
/** Por qué no se puede hacer el enlace de esa propiedad. */
export const sinEnlace = (p: Propiedad) => (p.clave21 ? null : p.estado === "ACTIVA" ? "21Online no la tiene activa con esa clave: el enlace no la ligaría." : "Ya no está activa: no se anuncia como disponible.");
