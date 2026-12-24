import type { MetadataRoute } from "next";
import { APP_URL } from "@/lib/env";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = APP_URL.replace(/\/+$/, "");
  const now = new Date();

  return [
    {
      url: baseUrl,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${baseUrl}/login`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/register`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.9,
    },
  ];
}
