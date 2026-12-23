import type { NextConfig } from "next";

function resolveOriginCandidates(): string[] {
  const candidates = [
    process.env.NEXT_PUBLIC_API_URL,
    process.env.NEXT_PUBLIC_IMAGE_ORIGIN,
    process.env.IMAGE_PUBLIC_BASE_URL,
  ];
  const origins = new Set<string>();
  for (const raw of candidates) {
    const trimmed = raw?.trim();
    if (!trimmed || trimmed === "/api" || trimmed === "/api/v1") continue;
    try {
      const parsed = new URL(trimmed);
      origins.add(parsed.origin);
      if (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") {
        origins.add(
          `${parsed.protocol}//${parsed.hostname === "localhost" ? "127.0.0.1" : "localhost"}:${parsed.port || "4000"}`,
        );
      }
    } catch {
      // Ignore relative paths
    }
  }
  return Array.from(origins);
}

function resolveConnectSources(): string {
  const sources = new Set<string>(["'self'", ...resolveOriginCandidates()]);
  if (process.env.NODE_ENV !== "production") {
    sources.add("ws:");
    sources.add("wss:");
  }
  return Array.from(sources).join(" ");
}

function resolveImageSources(): string {
  const sources = new Set<string>([
    "'self'",
    "data:",
    "blob:",
    "https://raw.githubusercontent.com",
    ...resolveOriginCandidates(),
  ]);
  return Array.from(sources).join(" ");
}

function resolveRemotePatterns() {
  return resolveOriginCandidates().map((origin) => {
    const parsed = new URL(origin);
    return {
      protocol: parsed.protocol.replace(":", "") as "http" | "https",
      hostname: parsed.hostname,
      ...(parsed.port ? { port: parsed.port } : {}),
    };
  });
}

const isHttpsProduction =
  process.env.NODE_ENV === "production" &&
  (process.env.NEXT_PUBLIC_APP_URL ?? "").startsWith("https://");

const cspHeader = [
  "default-src 'self'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "form-action 'self'",
  `img-src ${resolveImageSources()}`,
  "media-src 'self' https://raw.githubusercontent.com blob:",
  "font-src 'self' data:",
  "style-src 'self' 'unsafe-inline'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV !== "production" ? " 'unsafe-eval'" : ""}`,
  `connect-src ${resolveConnectSources()}`,
].join("; ");

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  images: {
    remotePatterns: resolveRemotePatterns(),
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    const securityHeaders = [
      { key: "Content-Security-Policy", value: cspHeader },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      {
        key: "Permissions-Policy",
        value: "camera=(), microphone=(), geolocation=()",
      },
      { key: "X-DNS-Prefetch-Control", value: "off" },
    ];

    if (isHttpsProduction) {
      securityHeaders.push({
        key: "Strict-Transport-Security",
        value: "max-age=31536000; includeSubDomains",
      });
    }

    return [
      {
        source: "/sw.js",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
        ],
      },
      {
        source: "/workouts/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
