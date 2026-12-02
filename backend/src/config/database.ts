import { Sequelize } from 'sequelize';
import { logger } from '../utils/logger';
import { config, isTest } from './env';

/**
 * Builds the Sequelize instance. MySQL is the default; PostgreSQL is supported
 * via DB_DIALECT=postgres. Tests use an in-memory SQLite DB so they run
 * without any external database.
 */
const createSequelize = (): Sequelize => {
  if (isTest()) {
    return new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false });
  }

  return new Sequelize(config.db.name, config.db.user, config.db.password, {
    host: config.db.host,
    port: config.db.port,
    dialect: config.db.dialect,
    logging: (sql: string) => logger.debug({ sql }, 'sequelize'),
    pool: { max: 10, min: 0, acquire: 30000, idle: 10000 },
  });
};

export const sequelize: Sequelize = createSequelize();

export const connectDatabase = async (): Promise<void> => {
  try {
    await sequelize.authenticate();
    // `alter` keeps the schema in sync with the models during development.
    await sequelize.sync({ alter: config.nodeEnv === 'development' });
    logger.info(`Connected to ${config.db.dialect} database "${config.db.name}"`);
  } catch (error) {
    logger.error({ err: error }, 'Unable to connect to the database');
    throw error;
  }
};
