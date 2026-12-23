import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "EMAD AGRI",
    short_name: "EMAD AGRI",
    lang: "fr-SN",
    description: "Du champ au marché. Prototype mobile de démonstration.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#F4EBE0",
    theme_color: "#006B6C",
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
