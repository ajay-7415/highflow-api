import pino from 'pino';
import { envConfig } from '../../config/env.config';

const isProduction = envConfig.NODE_ENV === 'production';

export const logger = pino({
  level: envConfig.LOG_LEVEL || (isProduction ? 'info' : 'debug'),
  timestamp: pino.stdTimeFunctions.isoTime,
  formatters: {
    level: (label: string) => ({ level: label.toUpperCase() }),
  },
  transport: isProduction
    ? undefined
    : {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'SYS:standard',
          ignore: 'pid,hostname',
        },
      },
});

export interface LogContext {
  requestId?: string;
  userId?: string;
  locationId?: string;
  action?: string;
  [key: string]: any;
}

export class AppLogger {
  static info(message: string, context?: LogContext): void {
    logger.info(context || {}, message);
  }

  static warn(message: string, context?: LogContext): void {
    logger.warn(context || {}, message);
  }

  static error(message: string, error?: Error | unknown, context?: LogContext): void {
    const errObj = error instanceof Error
      ? { name: error.name, message: error.message, stack: error.stack }
      : { error };
    logger.error({ ...context, err: errObj }, message);

    // Forward to ErrorTracker sink asynchronously
    if (error) {
      import('../error-tracking').then(({ ErrorTracker }) => {
        ErrorTracker.captureException(error, context).catch(() => {});
      }).catch(() => {});
    }
  }

  static debug(message: string, context?: LogContext): void {
    logger.debug(context || {}, message);
  }
}
