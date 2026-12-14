import { assert, describe, expect, it } from "vitest";

import { Money } from "#src/shared/domain/money.js";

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
        expect(money(amount, currency).toJSON()).toEqual({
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

  describe("subtract", () => {
    it("returns a new Money and leaves both operands untouched", () => {
      const total = money("10.00", "PEN");
      const paid = money("4.50", "PEN");

      expect(total.subtract(paid).toString()).toBe("5.50 PEN");
      expect(total.toString()).toBe("10.00 PEN");
      expect(paid.toString()).toBe("4.50 PEN");
    });

    it("goes below zero: negative money is still money", () => {
      expect(money("1", "PEN").subtract(money("3", "PEN")).toString()).toBe(
        "-2.00 PEN",
      );
    });

    it("throws across currencies, a bug in the caller", () => {
      expect(() => money("1", "PEN").subtract(money("1", "USD"))).toThrow(
        "Cannot subtract money with different currencies",
      );
    });
  });

  it("is equal by amount and currency", () => {
    expect(money("4.5", "PEN").equals(money("4.50", "PEN"))).toBe(true);
    expect(money("4.50", "PEN").equals(money("4.51", "PEN"))).toBe(false);
    expect(money("4.50", "PEN").equals(money("4.50", "USD"))).toBe(false);
  });

  it("serializes with the amount as a string at the currency's scale", () => {
    expect(JSON.stringify({ total: money("19.9", "USD") })).toBe(
      '{"total":{"amount":"19.90","currency":"USD"}}',
    );
  });

  it("reads its own JSON back into an equal Money", () => {
    const original = money("19.99", "USD");
    const restored = Money.create(original.toJSON());

    assert(restored.ok);
    expect(restored.value.equals(original)).toBe(true);
  });
});

function money(amount: string, currency: string): Money {
  const result = Money.create({ amount, currency });
  assert(result.ok);
  return result.value;
}
