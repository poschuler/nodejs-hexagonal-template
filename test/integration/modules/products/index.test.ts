import type { Kysely } from "kysely";
import { expect, it } from "vitest";

import {
  createProductsModule,
  productsMigrations,
} from "#src/modules/products/index.js";
import { buildServer } from "#src/shared/http/build-server.js";
import { migrateToLatest } from "#src/shared/postgres/migrations.js";

import { createTestDatabase, silentLogger } from "../../support/postgres.js";

async function startApp(db: Kysely<unknown>) {
  const app = await buildServer({ logger: silentLogger, readinessChecks: {} });
  createProductsModule({ db }).addRoutes(app);

  return app;
}

it("follows a price from the store to its history, all in Postgres", async () => {
  const db = await createTestDatabase();
  await migrateToLatest(db, productsMigrations, silentLogger);
  const app = await startApp(db);

  const store = await app.inject({
    method: "POST",
    url: "/stores",
    payload: { name: "Corner shop" },
  });
  const product = await app.inject({
    method: "POST",
    url: "/products",
    payload: {
      name: "Coffee",
      storeId: store.json<{ id: string }>().id,
      price: { amount: "10.00", currency: "PEN" },
    },
  });
  const url = String(product.headers.location);
  const changed = await app.inject({
    method: "PUT",
    url: `${url}/price`,
    payload: { amount: "8.00", currency: "PEN" },
  });

  expect([store, product, changed].map((r) => r.statusCode)).toEqual([
    201, 201, 200,
  ]);

  // Another server on the same database: nothing was only in memory.
  const restarted = await startApp(db);

  const sameStore = await restarted.inject({
    url: String(store.headers.location),
  });
  const sameProduct = await restarted.inject({ url });
  const history = await restarted.inject({ url: `${url}/price-history` });

  expect(sameStore.json()).toEqual(store.json());
  expect(sameProduct.json()).toEqual(changed.json());
  expect(history.json()).toMatchObject({
    prices: [{ price: { amount: "8.00" } }, { price: { amount: "10.00" } }],
  });
});
