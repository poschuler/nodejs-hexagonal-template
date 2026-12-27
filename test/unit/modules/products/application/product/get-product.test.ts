import { assert, describe, expect, it } from "vitest";

import { GetProduct } from "#src/modules/products/application/product/get-product.js";
import { isProductId } from "#src/modules/products/domain/product/product-id.js";
import { Product } from "#src/modules/products/domain/product/product.js";
import { isStoreId } from "#src/modules/products/domain/store/store-id.js";
import { InMemoryProductRepository } from "#src/modules/products/infrastructure/in-memory/in-memory-product.repository.js";

import { priceOf } from "../../../../../support/shared-domain.js";

const ID = "0193e5a0-7c1b-7a2e-9f3d-2b6c8e4f1a05";
const OTHER_ID = "0193e5a0-7c1b-7a2e-9f3d-2b6c8e4f1a06";
const STORE_ID = "0193e5a0-7c1b-7a2e-9f3d-2b6c8e4f1b01";

async function setup() {
  assert(isProductId(ID));
  assert(isStoreId(STORE_ID));
  const product = Product.create({
    id: ID,
    name: "Coffee",
    storeId: STORE_ID,
    price: priceOf("10.00", "PEN"),
    now: new Date("2026-12-01T10:00:00.000Z"),
  });
  assert(product.ok);

  const products = new InMemoryProductRepository();
  await products.add(product.value);

  return { getProduct: new GetProduct({ products }) };
}

describe("GetProduct", () => {
  it("gives the product with that id", async () => {
    const { getProduct } = await setup();

    const result = await getProduct.execute({ id: ID });

    assert(result.ok);
    expect(result.value.id).toBe(ID);
    expect(result.value.name).toBe("Coffee");
    expect(result.value.price.toString()).toBe("10.00 PEN");
  });

  it.each([
    ["an id nobody has", OTHER_ID],
    ["a text that is not an id", "coffee"],
  ])("answers Product.notFound to %s", async (_case, id) => {
    const { getProduct } = await setup();

    const result = await getProduct.execute({ id });

    expect(result).toEqual({
      ok: false,
      error: {
        code: "Product.notFound",
        detail: "There is no product with that id.",
      },
    });
  });
});
