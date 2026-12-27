import { assert, describe, expect, it } from "vitest";

import { RegisterProduct } from "#src/modules/products/application/product/register-product.js";
import { isProductId } from "#src/modules/products/domain/product/product-id.js";
import { isStoreId } from "#src/modules/products/domain/store/store-id.js";
import { Store } from "#src/modules/products/domain/store/store.js";
import { InMemoryProductRepository } from "#src/modules/products/infrastructure/in-memory/in-memory-product.repository.js";
import { InMemoryStoreRepository } from "#src/modules/products/infrastructure/in-memory/in-memory-store.repository.js";

const FIRST_ID = "0193e5a0-7c1b-7a2e-9f3d-2b6c8e4f1a05";
const SECOND_ID = "0193e5a0-7c1b-7a2e-9f3d-2b6c8e4f1a06";
const STORE_ID = "0193e5a0-7c1b-7a2e-9f3d-2b6c8e4f1b01";
const OTHER_STORE_ID = "0193e5a0-7c1b-7a2e-9f3d-2b6c8e4f1b02";
const NOW = new Date("2026-12-01T10:00:00.000Z");
const COFFEE = {
  name: "Coffee",
  storeId: STORE_ID,
  amount: "10.00",
  currency: "PEN",
};

async function setup() {
  assert(isStoreId(STORE_ID));
  const store = Store.create({ id: STORE_ID, name: "Corner shop", now: NOW });
  assert(store.ok);
  const stores = new InMemoryStoreRepository();
  await stores.add(store.value);

  const ids = [FIRST_ID, SECOND_ID];
  const products = new InMemoryProductRepository();
  const registerProduct = new RegisterProduct({
    products,
    stores,
    ids: {
      generate: () => {
        const id = ids.shift();
        assert(id !== undefined && isProductId(id));
        return id;
      },
    },
    now: () => NOW,
  });

  return { products, registerProduct };
}

describe("RegisterProduct", () => {
  it("creates a product with a generated id, its price and the time", async () => {
    const { registerProduct } = await setup();

    const result = await registerProduct.execute(COFFEE);

    assert(result.ok);
    expect(result.value.id).toBe(FIRST_ID);
    expect(result.value.name).toBe("Coffee");
    expect(result.value.storeId).toBe(STORE_ID);
    expect(result.value.price.toString()).toBe("10.00 PEN");
    expect(result.value.createdAt).toEqual(NOW);
  });

  it("stores the product", async () => {
    const { products, registerProduct } = await setup();

    const result = await registerProduct.execute(COFFEE);

    assert(result.ok);
    const stored = await products.findById(result.value.id);
    expect(stored?.name).toBe("Coffee");
    expect(stored?.price.toString()).toBe("10.00 PEN");
  });

  it.each([
    [{ amount: "ten" }, "Amount.invalid"],
    [{ currency: "XXX" }, "Currency.unsupported"],
    [{ amount: "-1.00" }, "Price.negative"],
    [{ name: "" }, "Product.invalidName"],
    [{ storeId: OTHER_STORE_ID }, "Store.notFound"],
    [{ storeId: "corner-shop" }, "Store.notFound"],
  ])("rejects %j as %s", async (change, code) => {
    const { registerProduct } = await setup();

    const result = await registerProduct.execute({ ...COFFEE, ...change });

    assert(!result.ok);
    expect(result.error.code).toBe(code);
  });

  it("rejects a product the store already has", async () => {
    const { registerProduct } = await setup();
    await registerProduct.execute(COFFEE);

    const result = await registerProduct.execute(COFFEE);

    assert(!result.ok);
    expect(result.error.code).toBe("Product.alreadyExists");
  });
});
