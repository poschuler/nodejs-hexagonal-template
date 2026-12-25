import { randomUUIDv7 } from "node:crypto";

import { assert, describe, expect, it } from "vitest";

import { isProductId } from "#src/modules/products/domain/product-id.js";
import { Product } from "#src/modules/products/domain/product.js";
import type { ProductRepository } from "#src/modules/products/domain/product.repository.js";

import { priceOf } from "../../../../support/shared-domain.js";

const CREATED = new Date("2026-12-01T10:00:00.000Z");
const LATER = new Date("2026-12-02T10:00:00.000Z");

// The behaviour every ProductRepository must have. Each implementation runs
// it from its own test file: the in-memory one in test/unit, the Postgres one
// in test/integration.
export function describeProductRepositoryContract(
  createRepository: () => ProductRepository,
): void {
  describe("ProductRepository contract", () => {
    it("finds nothing for an id that was never added", async () => {
      const repository = createRepository();

      expect(await repository.findById(newProduct().id)).toBeNull();
    });

    it("gives back an added product as it was", async () => {
      const repository = createRepository();
      const product = newProduct();

      expect(await repository.add(product)).toEqual({ ok: true });

      expect(await stored(repository, product)).toEqual(stateOf(product));
    });

    it("rejects the same name in the same store, whatever the case", async () => {
      const repository = createRepository();
      await repository.add(newProduct("Coffee", "Corner shop"));
      const repeated = newProduct("COFFEE", "corner SHOP");

      expect(await repository.add(repeated)).toEqual({
        ok: false,
        error: {
          code: "Product.alreadyExists",
          detail: '"COFFEE" is already registered in corner SHOP.',
        },
      });
      expect(await repository.findById(repeated.id)).toBeNull();
    });

    it("accepts the same name in another store", async () => {
      const repository = createRepository();
      await repository.add(newProduct("Coffee", "Corner shop"));

      const result = await repository.add(newProduct("Coffee", "Market"));

      expect(result.ok).toBe(true);
    });

    it("accepts another name in the same store", async () => {
      const repository = createRepository();
      await repository.add(newProduct("Coffee", "Corner shop"));

      const result = await repository.add(newProduct("Tea", "Corner shop"));

      expect(result.ok).toBe(true);
    });

    it("throws on a repeated id, a bug in the caller", async () => {
      const repository = createRepository();
      const product = newProduct("Coffee", "Corner shop");
      await repository.add(product);

      await expect(
        repository.add(newProduct("Tea", "Market", product.id)),
      ).rejects.toThrow(/duplicate/i);
    });

    it("stores a change only when it is updated", async () => {
      const repository = createRepository();
      const product = newProduct();
      await repository.add(product);
      const before = stateOf(product);

      product.changePrice(priceOf("4.00", "PEN"), LATER);
      expect(await stored(repository, product)).toEqual(before);

      await repository.update(product);
      expect(await stored(repository, product)).toEqual(stateOf(product));
    });

    it("is not affected by changes to a product it gave back", async () => {
      const repository = createRepository();
      const product = newProduct();
      await repository.add(product);
      const found = await repository.findById(product.id);
      assert(found !== null);

      found.changePrice(priceOf("4.00", "PEN"), LATER);

      expect(await stored(repository, product)).toEqual(stateOf(product));
    });

    it("is not affected by changes made after an update", async () => {
      const repository = createRepository();
      const product = newProduct();
      await repository.add(product);
      await repository.update(product);
      const updated = stateOf(product);

      product.changePrice(priceOf("4.00", "PEN"), LATER);

      expect(await stored(repository, product)).toEqual(updated);
    });

    it("throws when updating a product that is not stored", async () => {
      const repository = createRepository();

      await expect(repository.update(newProduct())).rejects.toThrow(
        /not stored/i,
      );
    });
  });
}

function newProduct(
  name = "Coffee",
  store = "Corner shop",
  id: string = randomUUIDv7(),
): Product {
  assert(isProductId(id));
  const result = Product.create({
    id,
    name,
    store,
    price: priceOf("10.00", "PEN"),
    now: CREATED,
  });
  assert(result.ok);
  return result.value;
}

async function stored(repository: ProductRepository, product: Product) {
  const found = await repository.findById(product.id);
  assert(found !== null);
  return stateOf(found);
}

// toEqual cannot see # fields: comparing two products directly would ignore
// their prices.
function stateOf(product: Product) {
  return {
    id: product.id,
    name: product.name,
    store: product.store,
    price: product.price.toString(),
    previousPrice: product.previousPrice?.toString() ?? null,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
  };
}
