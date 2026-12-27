import { randomUUIDv7 } from "node:crypto";

import { assert, describe, expect, it } from "vitest";

import { isProductId } from "#src/modules/products/domain/product/product-id.js";
import { Product } from "#src/modules/products/domain/product/product.js";
import type { ProductRepository } from "#src/modules/products/domain/product/product.repository.js";
import {
  isStoreId,
  type StoreId,
} from "#src/modules/products/domain/store/store-id.js";

import { priceOf } from "../../../../support/shared-domain.js";

// The stores the products belong to. A repository that checks them needs them
// stored beforehand.
export const CORNER_SHOP = storeId("0193e5a0-7c1b-7a2e-9f3d-2b6c8e4f1b01");
export const MARKET = storeId("0193e5a0-7c1b-7a2e-9f3d-2b6c8e4f1b02");

const CREATED = new Date("2026-12-01T10:00:00.000Z");
const LATER = new Date("2026-12-02T10:00:00.000Z");
const OUTDATED = {
  ok: false,
  error: {
    code: "Product.outdated",
    detail: "The product changed since it was read. Read it again and retry.",
  },
};

// The behaviour every ProductRepository must have. Each implementation runs
// it from its own test file: the in-memory one in test/unit, the Postgres one
// in test/integration.
export function describeProductRepositoryContract(
  createRepository: () => ProductRepository | Promise<ProductRepository>,
): void {
  describe("ProductRepository contract", () => {
    it("finds nothing for an id that was never added", async () => {
      const repository = await createRepository();

      expect(await repository.findById(newProduct().id)).toBeNull();
    });

    it("gives back an added product as it was", async () => {
      const repository = await createRepository();
      // Already changed, so that no two of its values are the same.
      const product = newProduct();
      product.changePrice(priceOf("4.00", "PEN"), LATER);

      expect(await repository.add(product)).toEqual({ ok: true });

      expect(await stored(repository, product)).toEqual(stateOf(product));
    });

    it("rejects the same name in the same store, whatever the case", async () => {
      const repository = await createRepository();
      await repository.add(newProduct("Coffee", CORNER_SHOP));
      const repeated = newProduct("COFFEE", CORNER_SHOP);

      expect(await repository.add(repeated)).toEqual({
        ok: false,
        error: {
          code: "Product.alreadyExists",
          detail: '"COFFEE" is already registered in that store.',
        },
      });
      expect(await repository.findById(repeated.id)).toBeNull();
    });

    it("accepts the same name in another store", async () => {
      const repository = await createRepository();
      await repository.add(newProduct("Coffee", CORNER_SHOP));

      const result = await repository.add(newProduct("Coffee", MARKET));

      expect(result.ok).toBe(true);
    });

    it("accepts another name in the same store", async () => {
      const repository = await createRepository();
      await repository.add(newProduct("Coffee", CORNER_SHOP));

      const result = await repository.add(newProduct("Tea", CORNER_SHOP));

      expect(result.ok).toBe(true);
    });

    it("throws on a repeated id, a bug in the caller", async () => {
      const repository = await createRepository();
      const product = newProduct("Coffee", CORNER_SHOP);
      await repository.add(product);

      await expect(
        repository.add(newProduct("Tea", MARKET, product.id)),
      ).rejects.toThrow(/duplicate/i);
    });

    it("stores a change only when it is updated", async () => {
      const repository = await createRepository();
      const product = newProduct();
      await repository.add(product);
      const before = stateOf(product);

      product.changePrice(priceOf("4.00", "PEN"), LATER);
      expect(await stored(repository, product)).toEqual(before);

      expect(await repository.update(product)).toEqual({ ok: true });
      expect(await stored(repository, product)).toEqual({
        ...stateOf(product),
        version: 2,
      });
    });

    it("updates only the product it is given", async () => {
      const repository = await createRepository();
      const product = newProduct("Coffee", CORNER_SHOP);
      const other = newProduct("Tea", CORNER_SHOP);
      await repository.add(product);
      await repository.add(other);
      product.changePrice(priceOf("4.00", "PEN"), LATER);

      await repository.update(product);

      expect(await stored(repository, other)).toEqual(stateOf(other));
    });

    it("is not affected by changes to a product it gave back", async () => {
      const repository = await createRepository();
      const product = newProduct();
      await repository.add(product);
      const found = await find(repository, product);

      found.changePrice(priceOf("4.00", "PEN"), LATER);

      expect(await stored(repository, product)).toEqual(stateOf(product));
    });

    it("is not affected by changes made after an update", async () => {
      const repository = await createRepository();
      const product = newProduct();
      await repository.add(product);
      await repository.update(product);
      const updated = await stored(repository, product);

      product.changePrice(priceOf("4.00", "PEN"), LATER);

      expect(await stored(repository, product)).toEqual(updated);
    });

    it("rejects an update when another one came first", async () => {
      const repository = await createRepository();
      const product = newProduct();
      await repository.add(product);
      const first = await find(repository, product);
      const second = await find(repository, product);
      first.changePrice(priceOf("8.00", "PEN"), LATER);
      second.changePrice(priceOf("9.00", "PEN"), LATER);

      await repository.update(first);

      expect(await repository.update(second)).toEqual(OUTDATED);
      const winner = await find(repository, product);
      expect(winner.price.toString()).toBe("8.00 PEN");
    });

    it("accepts the change again once the product is read again", async () => {
      const repository = await createRepository();
      const product = newProduct();
      await repository.add(product);
      await repository.update(product);
      const again = await find(repository, product);
      again.changePrice(priceOf("9.00", "PEN"), LATER);

      expect(await repository.update(again)).toEqual({ ok: true });
      expect(await stored(repository, product)).toEqual({
        ...stateOf(again),
        version: 3,
      });
    });

    it("accepts one of several additions at once", async () => {
      const repository = await createRepository();
      const products = ["Coffee", "COFFEE", "coffee"].map((name) =>
        newProduct(name),
      );

      const results = await Promise.all(
        products.map((product) => repository.add(product)),
      );

      expect(results.filter(({ ok }) => ok)).toHaveLength(1);
    });

    it("accepts one of several updates at once", async () => {
      const repository = await createRepository();
      const product = newProduct();
      await repository.add(product);

      const results = await Promise.all([
        repository.update(product),
        repository.update(product),
        repository.update(product),
      ]);

      expect(results.filter(({ ok }) => ok)).toHaveLength(1);
    });

    it("rejects an update of a product that is not stored", async () => {
      const repository = await createRepository();

      expect(await repository.update(newProduct())).toEqual(OUTDATED);
    });
  });
}

function newProduct(
  name = "Coffee",
  store = CORNER_SHOP,
  id: string = randomUUIDv7(),
): Product {
  assert(isProductId(id));
  const result = Product.create({
    id,
    name,
    storeId: store,
    price: priceOf("10.00", "PEN"),
    now: CREATED,
  });
  assert(result.ok);
  return result.value;
}

async function find(
  repository: ProductRepository,
  { id }: Product,
): Promise<Product> {
  const product = await repository.findById(id);
  assert(product !== null);
  return product;
}

async function stored(repository: ProductRepository, product: Product) {
  return stateOf(await find(repository, product));
}

// toEqual cannot see # fields: comparing two products directly would ignore
// their prices.
function stateOf(product: Product) {
  return {
    id: product.id,
    name: product.name,
    storeId: product.storeId,
    price: product.price.toString(),
    previousPrice: product.previousPrice?.toString() ?? null,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
    version: product.version,
  };
}

function storeId(text: string): StoreId {
  assert(isStoreId(text));
  return text;
}
