import dotenv from 'dotenv';

dotenv.config({ quiet: true });

export type DbDialect = 'mysql' | 'postgres';

export interface AppConfig {
  nodeEnv: string;
  port: number;
  logLevel: string;
  clientUrl: string;
  db: {
    dialect: DbDialect;
    host: string;
    port: number;
    name: string;
    user: string;
    password: string;
  };
  jwt: {
    secret: string;
    expiresIn: string;
  };
}

const toNumber = (value: string | undefined, fallback: number): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const dialect: DbDialect = process.env.DB_DIALECT === 'postgres' ? 'postgres' : 'mysql';

export const config: AppConfig = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: toNumber(process.env.PORT, 5000),
  logLevel: process.env.LOG_LEVEL ?? 'info',
  clientUrl: process.env.CLIENT_URL ?? 'http://localhost:5173',
  db: {
    dialect,
    host: process.env.DB_HOST ?? 'localhost',
    port: toNumber(process.env.DB_PORT, dialect === 'postgres' ? 5432 : 3306),
    name: process.env.DB_NAME ?? 'notes_app',
    user: process.env.DB_USER ?? 'root',
    password: process.env.DB_PASSWORD ?? '',
  },
  jwt: {
    secret: process.env.JWT_SECRET ?? 'dev-only-secret-change-me',
    expiresIn: process.env.JWT_EXPIRES_IN ?? '1d',
  },
};

export const isTest = (): boolean => config.nodeEnv === 'test';
