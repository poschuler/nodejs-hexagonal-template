import { randomUUID } from "node:crypto";

import { Kysely, PostgresDialect, sql } from "kysely";
import { pino } from "pino";
import { inject, onTestFinished } from "vitest";

import type { PostgresConfig } from "#src/shared/config/config.js";
import { createPool } from "#src/shared/postgres/create-pool.js";

export const silentLogger = pino({ level: "silent" });

// An empty database for the test that asks for it, closed when that test
// ends: tests never see each other's tables or data.
export async function createTestDatabase(): Promise<Kysely<unknown>> {
  const server = inject("postgres");
  const dbName = `test_${randomUUID().replaceAll("-", "")}`;

  const admin = connect(server);
  try {
    await sql`create database ${sql.id(dbName)}`.execute(admin);
  } finally {
    await admin.destroy();
  }

  const db = connect({ ...server, dbName });
  onTestFinished(() => db.destroy());

  return db;
}

function connect(config: PostgresConfig): Kysely<unknown> {
  return new Kysely({
    dialect: new PostgresDialect({ pool: createPool(config, silentLogger) }),
  });
}
