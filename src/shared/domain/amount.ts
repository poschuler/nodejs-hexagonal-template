import { BigNumber } from "bignumber.js";

import { type AmountError, AmountErrors } from "./amount.errors.js";
import { Result } from "./result.js";
import { type EqualityComponent, ValueObject } from "./value-object.js";

// Plain decimal notation only: no exponent, no hex, no blanks, no NaN or
// Infinity. Everything that passes is a finite number.
const DECIMAL_NOTATION = /^-?\d+(\.\d+)?$/;

const MAX_DECIMALS = 20;

// An exact decimal quantity. BigNumber lives in a real private field and
// never shows in the public API, so it can be replaced without touching the
// callers.
export class Amount extends ValueObject {
  readonly #value: BigNumber;

  private constructor(value: BigNumber) {
    super();
    this.#value = value;
    Object.freeze(this);
  }

  // A string, never a number: a float has already lost the exact value.
  public static create(input: string): Result<Amount, AmountError> {
    if (!DECIMAL_NOTATION.test(input)) {
      return Result.failure(AmountErrors.invalid(input));
    }

    return Result.success(new Amount(new BigNumber(input)));
  }

  // Zero is always valid, so there is no Result to unwrap.
  public static zero(): Amount {
    return new Amount(new BigNumber(0));
  }

  public round(decimals: number): Amount {
    assertDecimals(decimals);
    return new Amount(this.#value.dp(decimals, BigNumber.ROUND_HALF_UP));
  }

  public add(other: Amount): Amount {
    return new Amount(this.#value.plus(other.#value));
  }

  public subtract(other: Amount): Amount {
    return new Amount(this.#value.minus(other.#value));
  }

  // The factor is an Amount, so it is already exact and valid. The product
  // keeps every decimal: rounding is up to the caller.
  public times(factor: Amount): Amount {
    return new Amount(this.#value.times(factor.#value));
  }

  public isZero(): boolean {
    return this.#value.isZero();
  }

  // Compared with zero rather than BigNumber's isNegative(), which is true
  // for -0.
  public isNegative(): boolean {
    return this.#value.isLessThan(0);
  }

  public isPositive(): boolean {
    return this.#value.isGreaterThan(0);
  }

  public toFixed(decimals: number): string {
    assertDecimals(decimals);
    return this.#value.toFixed(decimals);
  }

  public override toString(): string {
    return this.#value.toFixed();
  }

  // #value is not an own property, so without this hook JSON.stringify would
  // emit {} and drop the amount without raising anything.
  public toJSON(): string {
    return this.toString();
  }

  // The canonical text, so "1.50" and "1.5" are the same amount.
  protected equalityComponents(): readonly EqualityComponent[] {
    return [this.#value.toFixed()];
  }
}

// A bug, not user input: callers pass a currency's decimals.
function assertDecimals(decimals: number): void {
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > MAX_DECIMALS) {
    throw new Error(
      `Invalid decimals: "${decimals}" must be an integer between 0 and ${MAX_DECIMALS}`,
    );
  }
}
