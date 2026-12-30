import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

export default function config(fase: string): NextConfig {
  const dev = fase === PHASE_DEVELOPMENT_SERVER;
  const api = (process.env.JLPRIME_API_URL || (dev ? "http://127.0.0.1:8080" : "")).replace(/\/+$/, "");
  const ws = process.env.NEXT_PUBLIC_WS_URL ? new URL(process.env.NEXT_PUBLIC_WS_URL).origin : "";

  const csp = [
    "default-src 'self'",
    // Next pone sus datos de arranque en scripts dentro de la página; por eso hace falta 'unsafe-inline'.
    `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https:", // las fotos de propiedades viven en el sitio que indique la oficina
    "font-src 'self'",
    `connect-src 'self' ${ws}`.trim(),
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");

  return {
    poweredByHeader: false,
    turbopack: { rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } } },
    // Se resuelven al compilar: si cambia JLPRIME_API_URL hay que volver a desplegar.
    rewrites: async () => {
      if (!/^https?:\/\/[^/]+$/.test(api)) throw new Error("Falta JLPRIME_API_URL: ponga la dirección del servidor, sin ruta (ejemplo: https://api.ejemplo.com), y vuelva a compilar.");
      // La televisión es una página aparte, sin nada del CRM: así sus estilos no se mezclan.
      return [{ source: "/tv", destination: "/tv/index.html" }, { source: "/tv/vincular", destination: "/tv/vincular.html" }, { source: "/api/v1/:path*", destination: `${api}/api/v1/:path*` }];
    },
    // Direcciones de antes, para no romper marcadores ni avisos ya enviados.
    redirects: async () => Object.entries({ "/embudo": "/clientes", "/guardias": "/asesores?ver=guardias", "/reparto": "/asesores?ver=reparto", "/pruebas": "/inteligencia/agente" })
      .map(([source, destination]) => ({ source, destination, permanent: false })),
    headers: async () => [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ],
  };
}
