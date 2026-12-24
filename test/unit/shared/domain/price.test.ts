import { assert, describe, expect, it } from "vitest";

import { Price } from "#src/shared/domain/price.js";

import { moneyOf, priceOf } from "../../../support/shared-domain.js";

describe("Price", () => {
  describe("create", () => {
    it.each(["19.99", "0"])("accepts %s USD: zero is a price", (amount) => {
      expect(Price.create(moneyOf(amount, "USD")).ok).toBe(true);
    });

    it("rejects a negative amount as Price.negative", () => {
      expect(Price.create(moneyOf("-0.01", "USD"))).toEqual({
        ok: false,
        error: {
          code: "Price.negative",
          detail: "A price cannot be negative: -0.01 USD.",
        },
      });
    });

    it("accepts an amount that rounds to zero from below", () => {
      const result = Price.create(moneyOf("-0.004", "USD"));

      assert(result.ok);
      expect(result.value.toString()).toBe("0.00 USD");
    });
  });

  it("is equal by the money it holds", () => {
    expect(priceOf("4.5", "PEN").equals(priceOf("4.50", "PEN"))).toBe(true);
    expect(priceOf("4.50", "PEN").equals(priceOf("4.20", "PEN"))).toBe(false);
  });

  it("is never equal to the Money it wraps", () => {
    const unitPrice = priceOf("19.99", "USD");

    expect(unitPrice.equals(unitPrice.money)).toBe(false);
  });

  it("prints and serializes as its money", () => {
    const unitPrice = priceOf("19.99", "USD");

    expect(unitPrice.toString()).toBe("19.99 USD");
    expect(JSON.stringify(unitPrice)).toBe(
      '{"amount":"19.99","currency":"USD"}',
    );
  });

  it("cannot be modified once created", () => {
    expect(Object.isFrozen(priceOf("4.50", "PEN"))).toBe(true);
  });
});
