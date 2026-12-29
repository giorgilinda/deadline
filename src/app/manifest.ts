import type { MetadataRoute } from "next";
import { APP_DESCRIPTION, APP_NAME } from "@/utils/constants";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: APP_NAME,
    short_name: APP_NAME,
    description: APP_DESCRIPTION,
    start_url: "/",
    display: "standalone",
    background_color: "#f4f5f7",
    theme_color: "#23252c",
    // Su Android: tenere premuta l'icona per aprire una schermata, o trascinarla sulla home.
    shortcuts: ["Oggi", "Eventi", "Scadenze"].map((name) => ({
      name,
      url: `/?scheda=${name}`,
      icons: [{ src: "/icons/192", sizes: "192x192", type: "image/png" }],
    })),
    icons: [
      { src: "/icons/192", sizes: "192x192", type: "image/png" },
      { src: "/icons/512", sizes: "512x512", type: "image/png" },
      { src: "/icons/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
