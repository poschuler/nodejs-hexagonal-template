import { assert, describe, expect, it, vi } from "vitest";

import { ChangePrice } from "#src/modules/products/application/product/change-price.js";
import { isProductId } from "#src/modules/products/domain/product/product-id.js";
import { Product } from "#src/modules/products/domain/product/product.js";
import { isStoreId } from "#src/modules/products/domain/store/store-id.js";
import { InMemoryProductRepository } from "#src/modules/products/infrastructure/in-memory/in-memory-product.repository.js";

import { priceOf } from "../../../../../support/shared-domain.js";

const ID = "0193e5a0-7c1b-7a2e-9f3d-2b6c8e4f1a05";
const OTHER_ID = "0193e5a0-7c1b-7a2e-9f3d-2b6c8e4f1a06";
const STORE_ID = "0193e5a0-7c1b-7a2e-9f3d-2b6c8e4f1b01";
const CREATED = new Date("2026-12-01T10:00:00.000Z");
const LATER = new Date("2026-12-02T10:00:00.000Z");

async function setup() {
  assert(isProductId(ID));
  assert(isStoreId(STORE_ID));
  const product = Product.create({
    id: ID,
    name: "Coffee",
    storeId: STORE_ID,
    price: priceOf("10.00", "PEN"),
    now: CREATED,
  });
  assert(product.ok);

  const products = new InMemoryProductRepository();
  await products.add(product.value);

  return {
    changePrice: new ChangePrice({ products, now: () => LATER }),
    products,
    stored: () => products.findById(product.value.id),
  };
}

describe("ChangePrice", () => {
  it("gives back the product with its new price", async () => {
    const { changePrice } = await setup();

    const result = await changePrice.execute({
      id: ID,
      amount: "8.00",
      currency: "PEN",
    });

    assert(result.ok);
    expect(result.value.price.toString()).toBe("8.00 PEN");
    expect(result.value.previousPrice?.toString()).toBe("10.00 PEN");
    expect(result.value.updatedAt).toEqual(LATER);
  });

  it("stores the new price", async () => {
    const { changePrice, stored } = await setup();

    await changePrice.execute({ id: ID, amount: "8.00", currency: "PEN" });

    const product = await stored();
    expect(product?.price.toString()).toBe("8.00 PEN");
    expect(product?.updatedAt).toEqual(LATER);
  });

  it("succeeds without storing anything when the price is the same", async () => {
    const { changePrice, products } = await setup();
    const update = vi.spyOn(products, "update");

    const result = await changePrice.execute({
      id: ID,
      amount: "10.00",
      currency: "PEN",
    });

    assert(result.ok);
    expect(result.value.updatedAt).toEqual(CREATED);
    expect(update).not.toHaveBeenCalled();
  });

  it("rejects the second of two changes made at once", async () => {
    const { changePrice, stored } = await setup();

    const [first, second] = await Promise.all([
      changePrice.execute({ id: ID, amount: "8.00", currency: "PEN" }),
      changePrice.execute({ id: ID, amount: "9.00", currency: "PEN" }),
    ]);

    expect(first.ok).toBe(true);
    assert(!second.ok);
    expect(second.error.code).toBe("Product.outdated");
    const product = await stored();
    expect(product?.price.toString()).toBe("8.00 PEN");
  });

  it.each([
    [{ id: OTHER_ID }, "Product.notFound"],
    [{ id: "coffee" }, "Product.notFound"],
    [{ amount: "eight" }, "Amount.invalid"],
    [{ currency: "XXX" }, "Currency.unsupported"],
    [{ amount: "-8.00" }, "Price.negative"],
    [{ currency: "USD" }, "Product.currencyMismatch"],
  ])("rejects %j as %s and keeps the price", async (change, code) => {
    const { changePrice, stored } = await setup();

    const result = await changePrice.execute({
      id: ID,
      amount: "8.00",
      currency: "PEN",
      ...change,
    });

    assert(!result.ok);
    expect(result.error.code).toBe(code);
    const product = await stored();
    expect(product?.price.toString()).toBe("10.00 PEN");
  });
});
