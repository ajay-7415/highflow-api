import { createApp } from './app';
import { envConfig, validateEnvConfig } from './config/env.config';
import { AppLogger } from './shared/logger/logger';
import { container } from './config/container';
import { QueueWorker } from './infrastructure/queue/queue-worker';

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

const gracefulShutdown = async (signal: string) => {
  AppLogger.info(`Received ${signal}. Starting graceful shutdown...`);

  // 1. Drain and stop background queue worker
  try {
    await queueWorker.stop();
  } catch (err: any) {
    AppLogger.error('Error stopping queue worker during shutdown', { error: err.message });
  }

  // 2. Close HTTP Server
  server.close(() => {
    AppLogger.info('HTTP server closed successfully.');
    process.exit(0);
  });

  setTimeout(() => {
    AppLogger.error('Forced shutdown due to timeout.');
    process.exit(1);
  }, 10000).unref();
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

export { server, queueWorker };
