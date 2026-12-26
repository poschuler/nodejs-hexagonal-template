import { sql } from "kysely";

import type { ProductsDatabase } from "#src/modules/products/infrastructure/postgres/products-database.js";
import { productsMigrations } from "#src/modules/products/infrastructure/postgres/products-migrations.js";
import { PostgresStoreRepository } from "#src/modules/products/infrastructure/postgres/store/postgres-store.repository.js";
import { migrateToLatest } from "#src/shared/postgres/migrations.js";

import { describeStoreRepositoryContract } from "../../../../../../contract/modules/products/infrastructure/store-repository.contract.js";
import {
  createTestDatabase,
  silentLogger,
} from "../../../../../support/postgres.js";

describeStoreRepositoryContract(async () => {
  const db = await createTestDatabase();
  await migrateToLatest(db, productsMigrations, silentLogger);
  // Opens the connections beforehand. Otherwise the first query is over before
  // the others connect, and nothing really happens at once.
  await Promise.all([1, 2, 3].map(() => sql`select 1`.execute(db)));

  return new PostgresStoreRepository(db.$extendTables<ProductsDatabase>());
});
