import { buildApp } from "./app";
import { env } from "./app/config/env";
import { startDailyCronJob } from "./app/cron/daily.cron";
import { disconnectPrisma, prisma } from "./app/lib/prisma";

async function start() {
  const { app, cache } = await buildApp();
  const dailyCron = startDailyCronJob({
    prisma,
    schedule: env.CRON_DAILY_SCHEDULE,
    timezone: env.CRON_TIMEZONE,
    enabled: env.CRON_ENABLED_RESOLVED,
    logger: app.log,
  });

  let shuttingDown = false;
  const shutdown = async (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    app.log.info({ signal }, "Shutting down Fastify server gracefully...");
    try {
      dailyCron.task?.stop();
      await app.close();
      await cache.disconnect();
      await disconnectPrisma();
      process.exit(0);
    } catch (err) {
      app.log.error({ err }, "Error during graceful shutdown");
      process.exit(1);
    }
  };

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));

  try {
    await app.listen({ host: env.HOST, port: env.PORT });
    app.log.info(
      `${env.APP_NAME} Fastify server listening at http://${env.HOST}:${env.PORT} (Swagger: /docs)`
    );
  } catch (err) {
    app.log.error({ err }, "Failed to start Fastify server");
    dailyCron.task?.stop();
    await cache.disconnect();
    await disconnectPrisma();
    process.exit(1);
  }
}

void start();
