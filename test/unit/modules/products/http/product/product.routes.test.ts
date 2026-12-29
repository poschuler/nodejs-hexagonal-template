import { pino } from "pino";
import { assert, describe, expect, it, vi } from "vitest";

import { GetPriceHistory } from "#src/modules/products/application/price-history/get-price-history.js";
import { ChangePrice } from "#src/modules/products/application/product/change-price.js";
import { GetProduct } from "#src/modules/products/application/product/get-product.js";
import { RegisterProduct } from "#src/modules/products/application/product/register-product.js";
import { ProductErrors } from "#src/modules/products/domain/product/product.errors.js";
import { isStoreId } from "#src/modules/products/domain/store/store-id.js";
import { Store } from "#src/modules/products/domain/store/store.js";
import { addProductRoutes } from "#src/modules/products/http/product/product.routes.js";
import { InMemoryProductRepository } from "#src/modules/products/infrastructure/in-memory/in-memory-product.repository.js";
import { InMemoryStoreRepository } from "#src/modules/products/infrastructure/in-memory/in-memory-store.repository.js";
import { Uuidv7ProductIdGenerator } from "#src/modules/products/infrastructure/uuidv7-product-id-generator.js";
import { Result } from "#src/shared/domain/result.js";
import { buildServer } from "#src/shared/http/build-server.js";

import { expectDocumentedAnswers } from "../../../../../support/documented-answers.js";

const STORE_ID = "0193e5a0-7c1b-7a2e-9f3d-2b6c8e4f1b01";
const NOBODY = "0193e5a0-7c1b-7a2e-9f3d-2b6c8e4f1b02";
const NOW = new Date("2026-12-01T10:00:00.000Z");
const LATER = new Date("2026-12-02T10:00:00.000Z");
const COFFEE = {
  name: "Coffee",
  storeId: STORE_ID,
  price: { amount: "10.00", currency: "PEN" },
};

async function setUp() {
  assert(isStoreId(STORE_ID));
  const store = Store.create({ id: STORE_ID, name: "Corner shop", now: NOW });
  assert(store.ok);
  const stores = new InMemoryStoreRepository();
  await stores.add(store.value);
  const products = new InMemoryProductRepository();

  const app = await buildServer({
    logger: pino({ level: "silent" }),
    readinessChecks: {},
  });
  expectDocumentedAnswers(app);
  addProductRoutes(app, {
    registerProduct: new RegisterProduct({
      products,
      stores,
      ids: new Uuidv7ProductIdGenerator(),
      now: () => NOW,
    }),
    getProduct: new GetProduct({ products }),
    changePrice: new ChangePrice({ products, now: () => LATER }),
    getPriceHistory: new GetPriceHistory({ history: products }),
  });

  return {
    products,
    register: (payload: object) =>
      app.inject({ method: "POST", url: "/products", payload }),
    get: (url: string) => app.inject({ url }),
    changePrice: (url: string, payload: object) =>
      app.inject({ method: "PUT", url: `${url}/price`, payload }),
  };
}

describe("POST /products", () => {
  it("answers 201 with the product and where to find it", async () => {
    const { register } = await setUp();

    const response = await register(COFFEE);

    const product = response.json<{ id: string }>();
    expect(response.statusCode).toBe(201);
    expect(response.headers.location).toBe(`/products/${product.id}`);
    expect(product).toEqual({
      id: expect.any(String),
      name: "Coffee",
      storeId: STORE_ID,
      price: { amount: "10.00", currency: "PEN" },
      previousPrice: null,
      priceDrop: null,
      createdAt: "2026-12-01T10:00:00.000Z",
      updatedAt: "2026-12-01T10:00:00.000Z",
    });
  });

  it("rounds the amount to the decimals of the currency", async () => {
    const { register } = await setUp();

    const response = await register({
      ...COFFEE,
      price: { amount: "19.999", currency: "PEN" },
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toMatchObject({
      price: { amount: "20.00", currency: "PEN" },
    });
  });

  it("answers 409 when the store already has that product", async () => {
    const { register } = await setUp();
    await register(COFFEE);

    const response = await register(COFFEE);

    expect(response.statusCode).toBe(409);
    expect(response.json()).toMatchObject({ code: "Product.alreadyExists" });
  });

  it.each([
    ["a store nobody has", "Store.notFound", { storeId: NOBODY }],
    ["a store id that is not an id", "Store.notFound", { storeId: "shop" }],
    ["an empty name", "Product.invalidName", { name: "" }],
    [
      "an amount in words",
      "Amount.invalid",
      { price: { amount: "ten", currency: "PEN" } },
    ],
    [
      "a negative amount",
      "Price.negative",
      { price: { amount: "-1.00", currency: "PEN" } },
    ],
    [
      "an unknown currency",
      "Currency.unsupported",
      { price: { amount: "10.00", currency: "EURO" } },
    ],
  ])("answers 422 to %s with %s", async (_, code, change) => {
    const { register } = await setUp();

    const response = await register({ ...COFFEE, ...change });

    expect(response.statusCode).toBe(422);
    expect(response.json()).toMatchObject({ code });
  });

  it.each([
    ["a price that is a text", "price", { price: "10.00" }],
    [
      "an amount that is a number",
      "price.amount",
      { price: { amount: 10, currency: "PEN" } },
    ],
    [
      "an amount too long",
      "price.amount",
      { price: { amount: "1".repeat(21), currency: "PEN" } },
    ],
    [
      "a currency too long",
      "price.currency",
      { price: { amount: "10.00", currency: "E".repeat(21) } },
    ],
  ])("answers 422 to %s, naming %s", async (_, field, change) => {
    const { register } = await setUp();

    const response = await register({ ...COFFEE, ...change });

    expect(response.statusCode).toBe(422);
    expect(response.json()).toMatchObject({
      code: "Validation.invalidBody",
      errors: [{ field }],
    });
  });
});

describe("GET /products/:id", () => {
  it("answers 200 with what the registration answered", async () => {
    const { register, get } = await setUp();
    const registered = await register(COFFEE);

    const response = await get(String(registered.headers.location));

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual(registered.json());
  });

  it.each([
    ["an id nobody has", NOBODY],
    ["a text that is not an id", "coffee"],
  ])("answers 404 to %s", async (_, id) => {
    const { get } = await setUp();

    const response = await get(`/products/${id}`);

    expect(response.statusCode).toBe(404);
    expect(response.json()).toMatchObject({ code: "Product.notFound" });
  });
});

describe("PUT /products/:id/price", () => {
  it("answers 200 with the new price, the previous one and the drop", async () => {
    const { register, get, changePrice } = await setUp();
    const registered = await register(COFFEE);
    const url = String(registered.headers.location);

    const response = await changePrice(url, {
      amount: "8.00",
      currency: "PEN",
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      ...registered.json<object>(),
      price: { amount: "8.00", currency: "PEN" },
      previousPrice: { amount: "10.00", currency: "PEN" },
      priceDrop: { amount: "2.00", currency: "PEN" },
      updatedAt: "2026-12-02T10:00:00.000Z",
    });
    expect((await get(url)).json()).toEqual(response.json());
  });

  it("answers 200 and changes nothing when the price is the same", async () => {
    const { register, changePrice } = await setUp();
    const registered = await register(COFFEE);

    const response = await changePrice(
      String(registered.headers.location),
      COFFEE.price,
    );

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual(registered.json());
  });

  it("answers 404 when nobody has that id", async () => {
    const { changePrice } = await setUp();

    const response = await changePrice(`/products/${NOBODY}`, COFFEE.price);

    expect(response.statusCode).toBe(404);
    expect(response.json()).toMatchObject({ code: "Product.notFound" });
  });

  it("answers 409 when someone else changed the product meanwhile", async () => {
    const { products, register, changePrice } = await setUp();
    const registered = await register(COFFEE);
    vi.spyOn(products, "update").mockResolvedValueOnce(
      Result.failure(ProductErrors.outdated()),
    );

    const response = await changePrice(String(registered.headers.location), {
      amount: "8.00",
      currency: "PEN",
    });

    expect(response.statusCode).toBe(409);
    expect(response.json()).toMatchObject({ code: "Product.outdated" });
  });

  it.each([
    [
      "another currency",
      "Product.currencyMismatch",
      { amount: "8.00", currency: "USD" },
    ],
    [
      "an amount that is a number",
      "Validation.invalidBody",
      { amount: 8, currency: "PEN" },
    ],
    [
      "an amount too long",
      "Validation.invalidBody",
      { amount: "1".repeat(21), currency: "PEN" },
    ],
  ])("answers 422 to %s with %s", async (_, code, price) => {
    const { register, changePrice } = await setUp();
    const registered = await register(COFFEE);

    const response = await changePrice(
      String(registered.headers.location),
      price,
    );

    expect(response.statusCode).toBe(422);
    expect(response.json()).toMatchObject({ code });
  });
});

describe("GET /products/:id/price-history", () => {
  it("answers 200 with every price and since when, the newest first", async () => {
    const { register, changePrice, get } = await setUp();
    const registered = await register(COFFEE);
    const url = String(registered.headers.location);
    await changePrice(url, { amount: "8.00", currency: "PEN" });

    const response = await get(`${url}/price-history`);

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      prices: [
        {
          price: { amount: "8.00", currency: "PEN" },
          since: "2026-12-02T10:00:00.000Z",
        },
        {
          price: { amount: "10.00", currency: "PEN" },
          since: "2026-12-01T10:00:00.000Z",
        },
      ],
    });
  });

  it("answers 404 when nobody has that id", async () => {
    const { get } = await setUp();

    const response = await get(`/products/${NOBODY}/price-history`);

    expect(response.statusCode).toBe(404);
    expect(response.json()).toMatchObject({ code: "Product.notFound" });
  });
});
