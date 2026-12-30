import { randomUUID } from "node:crypto";

import { expect, it } from "vitest";
import { z } from "zod";

// The stack must be up: docker compose up -d --build --wait
const API = `http://localhost:${process.env.PORT ?? "3000"}`;

const Created = z.object({ id: z.string() });

function send(method: "POST" | "PUT", path: string, body: unknown) {
  return fetch(`${API}${path}`, {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function read(path: string): Promise<unknown> {
  const response = await fetch(`${API}${path}`);
  expect(response.status).toBe(200);

  return response.json();
}

it("follows a price from the store to its history", async () => {
  // The database outlives the test, and a store name cannot be repeated.
  const store = await send("POST", "/stores", { name: `Shop ${randomUUID()}` });
  expect(store.status).toBe(201);
  const { id: storeId } = Created.parse(await store.json());

  const product = await send("POST", "/products", {
    name: "Coffee",
    storeId,
    price: { amount: "10.00", currency: "PEN" },
  });
  expect(product.status).toBe(201);
  const path = String(product.headers.get("location"));

  const changed = await send("PUT", `${path}/price`, {
    amount: "8.00",
    currency: "PEN",
  });
  expect(changed.status).toBe(200);

  expect(await read(path)).toMatchObject({
    storeId,
    price: { amount: "8.00", currency: "PEN" },
    previousPrice: { amount: "10.00", currency: "PEN" },
  });
  expect(await read(`${path}/price-history`)).toMatchObject({
    prices: [{ price: { amount: "8.00" } }, { price: { amount: "10.00" } }],
  });
});

it("publishes its docs", async () => {
  expect((await fetch(`${API}/docs/`)).status).toBe(200);
  expect(await read("/docs/openapi.json")).toHaveProperty([
    "paths",
    "/products/{id}/price",
  ]);
});
