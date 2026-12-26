import { sql } from "kysely";

import { PostgresProductRepository } from "#src/modules/products/infrastructure/postgres/product/postgres-product.repository.js";
import type { ProductsDatabase } from "#src/modules/products/infrastructure/postgres/products-database.js";
import { productsMigrations } from "#src/modules/products/infrastructure/postgres/products-migrations.js";
import { migrateToLatest } from "#src/shared/postgres/migrations.js";

import { describeProductRepositoryContract } from "../../../../../../contract/modules/products/infrastructure/product-repository.contract.js";
import {
  createTestDatabase,
  silentLogger,
} from "../../../../../support/postgres.js";

describeProductRepositoryContract(async () => {
  const db = await createTestDatabase();
  await migrateToLatest(db, productsMigrations, silentLogger);
  // Opens the connections beforehand. Otherwise the first query is over before
  // the others connect, and nothing really happens at once.
  await Promise.all([1, 2, 3].map(() => sql`select 1`.execute(db)));

  return new PostgresProductRepository(db.$extendTables<ProductsDatabase>());
});
