import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CENTURY 21 JL Prime", short_name: "JL Prime", lang: "es-MX", start_url: "/", display: "standalone",
    background_color: "#000000", theme_color: "#000000", icons: [{ src: "/icono.png", sizes: "512x512", type: "image/png" }],
  };
}
