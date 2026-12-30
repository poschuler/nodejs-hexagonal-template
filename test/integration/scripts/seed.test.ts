import type { Kysely } from "kysely";
import { sql } from "kysely";
import { describe, expect, it } from "vitest";

import { productsMigrations } from "#src/modules/products/index.js";
import { migrateToLatest } from "#src/shared/postgres/migrations.js";

import { createTestDatabase, silentLogger } from "../support/postgres.js";
import { envFor, run } from "../support/programs.js";

const SEED = "scripts/seed.ts";

async function count(db: Kysely<unknown>) {
  const { rows } = await sql`
    select
      (select count(*)::int from products.stores) as stores,
      (select count(*)::int from products.products) as products,
      (select count(*)::int from products.price_history) as prices
  `.execute(db);

  return rows[0];
}

describe("the seed", { timeout: 20_000 }, () => {
  it("fills an empty database, with prices that changed", async () => {
    const db = await createTestDatabase();
    await migrateToLatest(db, productsMigrations, silentLogger);

    expect(await run(SEED, await envFor(db)).exitCode).toBe(0);

    expect(await count(db)).toEqual({ stores: 2, products: 4, prices: 8 });
  });

  it("adds nothing the second time, and says so", async () => {
    const db = await createTestDatabase();
    await migrateToLatest(db, productsMigrations, silentLogger);
    const env = await envFor(db);
    await run(SEED, env).exitCode;
    const before = await count(db);

    const again = run(SEED, env);

    expect(await again.exitCode).toBe(0);
    expect(again.output()).toContain("already");
    expect(await count(db)).toEqual(before);
  });

  it("fails and names the request when something goes wrong", async () => {
    // Without its tables.
    const db = await createTestDatabase();

    const program = run(SEED, await envFor(db));

    expect(await program.exitCode).toBe(1);
    expect(program.output()).toContain("POST /stores");
  });
});
