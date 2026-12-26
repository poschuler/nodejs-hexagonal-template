import { type Kysely, sql } from "kysely";
import { describe, expect, it } from "vitest";

import { productsMigrations } from "#src/modules/products/infrastructure/postgres/products-migrations.js";
import {
  migrateDown,
  migrateToLatest,
} from "#src/shared/postgres/migrations.js";

import {
  createTestDatabase,
  silentLogger,
} from "../../../../support/postgres.js";

describe("products migrations", () => {
  it("create the products table", async () => {
    const db = await createTestDatabase();

    await migrateToLatest(db, productsMigrations, silentLogger);

    expect(await productsTableExists(db)).toBe(true);
  });

  it("do nothing when they are already applied", async () => {
    const db = await createTestDatabase();
    await migrateToLatest(db, productsMigrations, silentLogger);

    await migrateToLatest(db, productsMigrations, silentLogger);

    expect(await productsTableExists(db)).toBe(true);
  });

  it("can be reverted and applied again", async () => {
    const db = await createTestDatabase();
    await migrateToLatest(db, productsMigrations, silentLogger);

    await migrateDown(db, productsMigrations, silentLogger);
    expect(await productsTableExists(db)).toBe(false);

    await migrateToLatest(db, productsMigrations, silentLogger);
    expect(await productsTableExists(db)).toBe(true);
  });

  it("throw when one of them fails", async () => {
    const db = await createTestDatabase();
    await sql`create schema products`.execute(db);
    await sql`create table products.products (id int)`.execute(db);

    await expect(
      migrateToLatest(db, productsMigrations, silentLogger),
    ).rejects.toThrow(/already exists/);
  });
});

async function productsTableExists(db: Kysely<unknown>): Promise<boolean> {
  const { rows } = await sql<{ exists: boolean }>`
    select to_regclass('products.products') is not null as "exists"
  `.execute(db);
  return rows[0]?.exists ?? false;
}
