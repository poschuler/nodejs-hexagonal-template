import { describe, expect, it } from "vitest";

import { Amount } from "#src/shared/domain/amount.js";

import { amountOf } from "../../../support/shared-domain.js";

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
    expect(amountOf("0.1").add(amountOf("0.2")).toString()).toBe("0.3");
  });

  it("subtracts below zero", () => {
    expect(amountOf("1.00").subtract(amountOf("2.50")).toString()).toBe("-1.5");
  });

  it("multiplies exactly, without rounding", () => {
    expect(amountOf("0.3").times(amountOf("0.1")).toString()).toBe("0.03");
    expect(amountOf("19.99").times(amountOf("-0.155")).toString()).toBe(
      "-3.09845",
    );
  });

  it("starts from zero, which changes nothing it is added to", () => {
    expect(Amount.zero().toString()).toBe("0");
    expect(amountOf("4.50").add(Amount.zero()).equals(amountOf("4.50"))).toBe(
      true,
    );
  });

  it("recognizes zero, whatever its sign or its decimals", () => {
    expect(amountOf("0.00").isZero()).toBe(true);
    expect(amountOf("-0").isZero()).toBe(true);
    expect(amountOf("0.01").isZero()).toBe(false);
    expect(amountOf("-0.01").isZero()).toBe(false);
  });

  it("rounds half up into a new amount and leaves the original untouched", () => {
    const raw = amountOf("2.345");

    expect(raw.round(2).toString()).toBe("2.35");
    expect(raw.toString()).toBe("2.345");
  });

  it("rounds negative halves away from zero", () => {
    expect(amountOf("-2.345").round(2).toString()).toBe("-2.35");
  });

  it("tells its sign, and -0 is neither negative nor positive", () => {
    expect(amountOf("-0.01").isNegative()).toBe(true);
    expect(amountOf("0.01").isPositive()).toBe(true);
    expect(amountOf("-0").isNegative()).toBe(false);
    expect(amountOf("-0").isPositive()).toBe(false);
  });

  it("formats with a fixed number of decimals", () => {
    expect(amountOf("4.5").toFixed(2)).toBe("4.50");
  });

  it("serializes to its canonical text, never to {}", () => {
    expect(JSON.stringify({ price: amountOf("4.50") })).toBe('{"price":"4.5"}');
  });

  it("is equal by value, not by representation", () => {
    expect(amountOf("1.50").equals(amountOf("1.5"))).toBe(true);
    expect(amountOf("1.50").equals(amountOf("1.51"))).toBe(false);
  });

  it.each([-1, 21, 1.5])(
    "throws on %j decimals, a bug in the caller",
    (decimals) => {
      expect(() => amountOf("1").round(decimals)).toThrow(/Invalid decimals/);
      expect(() => amountOf("1").toFixed(decimals)).toThrow(/Invalid decimals/);
    },
  );

  it("cannot be modified once created", () => {
    expect(Object.isFrozen(amountOf("4.50"))).toBe(true);
  });
});
