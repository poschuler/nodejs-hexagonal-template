import { randomUUIDv7 } from "node:crypto";

import { assert, describe, expect, it } from "vitest";

import type { PriceHistory } from "#src/modules/products/application/price-history/ports.js";
import { isProductId } from "#src/modules/products/domain/product/product-id.js";
import { Product } from "#src/modules/products/domain/product/product.js";
import type { ProductRepository } from "#src/modules/products/domain/product/product.repository.js";

import { priceOf } from "../../../../support/shared-domain.js";
import { CORNER_SHOP } from "./product-repository.contract.js";

const DAY_1 = new Date("2026-12-01T10:00:00.000Z");
const DAY_2 = new Date("2026-12-02T10:00:00.000Z");
const DAY_3 = new Date("2026-12-03T10:00:00.000Z");

type Storage = {
  readonly products: ProductRepository;
  readonly history: PriceHistory;
};

// What storing a product leaves in its price history. The two are tested
// together: one writes what the other reads.
export function describePriceHistoryContract(
  createStorage: () => Storage | Promise<Storage>,
): void {
  describe("PriceHistory contract", () => {
    it("is empty for a product that was never added", async () => {
      const storage = await createStorage();

      expect(await pricesOf(storage, newProduct())).toEqual([]);
    });

    it("starts with the price the product was added with", async () => {
      const storage = await createStorage();
      const product = newProduct();

      await storage.products.add(product);

      expect(await pricesOf(storage, product)).toEqual([["10.00 PEN", DAY_1]]);
    });

    it("gives every price, the newest first", async () => {
      const storage = await createStorage();
      const product = newProduct();
      await storage.products.add(product);

      await changePrice(storage, product, "8.00", DAY_2);
      await changePrice(storage, product, "10.00", DAY_3);

      expect(await pricesOf(storage, product)).toEqual([
        ["10.00 PEN", DAY_3],
        ["8.00 PEN", DAY_2],
        ["10.00 PEN", DAY_1],
      ]);
    });

    it("keeps the order of changes made at the same instant", async () => {
      const storage = await createStorage();
      const product = newProduct();
      await storage.products.add(product);

      await changePrice(storage, product, "8.00", DAY_1);
      await changePrice(storage, product, "9.00", DAY_1);

      expect(await pricesOf(storage, product)).toEqual([
        ["9.00 PEN", DAY_1],
        ["8.00 PEN", DAY_1],
        ["10.00 PEN", DAY_1],
      ]);
    });

    it("gives only the latest ones, up to the limit", async () => {
      const storage = await createStorage();
      const product = newProduct();
      await storage.products.add(product);
      await changePrice(storage, product, "8.00", DAY_2);
      await changePrice(storage, product, "9.00", DAY_3);

      expect(await pricesOf(storage, product, 2)).toEqual([
        ["9.00 PEN", DAY_3],
        ["8.00 PEN", DAY_2],
      ]);
    });

    it("does not mix the prices of two products", async () => {
      const storage = await createStorage();
      const coffee = newProduct("Coffee");
      const tea = newProduct("Tea");
      await storage.products.add(coffee);
      await storage.products.add(tea);

      await changePrice(storage, tea, "8.00", DAY_2);

      expect(await pricesOf(storage, coffee)).toEqual([["10.00 PEN", DAY_1]]);
    });

    it("records nothing when an update keeps the price", async () => {
      const storage = await createStorage();
      const product = newProduct();
      await storage.products.add(product);

      expect(await storage.products.update(product)).toEqual({ ok: true });

      expect(await pricesOf(storage, product)).toEqual([["10.00 PEN", DAY_1]]);
    });

    it("records nothing when an update is rejected", async () => {
      const storage = await createStorage();
      const product = newProduct();
      await storage.products.add(product);
      await changePrice(storage, product, "8.00", DAY_2);
      product.changePrice(priceOf("9.00", "PEN"), DAY_3);

      expect((await storage.products.update(product)).ok).toBe(false);

      expect(await pricesOf(storage, product)).toEqual([
        ["8.00 PEN", DAY_2],
        ["10.00 PEN", DAY_1],
      ]);
    });

    it("records nothing when an addition is rejected", async () => {
      const storage = await createStorage();
      await storage.products.add(newProduct("Coffee"));
      const repeated = newProduct("Coffee");

      expect((await storage.products.add(repeated)).ok).toBe(false);

      expect(await pricesOf(storage, repeated)).toEqual([]);
    });
  });
}

function newProduct(name = "Coffee"): Product {
  const id = randomUUIDv7();
  assert(isProductId(id));
  const result = Product.create({
    id,
    name,
    storeId: CORNER_SHOP,
    price: priceOf("10.00", "PEN"),
    now: DAY_1,
  });
  assert(result.ok);
  return result.value;
}

// Reads the product again, as the use case does: each update raises the
// version of the stored one.
async function changePrice(
  { products }: Storage,
  { id }: Product,
  amount: string,
  now: Date,
): Promise<void> {
  const product = await products.findById(id);
  assert(product !== null);
  product.changePrice(priceOf(amount, "PEN"), now);
  const updated = await products.update(product);
  assert(updated.ok);
}

async function pricesOf({ history }: Storage, { id }: Product, limit = 100) {
  const prices = await history.latest(id, limit);
  return prices.map(({ price, since }) => [price.toString(), since]);
}
