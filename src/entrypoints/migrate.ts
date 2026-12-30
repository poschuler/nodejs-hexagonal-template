import { Kysely, PostgresDialect } from "kysely";
import { pino } from "pino";

import { productsMigrations } from "../modules/products/index.js";
import { loadMigrateConfig } from "../shared/config/config.js";
import { createPool } from "../shared/postgres/create-pool.js";
import {
  migrateDown,
  migrateToLatest,
  type ModuleMigrations,
} from "../shared/postgres/migrations.js";

// A new module adds its migrations here.
const modules = [productsMigrations];

const [command = "latest", moduleName] = process.argv.slice(2);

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
  if (command === "down") {
    await migrateDown(db, findModule(moduleName), logger);
  } else {
    // One after the other, in the order of the list.
    for (const migrations of modules) {
      await migrateToLatest(db, migrations, logger);
    }
  }
  logger.info({ command, module: moduleName }, "Migrations finished");
} finally {
  await db.destroy();
}

// Reverting deletes data, so the module is always named, even if there is one.
function findModule(name: string | undefined): ModuleMigrations {
  const found = modules.find(({ schema }) => schema === name);

  if (found === undefined) {
    const names = modules.map(({ schema }) => schema).join(", ");
    throw new Error(`Say which module to revert: ${names}`);
  }

  return found;
}
