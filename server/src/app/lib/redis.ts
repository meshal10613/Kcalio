import { Redis } from "ioredis";
import type { ConnectionOptions } from "bullmq";
import { env } from "../config/env";
import type { CacheService } from "./cache";

export function parseBullMqConnection(redisUrl = env.REDIS_URL): ConnectionOptions {
  const parsed = new URL(redisUrl);
  const rawDb = parsed.pathname.replace(/^\/+/, "");
  const dbNum = rawDb ? Number(rawDb) : undefined;

  return {
    host: parsed.hostname,
    port: Number(parsed.port || 6379),
    ...(parsed.username ? { username: decodeURIComponent(parsed.username) } : {}),
    ...(parsed.password ? { password: decodeURIComponent(parsed.password) } : {}),
    ...(dbNum !== undefined && Number.isInteger(dbNum) && dbNum >= 0
      ? { db: dbNum }
      : {}),
    ...(parsed.protocol === "rediss:" ? { tls: {} } : {}),
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
  };
}

export class RedisCacheService implements CacheService {
  public readonly client: Redis;

  constructor(redisUrl = env.REDIS_URL) {
    this.client = new Redis(redisUrl, {
      maxRetriesPerRequest: 1,
      enableReadyCheck: true,
      lazyConnect: true,
      enableOfflineQueue: false,
      connectTimeout: 1500,
      retryStrategy: (times) => Math.min(times * 500, 3000),
    });

    this.client.on("error", (err) => {
      if (env.NODE_ENV !== "test") {
        console.warn("[Redis] Connection warning:", err.message);
      }
    });
  }

  private async ensureConnected(): Promise<boolean> {
    if (this.client.status === "ready") {
      return true;
    }
    if (this.client.status === "wait") {
      try {
        await this.client.connect();
        return true;
      } catch {
        return false;
      }
    }
    return this.client.status === "connect" || this.client.status === "connecting";
  }

  async get<T>(key: string): Promise<T | null> {
    try {
      if (!(await this.ensureConnected())) return null;
      const raw = await this.client.get(key);
      if (!raw) return null;
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  async set(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    try {
      if (!(await this.ensureConnected())) return;
      await this.client.set(key, JSON.stringify(value), "EX", Math.max(1, ttlSeconds));
    } catch {
      // Cache failures degrade gracefully to PostgreSQL
    }
  }

  async getString(key: string): Promise<string | null> {
    try {
      if (!(await this.ensureConnected())) return null;
      return await this.client.get(key);
    } catch {
      return null;
    }
  }

  async setString(key: string, value: string, ttlSeconds: number): Promise<void> {
    try {
      if (!(await this.ensureConnected())) return;
      await this.client.set(key, value, "EX", Math.max(1, ttlSeconds));
    } catch {
      // Cache failures degrade gracefully
    }
  }

  async del(...keys: string[]): Promise<void> {
    if (keys.length === 0) return;
    try {
      if (!(await this.ensureConnected())) return;
      await this.client.del(...keys);
    } catch {
      // Cache failures degrade gracefully
    }
  }

  async delByPrefix(prefix: string): Promise<void> {
    try {
      if (!(await this.ensureConnected())) return;
      const stream = this.client.scanStream({
        match: `${prefix}*`,
        count: 100,
      });

      const keysToDelete: string[] = [];
      for await (const batch of stream) {
        for (const key of batch as string[]) {
          keysToDelete.push(key);
        }
      }

      if (keysToDelete.length > 0) {
        await this.client.del(...keysToDelete);
      }
    } catch {
      // Cache failures degrade gracefully
    }
  }

  async ping(): Promise<{ ok: boolean; latencyMs: number }> {
    const start = performance.now();
    try {
      if (!(await this.ensureConnected())) {
        return { ok: false, latencyMs: Math.round(performance.now() - start) };
      }
      const res = await this.client.ping();
      return {
        ok: res === "PONG",
        latencyMs: Math.round(performance.now() - start),
      };
    } catch {
      return { ok: false, latencyMs: Math.round(performance.now() - start) };
    }
  }

  async disconnect(): Promise<void> {
    if (this.client.status === "end") return;
    try {
      await this.client.quit();
    } catch {
      this.client.disconnect();
    }
  }
}

export class InMemoryCacheService implements CacheService {
  private readonly store = new Map<string, { value: string; expiresAt: number }>();

  async get<T>(key: string): Promise<T | null> {
    const raw = await this.getString(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  async set(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    await this.setString(key, JSON.stringify(value), ttlSeconds);
  }

  async getString(key: string): Promise<string | null> {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return entry.value;
  }

  async setString(key: string, value: string, ttlSeconds: number): Promise<void> {
    this.store.set(key, {
      value,
      expiresAt: Date.now() + Math.max(1, ttlSeconds) * 1000,
    });
  }

  async del(...keys: string[]): Promise<void> {
    for (const key of keys) {
      this.store.delete(key);
    }
  }

  async delByPrefix(prefix: string): Promise<void> {
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        this.store.delete(key);
      }
    }
  }

  async ping(): Promise<{ ok: boolean; latencyMs: number }> {
    return { ok: true, latencyMs: 0 };
  }

  async disconnect(): Promise<void> {
    this.store.clear();
  }
}
