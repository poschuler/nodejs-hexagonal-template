import { describe, expect, it } from "vitest";

import { Currency } from "#src/shared/domain/currency.js";

import { currencyOf } from "../../../support/shared-domain.js";

describe("Currency", () => {
  it.each([
    ["PEN", 2],
    ["USD", 2],
  ])("finds %s, with %i decimals", (code, decimals) => {
    const currency = currencyOf(code);

    expect(currency.code).toBe(code);
    expect(currency.decimals).toBe(decimals);
  });

  it("returns the same instance for the same code", () => {
    expect(currencyOf("PEN")).toBe(currencyOf("PEN"));
  });

  it("is equal by code", () => {
    expect(currencyOf("PEN").equals(currencyOf("PEN"))).toBe(true);
    expect(currencyOf("PEN").equals(currencyOf("USD"))).toBe(false);
  });

  it.each(["EUR", "JPY", "pen", " USD", ""])(
    "rejects %j as Currency.unsupported",
    (code) => {
      expect(Currency.fromCode(code)).toEqual({
        ok: false,
        error: {
          code: "Currency.unsupported",
          detail: `"${code}" is not a supported currency: use PEN or USD.`,
        },
      });
    },
  );

  it("cannot be modified once created", () => {
    expect(Object.isFrozen(currencyOf("PEN"))).toBe(true);
  });
});
