import { createApp } from './app';
import { envConfig } from './config/env.config';
import { AppLogger } from './shared/logger/logger';

const app = createApp();

const server = app.listen(envConfig.PORT, () => {
  AppLogger.info(`🚀 ${envConfig.APP_NAME} started successfully`, {
    port: envConfig.PORT,
    environment: envConfig.NODE_ENV,
    apiPrefix: envConfig.API_PREFIX,
  });
});

const gracefulShutdown = (signal: string) => {
  AppLogger.info(`Received ${signal}. Starting graceful shutdown...`);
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

export { server };
