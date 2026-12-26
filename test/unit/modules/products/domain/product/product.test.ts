import { assert, describe, expect, it } from "vitest";

import { isProductId } from "#src/modules/products/domain/product/product-id.js";
import { Product } from "#src/modules/products/domain/product/product.js";
import type { Price } from "#src/shared/domain/price.js";

import { priceOf } from "../../../../../support/shared-domain.js";

const ID = "0193e5a0-7c1b-7a2e-9f3d-2b6c8e4f1a05";
const CREATED = new Date("2026-12-01T10:00:00.000Z");
const LATER = new Date("2026-12-02T10:00:00.000Z");
const LATEST = new Date("2026-12-03T10:00:00.000Z");

describe("Product", () => {
  describe("create", () => {
    it("starts at version 1, with no previous price and both dates at now", () => {
      const product = productAt(priceOf("10.00", "PEN"));

      expect(product.id).toBe(ID);
      expect(product.name).toBe("Coffee");
      expect(product.store).toBe("Corner shop");
      expect(product.price.toString()).toBe("10.00 PEN");
      expect(product.previousPrice).toBeNull();
      expect(product.createdAt).toEqual(CREATED);
      expect(product.updatedAt).toEqual(CREATED);
      expect(product.version).toBe(1);
    });

    it("trims the name and the store", () => {
      const result = create({ name: "  Coffee ", store: " Corner shop  " });

      assert(result.ok);
      expect(result.value.name).toBe("Coffee");
      expect(result.value.store).toBe("Corner shop");
    });

    it("keeps one spelling of a name with accents", () => {
      const result = create({ name: "Cafe\u0301" });

      assert(result.ok);
      expect(result.value.name).toBe("Caf\u00e9");
    });

    it("accepts a name and a store at their longest", () => {
      expect(create({ name: "n".repeat(200) }).ok).toBe(true);
      expect(create({ store: "s".repeat(100) }).ok).toBe(true);
    });

    it.each(["", "   ", "n".repeat(201), "a\0b", "a\nb", "a\ud83d"])(
      "rejects the name %j as Product.invalidName",
      (name) => {
        expect(create({ name })).toEqual({
          ok: false,
          error: {
            code: "Product.invalidName",
            detail:
              "A product name must have between 1 and 200 characters, and no control characters.",
          },
        });
      },
    );

    it.each(["", "   ", "s".repeat(101), "a\0b", "a\nb"])(
      "rejects the store %j as Product.invalidStore",
      (store) => {
        expect(create({ store })).toEqual({
          ok: false,
          error: {
            code: "Product.invalidStore",
            detail:
              "A store must have between 1 and 100 characters, and no control characters.",
          },
        });
      },
    );
  });

  describe("changePrice", () => {
    it("keeps the price it had as the previous one", () => {
      const product = productAt(priceOf("10.00", "PEN"));

      const result = product.changePrice(priceOf("4.00", "PEN"), LATER);

      expect(result).toEqual({ ok: true, value: { changed: true } });
      expect(product.price.toString()).toBe("4.00 PEN");
      expect(product.previousPrice?.toString()).toBe("10.00 PEN");
      expect(product.updatedAt).toEqual(LATER);
      expect(product.createdAt).toEqual(CREATED);
    });

    it("remembers only the price right before", () => {
      const product = productAt(priceOf("10.00", "PEN"));

      product.changePrice(priceOf("4.00", "PEN"), LATER);
      product.changePrice(priceOf("6.00", "PEN"), LATEST);

      expect(product.previousPrice?.toString()).toBe("4.00 PEN");
    });

    it("does nothing when the price is the same", () => {
      const product = productAt(priceOf("10.00", "PEN"));

      const result = product.changePrice(priceOf("10", "PEN"), LATER);

      expect(result).toEqual({ ok: true, value: { changed: false } });
      expect(product.previousPrice).toBeNull();
      expect(product.updatedAt).toEqual(CREATED);
    });

    it("keeps the last drop when the same price comes again", () => {
      const product = productAt(priceOf("10.00", "PEN"));
      product.changePrice(priceOf("4.00", "PEN"), LATER);

      product.changePrice(priceOf("4.00", "PEN"), LATEST);

      expect(product.priceDrop()?.toString()).toBe("6.00 PEN");
      expect(product.updatedAt).toEqual(LATER);
    });

    it("rejects another currency and leaves the product as it was", () => {
      const product = productAt(priceOf("10.00", "PEN"));

      const result = product.changePrice(priceOf("10.00", "USD"), LATER);

      expect(result).toEqual({
        ok: false,
        error: {
          code: "Product.currencyMismatch",
          detail: "The product is priced in PEN, not in USD.",
        },
      });
      expect(product.price.toString()).toBe("10.00 PEN");
      expect(product.updatedAt).toEqual(CREATED);
    });
  });

  describe("priceDrop", () => {
    it("is null while the price has never changed", () => {
      expect(productAt(priceOf("10.00", "PEN")).priceDrop()).toBeNull();
    });

    it("is how much the last change lowered the price", () => {
      const product = productAt(priceOf("10.00", "PEN"));
      product.changePrice(priceOf("4.00", "PEN"), LATER);

      expect(product.priceDrop()?.toString()).toBe("6.00 PEN");
    });

    it("is null when the last change raised the price", () => {
      const product = productAt(priceOf("10.00", "PEN"));
      product.changePrice(priceOf("12.00", "PEN"), LATER);

      expect(product.priceDrop()).toBeNull();
    });
  });

  it("rehydrates a stored product as it was, without the rules of create", () => {
    const product = Product.rehydrate({
      id: productId(),
      name: "n".repeat(201),
      store: "Corner shop",
      price: priceOf("4.00", "PEN"),
      previousPrice: priceOf("10.00", "PEN"),
      createdAt: CREATED,
      updatedAt: LATER,
      version: 3,
    });

    expect(product.name).toHaveLength(201);
    expect(product.priceDrop()?.toString()).toBe("6.00 PEN");
    expect(product.updatedAt).toEqual(LATER);
    expect(product.version).toBe(3);
  });
});

function create(overrides: { name?: string; store?: string; price?: Price }) {
  return Product.create({
    id: productId(),
    name: "Coffee",
    store: "Corner shop",
    price: priceOf("10.00", "PEN"),
    now: CREATED,
    ...overrides,
  });
}

function productAt(price: Price): Product {
  const result = create({ price });
  assert(result.ok);
  return result.value;
}

function productId() {
  assert(isProductId(ID));
  return ID;
}
