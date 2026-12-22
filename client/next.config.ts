import type { NextConfig } from "next";

function resolveConnectSources(): string {
  const sources = new Set<string>(["'self'"]);
  const rawApi = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (rawApi && rawApi !== "/api") {
    try {
      const parsed = new URL(rawApi);
      sources.add(parsed.origin);
      if (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") {
        sources.add(
          `${parsed.protocol}//${parsed.hostname === "localhost" ? "127.0.0.1" : "localhost"}:${parsed.port || "4000"}`,
        );
      }
    } catch {
      // Ignore relative paths
    }
  }
  if (process.env.NODE_ENV !== "production") {
    sources.add("ws:");
    sources.add("wss:");
  }
  return Array.from(sources).join(" ");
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
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "style-src 'self' 'unsafe-inline'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV !== "production" ? " 'unsafe-eval'" : ""}`,
  `connect-src ${resolveConnectSources()}`,
].join("; ");

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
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
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
