import pino, { Logger } from 'pino';
import { config, isTest } from '../config/env';

const usePretty = config.nodeEnv === 'development';

export const logger: Logger = pino({
  level: isTest() ? 'silent' : config.logLevel,
  base: { service: 'notes-app-backend' },
  timestamp: pino.stdTimeFunctions.isoTime,
  redact: {
    paths: ['req.headers.authorization', 'password', '*.password'],
    censor: '[REDACTED]',
  },
  ...(usePretty
    ? {
        transport: {
          target: 'pino-pretty',
          options: { colorize: true, translateTime: 'SYS:standard', ignore: 'pid,hostname' },
        },
      }
    : {}),
});
