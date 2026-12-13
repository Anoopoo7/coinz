import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Coinz — Money Flow",
    short_name: "Coinz",
    description:
      "Mobile-first personal money flow tracker for daily, monthly, and yearly cashflow, trips, and budgets backed by portable JSON.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F6F6F3",
    theme_color: "#111214",
    icons: [
      {
        src: "/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
