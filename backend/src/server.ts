import { createApp } from './app';
import { envConfig, validateEnvConfig } from './config/env.config';
import { AppLogger } from './shared/logger/logger';
import { container } from './config/container';
import { QueueWorker } from './infrastructure/queue/queue-worker';
import { EventStreamService } from './infrastructure/services/event-stream.service';
import type { ISqlClient } from './domain/ports/sql-client.port';

validateEnvConfig();

const app = createApp();
const queueWorker = container.resolve(QueueWorker);

const server = app.listen(envConfig.PORT, () => {
  AppLogger.info(`🚀 ${envConfig.APP_NAME} started successfully`, {
    port: envConfig.PORT,
    environment: envConfig.NODE_ENV,
    apiPrefix: envConfig.API_PREFIX,
  });

  // Start background queue processing worker
  queueWorker.start(envConfig.QUEUE_BACKOFF_FACTOR_MS ? 1500 : 2000, 10);
});

let shuttingDown = false;

const gracefulShutdown = async (signal: string) => {
  if (shuttingDown) return;
  shuttingDown = true;
  AppLogger.info(`Received ${signal}. Starting graceful shutdown...`);

  const forceExit = setTimeout(() => {
    AppLogger.error('Forced shutdown due to timeout.');
    process.exit(1);
  }, 10000);
  forceExit.unref();

  try {
    // 1. Drain and stop background queue worker
    await queueWorker.stop();

    // 2. Close SSE streams so clients reconnect to another instance
    container.resolve(EventStreamService).shutdown();

    // 3. Stop accepting new HTTP connections and wait for in-flight requests
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
    AppLogger.info('HTTP server closed successfully.');

    // 4. Release the PostgreSQL pool, if one was opened
    if (container.isRegistered('ISqlClient')) {
      const sql = container.resolve<ISqlClient>('ISqlClient');
      if (typeof sql.end === 'function') {
        await sql.end();
      }
    }
  } catch (err: any) {
    AppLogger.error('Error during graceful shutdown', { error: err?.message || String(err) });
    clearTimeout(forceExit);
    process.exit(1);
  }

  clearTimeout(forceExit);
  process.exit(0);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

export { server, queueWorker };
