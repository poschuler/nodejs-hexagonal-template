import { Kysely, PostgresDialect } from "kysely";
import { pino } from "pino";

import { productsMigrations } from "../modules/products/index.js";
import { loadMigrateConfig } from "../shared/config/config.js";
import { createPool } from "../shared/postgres/create-pool.js";
import { migrateDown, migrateToLatest } from "../shared/postgres/migrations.js";

const command = process.argv[2] ?? "latest";

if (command !== "latest" && command !== "down") {
  throw new Error(`Unknown command "${command}": use "latest" or "down"`);
}

const config = loadMigrateConfig(process.env);
const logger = pino({ level: config.app.logLevel });
const db = new Kysely<unknown>({
  dialect: new PostgresDialect({
    pool: createPool(config.db.postgres, logger),
  }),
});

try {
  const migrate = command === "down" ? migrateDown : migrateToLatest;
  await migrate(db, productsMigrations, logger);
  logger.info({ command }, "Migrations finished");
} finally {
  await db.destroy();
}
