export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "Kcalio";

export const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export function getClientApiBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_API_URL?.trim() || "";
  if (!raw || raw === "/api" || raw === "/api/v1") {
    return "/api/v1";
  }

  const normalized = raw.replace(/\/+$/, "");

  if (typeof window !== "undefined") {
    try {
      const parsed = new URL(normalized);
      const isLoopbackEnv =
        parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
      const isLoopbackBrowser =
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1";
      if (isLoopbackEnv && isLoopbackBrowser && parsed.hostname !== window.location.hostname) {
        parsed.hostname = window.location.hostname;
        return `${parsed.toString().replace(/\/+$/, "")}/api`;
      }
    } catch {
      // Keep raw normalized URL if not a full URL
    }
  }

  return normalized.endsWith("/api/v1")
    ? normalized
    : normalized.endsWith("/api")
      ? `${normalized}/v1`
      : `${normalized}/api/v1`;
}

export function getInternalApiBaseUrl(): string {
  const raw =
    process.env.API_INTERNAL_URL?.trim() ||
    process.env.NEXT_PUBLIC_API_URL?.trim() ||
    "http://localhost:5000";
  if (raw.startsWith("/")) {
    return "http://localhost:5000";
  }
  const normalized = raw.replace(/\/+$/, "");
  if (normalized.endsWith("/api/v1")) return normalized.slice(0, -7);
  return normalized.endsWith("/api") ? normalized.slice(0, -4) : normalized;
}
