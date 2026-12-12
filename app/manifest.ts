import type { MetadataRoute } from "next";
import { APP_FULL_NAME, APP_ICON, APP_NAME } from "@/lib/app-env";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: APP_FULL_NAME,
    short_name: APP_NAME,
    description: "A quiet ledger of what goes out and what comes in.",
    start_url: "/",
    display: "standalone",
    background_color: "#f1f5f2",
    theme_color: "#f1f5f2",
    icons: [
      {
        src: APP_ICON,
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
