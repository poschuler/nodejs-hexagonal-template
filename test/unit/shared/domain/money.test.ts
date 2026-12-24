import { assert, describe, expect, it } from "vitest";

import { Money } from "#src/shared/domain/money.js";

import { currencyOf, moneyOf } from "../../../support/shared-domain.js";

describe("Money", () => {
  describe("create", () => {
    it.each([
      ["4.5", "PEN", "4.50"],
      ["1000.005", "USD", "1000.01"],
      ["0.004", "USD", "0.00"],
      ["-1.5", "USD", "-1.50"],
    ])(
      "rounds %s %s half up to the currency's decimals: %s",
      (amount, currency, rounded) => {
        expect(moneyOf(amount, currency).toJSON()).toEqual({
          amount: rounded,
          currency,
        });
      },
    );

    it("passes an invalid amount through as Amount.invalid", () => {
      const result = Money.create({ amount: "abc", currency: "PEN" });

      expect(result.ok || result.error.code).toBe("Amount.invalid");
    });

    it("passes an unsupported currency through as Currency.unsupported", () => {
      const result = Money.create({ amount: "4.50", currency: "EUR" });

      expect(result.ok || result.error.code).toBe("Currency.unsupported");
    });
  });

  describe("add", () => {
    it("returns a new Money and leaves both operands untouched", () => {
      const price = moneyOf("10.00", "PEN");
      const shipping = moneyOf("4.50", "PEN");

      expect(price.add(shipping).toString()).toBe("14.50 PEN");
      expect(price.toString()).toBe("10.00 PEN");
      expect(shipping.toString()).toBe("4.50 PEN");
    });

    it("throws across currencies, a bug in the caller", () => {
      expect(() => moneyOf("1", "PEN").add(moneyOf("1", "USD"))).toThrow(
        "Cannot add money with different currencies",
      );
    });
  });

  describe("subtract", () => {
    it("returns a new Money and leaves both operands untouched", () => {
      const total = moneyOf("10.00", "PEN");
      const paid = moneyOf("4.50", "PEN");

      expect(total.subtract(paid).toString()).toBe("5.50 PEN");
      expect(total.toString()).toBe("10.00 PEN");
      expect(paid.toString()).toBe("4.50 PEN");
    });

    it("goes below zero: negative money is still money", () => {
      expect(moneyOf("1", "PEN").subtract(moneyOf("3", "PEN")).toString()).toBe(
        "-2.00 PEN",
      );
    });

    it("throws across currencies, a bug in the caller", () => {
      expect(() => moneyOf("1", "PEN").subtract(moneyOf("1", "USD"))).toThrow(
        "Cannot subtract money with different currencies",
      );
    });
  });

  describe("zero", () => {
    it("is zero in the given currency", () => {
      expect(Money.zero(currencyOf("PEN")).toString()).toBe("0.00 PEN");
      expect(Money.zero(currencyOf("PEN")).isZero()).toBe(true);
    });

    it("changes nothing it is added to", () => {
      const price = moneyOf("4.50", "PEN");

      expect(price.add(Money.zero(currencyOf("PEN"))).equals(price)).toBe(true);
    });

    it("is not equal to zero in another currency", () => {
      const pen = Money.zero(currencyOf("PEN"));

      expect(pen.equals(Money.zero(currencyOf("USD")))).toBe(false);
    });
  });

  it("recognizes zero after rounding to the currency's decimals", () => {
    expect(moneyOf("0.004", "USD").isZero()).toBe(true);
    expect(moneyOf("0.01", "USD").isZero()).toBe(false);
  });

  it("is equal by amount and currency", () => {
    expect(moneyOf("4.5", "PEN").equals(moneyOf("4.50", "PEN"))).toBe(true);
    expect(moneyOf("4.50", "PEN").equals(moneyOf("4.51", "PEN"))).toBe(false);
    expect(moneyOf("4.50", "PEN").equals(moneyOf("4.50", "USD"))).toBe(false);
  });

  it("serializes with the amount as a string at the currency's scale", () => {
    expect(JSON.stringify({ total: moneyOf("19.9", "USD") })).toBe(
      '{"total":{"amount":"19.90","currency":"USD"}}',
    );
  });

  it("reads its own JSON back into an equal Money", () => {
    const original = moneyOf("19.99", "USD");
    const restored = Money.create(original.toJSON());

    assert(restored.ok);
    expect(restored.value.equals(original)).toBe(true);
  });

  it("cannot be modified once created", () => {
    expect(Object.isFrozen(moneyOf("4.50", "PEN"))).toBe(true);
  });
});
