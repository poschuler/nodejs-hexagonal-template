import { assert, describe, expect, it } from "vitest";

import { Money } from "#src/shared/domain/money.js";
import { Price } from "#src/shared/domain/price.js";

describe("Price", () => {
  describe("create", () => {
    it.each(["19.99", "0"])("accepts %s USD: zero is a price", (amount) => {
      expect(Price.create(money(amount, "USD")).ok).toBe(true);
    });

    it("rejects a negative amount as Price.negative", () => {
      expect(Price.create(money("-0.01", "USD"))).toEqual({
        ok: false,
        error: {
          code: "Price.negative",
          detail: "A price cannot be negative: -0.01 USD.",
        },
      });
    });

    it("accepts an amount that rounds to zero from below", () => {
      const result = Price.create(money("-0.004", "USD"));

      assert(result.ok);
      expect(result.value.toString()).toBe("0.00 USD");
    });
  });

  it("is equal by the money it holds", () => {
    expect(price("4.5", "PEN").equals(price("4.50", "PEN"))).toBe(true);
    expect(price("4.50", "PEN").equals(price("4.20", "PEN"))).toBe(false);
  });

  it("is never equal to the Money it wraps", () => {
    const unitPrice = price("19.99", "USD");

    expect(unitPrice.equals(unitPrice.money)).toBe(false);
  });

  it("prints and serializes as its money", () => {
    const unitPrice = price("19.99", "USD");

    expect(unitPrice.toString()).toBe("19.99 USD");
    expect(JSON.stringify(unitPrice)).toBe(
      '{"amount":"19.99","currency":"USD"}',
    );
  });
});

function money(amount: string, currency: string): Money {
  const result = Money.create({ amount, currency });
  assert(result.ok);
  return result.value;
}

function price(amount: string, currency: string): Price {
  const result = Price.create(money(amount, currency));
  assert(result.ok);
  return result.value;
}
