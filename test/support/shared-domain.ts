import { assert } from "vitest";

import { Amount } from "#src/shared/domain/amount.js";
import { Currency } from "#src/shared/domain/currency.js";
import { Money } from "#src/shared/domain/money.js";
import { Price } from "#src/shared/domain/price.js";
import type { Result } from "#src/shared/domain/result.js";

// Valid value objects for tests that need one but are not about creating it.
// Invalid input fails the test right here.

export function amountOf(input: string): Amount {
  return valueOf(Amount.create(input));
}

export function currencyOf(code: string): Currency {
  return valueOf(Currency.fromCode(code));
}

export function moneyOf(value: string, code: string): Money {
  return valueOf(Money.create({ amount: value, currency: code }));
}

export function priceOf(value: string, code: string): Price {
  return valueOf(Price.create(moneyOf(value, code)));
}

function valueOf<T>(result: Result<T>): T {
  assert(result.ok, "expected a success");
  return result.value;
}
