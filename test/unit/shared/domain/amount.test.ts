import { assert, describe, expect, it } from "vitest";

import { Amount } from "#src/shared/domain/amount.js";

describe("Amount", () => {
  describe("create", () => {
    it.each(["0", "4.50", "-4.50", "1234567890.123456789"])(
      "accepts %j",
      (input) => {
        expect(Amount.create(input).ok).toBe(true);
      },
    );

    it.each([
      "",
      " 4.50",
      "4.",
      ".5",
      "+4",
      "4,50",
      "1e3",
      "0x1A",
      "NaN",
      "Infinity",
    ])("rejects %j as Amount.invalid", (input) => {
      expect(Amount.create(input)).toEqual({
        ok: false,
        error: {
          code: "Amount.invalid",
          detail: `"${input}" is not a decimal amount such as 4.50.`,
        },
      });
    });
  });

  it("adds exactly, where a float would not", () => {
    expect(amount("0.1").add(amount("0.2")).toString()).toBe("0.3");
  });

  it("subtracts below zero", () => {
    expect(amount("1.00").subtract(amount("2.50")).toString()).toBe("-1.5");
  });

  it("rounds half up into a new amount and leaves the original untouched", () => {
    const raw = amount("2.345");

    expect(raw.round(2).toString()).toBe("2.35");
    expect(raw.toString()).toBe("2.345");
  });

  it("tells its sign, and -0 is neither negative nor positive", () => {
    expect(amount("-0.01").isNegative()).toBe(true);
    expect(amount("0.01").isPositive()).toBe(true);
    expect(amount("-0").isNegative()).toBe(false);
    expect(amount("-0").isPositive()).toBe(false);
  });

  it("formats with a fixed number of decimals", () => {
    expect(amount("4.5").toFixed(2)).toBe("4.50");
  });

  it("serializes to its canonical text, never to {}", () => {
    expect(JSON.stringify({ price: amount("4.50") })).toBe('{"price":"4.5"}');
  });

  it("is equal by value, not by representation", () => {
    expect(amount("1.50").equals(amount("1.5"))).toBe(true);
    expect(amount("1.50").equals(amount("1.51"))).toBe(false);
  });

  it.each([-1, 21, 1.5])(
    "throws on %j decimals, a bug in the caller",
    (decimals) => {
      expect(() => amount("1").round(decimals)).toThrow(/Invalid decimals/);
      expect(() => amount("1").toFixed(decimals)).toThrow(/Invalid decimals/);
    },
  );
});

function amount(input: string): Amount {
  const result = Amount.create(input);
  assert(result.ok);
  return result.value;
}
