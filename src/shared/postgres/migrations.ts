import { promises as fs } from "node:fs";
import path from "node:path";

import type { Kysely } from "kysely";
import {
  FileMigrationProvider,
  type MigrationResultSet,
  Migrator,
} from "kysely/migration";
import type { BaseLogger } from "pino";

// What a module gives to have its tables created. The migrator creates the
// schema and keeps there the list of what was applied, so each module moves
// on its own.
export type ModuleMigrations = {
  readonly schema: string;
  readonly folder: string;
};

export async function migrateToLatest(
  db: Kysely<unknown>,
  migrations: ModuleMigrations,
  logger: BaseLogger,
): Promise<void> {
  report(await createMigrator(db, migrations).migrateToLatest(), logger);
}

// Reverts only the last migration.
export async function migrateDown(
  db: Kysely<unknown>,
  migrations: ModuleMigrations,
  logger: BaseLogger,
): Promise<void> {
  report(await createMigrator(db, migrations).migrateDown(), logger);
}

function createMigrator(
  db: Kysely<unknown>,
  { schema, folder }: ModuleMigrations,
): Migrator {
  return new Migrator({
    db,
    provider: new FileMigrationProvider({ fs, path, migrationFolder: folder }),
    migrationTableSchema: schema,
  });
}

// Kysely gives back the failure instead of throwing it.
function report(
  { error, results = [] }: MigrationResultSet,
  logger: BaseLogger,
): void {
  if (error !== undefined) {
    // They run in one transaction, so the ones before it are undone too,
    // although Kysely reports them as a success.
    const failed = results.find(({ status }) => status === "Error");
    logger.error(
      { migration: failed?.migrationName },
      "Migration failed, no change was kept",
    );

    throw error instanceof Error
      ? error
      : new Error("Migration failed", { cause: error });
  }

  for (const { migrationName, direction } of results) {
    logger.info({ migration: migrationName, direction }, "Migration done");
  }
}
