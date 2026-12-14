import { type CurrencyError, CurrencyErrors } from "./currency.errors.js";
import { Result } from "./result.js";
import { type EqualityComponent, ValueObject } from "./value-object.js";

// The supported set, each code with its decimal places. Supporting another
// currency means adding one line here.
const CURRENCY_DECIMALS = {
  PEN: 2,
  USD: 2,
} as const;

export type CurrencyCode = keyof typeof CURRENCY_DECIMALS;

const CODES = Object.keys(CURRENCY_DECIMALS).filter(isCurrencyCode);

export class Currency extends ValueObject {
  public readonly code: CurrencyCode;
  public readonly decimals: number;

  private constructor(code: CurrencyCode) {
    super();
    this.code = code;
    // Derived from the code, so a currency never has other decimals.
    this.decimals = CURRENCY_DECIMALS[code];
    Object.freeze(this);
  }

  // One instance per code, built once: the set is closed, so fromCode only
  // ever hands out one of these.
  static readonly #all: readonly Currency[] = Object.freeze(
    CODES.map((code) => new Currency(code)),
  );

  public static fromCode(code: string): Result<Currency, CurrencyError> {
    const currency = Currency.#all.find((c) => c.code === code);

    if (currency === undefined) {
      return Result.failure(CurrencyErrors.unsupported(code, CODES));
    }

    return Result.success(currency);
  }

  // Only the code: the decimals follow from it.
  protected equalityComponents(): readonly EqualityComponent[] {
    return [this.code];
  }
}

// A real check instead of a cast: only own keys of the table are codes.
function isCurrencyCode(code: string): code is CurrencyCode {
  return Object.hasOwn(CURRENCY_DECIMALS, code);
}
