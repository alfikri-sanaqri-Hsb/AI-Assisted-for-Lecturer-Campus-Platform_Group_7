import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

// Catatan: `lastModified` sengaja tidak diisi. Dengan Cache Components,
// new Date() saat prerender tidak diizinkan, dan kolom ini bersifat opsional.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: siteUrl,
      changeFrequency: "monthly",
      priority: 1,
    },
  ];
}
