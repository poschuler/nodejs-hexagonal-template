import { Kysely, PostgresDialect, sql } from "kysely";
import { pino } from "pino";

import { createProductsModule } from "../modules/products/index.js";
import { loadApiConfig } from "../shared/config/config.js";
import { buildServer } from "../shared/http/build-server.js";
import { createPool } from "../shared/postgres/create-pool.js";
import { shutdownOnSignals } from "./shutdown.js";

const config = loadApiConfig(process.env);
const logger = pino({ level: config.app.logLevel });
const db = new Kysely<unknown>({
  dialect: new PostgresDialect({
    pool: createPool(config.db.postgres, logger),
  }),
});

const app = await buildServer({
  logger,
  docsEnabled: config.http.docsEnabled,
  readinessChecks: {
    postgres: async () => {
      await sql`select 1`.execute(db);
    },
  },
});
createProductsModule({ db }).addRoutes(app);

app.addHook("onClose", async () => {
  await db.destroy();
});
shutdownOnSignals(app);

await app.listen({ port: config.http.port, host: config.http.host });
