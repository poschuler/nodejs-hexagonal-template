import { sql } from "kysely";
import { assert, expect, it } from "vitest";

import { isProductId } from "#src/modules/products/domain/product/product-id.js";
import { Product } from "#src/modules/products/domain/product/product.js";
import { PostgresPriceHistory } from "#src/modules/products/infrastructure/postgres/price-history/postgres-price-history.js";
import { PostgresProductRepository } from "#src/modules/products/infrastructure/postgres/product/postgres-product.repository.js";
import type { ProductsDatabase } from "#src/modules/products/infrastructure/postgres/products-database.js";
import { productsMigrations } from "#src/modules/products/infrastructure/postgres/products-migrations.js";
import { migrateToLatest } from "#src/shared/postgres/migrations.js";

import { describePriceHistoryContract } from "../../../../../../contract/modules/products/infrastructure/price-history.contract.js";
import { CORNER_SHOP } from "../../../../../../contract/modules/products/infrastructure/product-repository.contract.js";
import { priceOf } from "../../../../../../support/shared-domain.js";
import {
  createTestDatabase,
  silentLogger,
} from "../../../../../support/postgres.js";

const ID = "0193e5a0-7c1b-7a2e-9f3d-2b6c8e4f1a05";
const CREATED = new Date("2026-12-01T10:00:00.000Z");
const LATER = new Date("2026-12-02T10:00:00.000Z");

describePriceHistoryContract(createStorage);

it("does not add a product whose price cannot be recorded", async () => {
  const { db, products } = await createStorage();
  const product = newProduct();
  await sql`drop table products.price_history`.execute(db);

  await expect(products.add(product)).rejects.toThrow(/price_history/);

  expect(await products.findById(product.id)).toBeNull();
});

it("does not change a price that cannot be recorded", async () => {
  const { db, products } = await createStorage();
  const product = newProduct();
  await products.add(product);
  await sql`drop table products.price_history`.execute(db);
  product.changePrice(priceOf("8.00", "PEN"), LATER);

  await expect(products.update(product)).rejects.toThrow(/price_history/);

  const stored = await products.findById(product.id);
  expect(stored?.price.toString()).toBe("10.00 PEN");
});

async function createStorage() {
  const database = await createTestDatabase();
  await migrateToLatest(database, productsMigrations, silentLogger);
  const db = database.$extendTables<ProductsDatabase>();
  await sql`
    insert into products.stores (id, name, created_at)
    values (${CORNER_SHOP}, 'Corner shop', now())
  `.execute(db);

  return {
    db,
    products: new PostgresProductRepository(db),
    history: new PostgresPriceHistory(db),
  };
}

function newProduct(): Product {
  assert(isProductId(ID));
  const result = Product.create({
    id: ID,
    name: "Coffee",
    storeId: CORNER_SHOP,
    price: priceOf("10.00", "PEN"),
    now: CREATED,
  });
  assert(result.ok);
  return result.value;
}
