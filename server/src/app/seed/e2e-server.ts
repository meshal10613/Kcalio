import "dotenv/config";
import { buildApp } from "../../app";
import { env } from "../config/env";
import { disconnectPrisma, prisma } from "../lib/prisma";
import { InMemoryCacheService } from "../lib/redis";
import { NoopPushDispatcher } from "../modules/notifications/notifications.queue";

async function main() {
  const cache = new InMemoryCacheService();
  const { app } = await buildApp({
    prisma,
    cache,
    pushDispatcher: new NoopPushDispatcher(),
    enableRateLimit: false,
    enableSwagger: false,
    logger: false,
  });

  const shutdown = async () => {
    await app.close();
    await cache.disconnect();
    await disconnectPrisma();
    process.exit(0);
  };

  process.on("SIGINT", () => void shutdown());
  process.on("SIGTERM", () => void shutdown());

  await app.listen({ host: "0.0.0.0", port: env.PORT });
  console.log(`Kcalio E2E API server listening at http://127.0.0.1:${env.PORT}`);
}

main().catch((err) => {
  console.error("E2E server failed:", err);
  process.exit(1);
});
