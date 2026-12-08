import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Khata — expense ledger",
    short_name: "Khata",
    description: "A quiet ledger of what goes out and what comes in.",
    start_url: "/",
    display: "standalone",
    background_color: "#f1f5f2",
    theme_color: "#f1f5f2",
    icons: [
      {
        src: "/icon.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
