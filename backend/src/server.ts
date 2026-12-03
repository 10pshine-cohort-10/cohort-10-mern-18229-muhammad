import http from 'http';
import { createApp } from './app';
import { config } from './config/env';
import { logger } from './utils/logger';

const start = async (): Promise<void> => {
  try {
    const app = createApp();
    const server = http.createServer(app);

    server.listen(config.port, () => {
      logger.info(`Server listening on http://localhost:${config.port} (${config.nodeEnv})`);
    });

    const shutdown = (signal: string): void => {
      logger.info(`${signal} received, shutting down gracefully`);
      server.close(() => process.exit(0));
    };
    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    logger.fatal({ err: error }, 'Failed to start server');
    process.exit(1);
  }
};

process.on('unhandledRejection', (reason: unknown) => {
  logger.error({ err: reason }, 'Unhandled promise rejection');
});

process.on('uncaughtException', (error: Error) => {
  logger.fatal({ err: error }, 'Uncaught exception');
  process.exit(1);
});

void start();
