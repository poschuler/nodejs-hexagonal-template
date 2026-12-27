import { sql } from "kysely";
import { assert, expect, it } from "vitest";

import { isProductId } from "#src/modules/products/domain/product/product-id.js";
import { Product } from "#src/modules/products/domain/product/product.js";
import { isStoreId } from "#src/modules/products/domain/store/store-id.js";
import { PostgresProductRepository } from "#src/modules/products/infrastructure/postgres/product/postgres-product.repository.js";
import type { ProductsDatabase } from "#src/modules/products/infrastructure/postgres/products-database.js";
import { productsMigrations } from "#src/modules/products/infrastructure/postgres/products-migrations.js";
import { migrateToLatest } from "#src/shared/postgres/migrations.js";

import {
  CORNER_SHOP,
  describeProductRepositoryContract,
  MARKET,
} from "../../../../../../contract/modules/products/infrastructure/product-repository.contract.js";
import { priceOf } from "../../../../../../support/shared-domain.js";
import {
  createTestDatabase,
  silentLogger,
} from "../../../../../support/postgres.js";

const ID = "0193e5a0-7c1b-7a2e-9f3d-2b6c8e4f1a05";
const UNKNOWN_STORE = "0193e5a0-7c1b-7a2e-9f3d-2b6c8e4f1b03";

describeProductRepositoryContract(createRepository);

it("throws on a product of a store that does not exist", async () => {
  const repository = await createRepository();
  assert(isProductId(ID) && isStoreId(UNKNOWN_STORE));
  const product = Product.create({
    id: ID,
    name: "Coffee",
    storeId: UNKNOWN_STORE,
    price: priceOf("10.00", "PEN"),
    now: new Date("2026-12-01T10:00:00.000Z"),
  });
  assert(product.ok);

  await expect(repository.add(product.value)).rejects.toThrow(/foreign key/);
});

async function createRepository(): Promise<PostgresProductRepository> {
  const db = await createTestDatabase();
  await migrateToLatest(db, productsMigrations, silentLogger);
  await sql`
    insert into products.stores (id, name, created_at)
    values (${CORNER_SHOP}, 'Corner shop', now()), (${MARKET}, 'Market', now())
  `.execute(db);
  // Opens the connections beforehand. Otherwise the first query is over before
  // the others connect, and nothing really happens at once.
  await Promise.all([1, 2, 3].map(() => sql`select 1`.execute(db)));

  return new PostgresProductRepository(db.$extendTables<ProductsDatabase>());
}
