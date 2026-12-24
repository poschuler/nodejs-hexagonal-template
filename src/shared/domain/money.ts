import type { AmountError } from "./amount.errors.js";
import { Amount } from "./amount.js";
import type { CurrencyError } from "./currency.errors.js";
import { Currency, type CurrencyCode } from "./currency.js";
import { Result } from "./result.js";
import { type EqualityComponent, ValueObject } from "./value-object.js";

// Money as it arrives from outside: an HTTP body, a CLI flag, a row.
export type MoneyInput = {
  readonly amount: string;
  readonly currency: string;
};

// Money as it leaves: the amount as a string at the currency's scale, so the
// way back never passes through a float. create() reads it back.
export type MoneyJSON = {
  readonly amount: string;
  readonly currency: CurrencyCode;
};

// An amount in a currency. Negative money is still money (a refund, a
// difference); only Price forbids it.
export class Money extends ValueObject {
  public readonly amount: Amount;
  public readonly currency: Currency;

  // Rounds to the currency's decimals, so no Money holds more precision than
  // its currency has.
  private constructor(amount: Amount, currency: Currency) {
    super();
    this.amount = amount.round(currency.decimals);
    this.currency = currency;
    Object.freeze(this);
  }

  // The one door for money from outside: it validates both parts and reports
  // the first that fails.
  public static create(
    input: MoneyInput,
  ): Result<Money, AmountError | CurrencyError> {
    const amount = Amount.create(input.amount);

    if (!amount.ok) {
      return amount;
    }

    const currency = Currency.fromCode(input.currency);

    if (!currency.ok) {
      return currency;
    }

    return Result.success(new Money(amount.value, currency.value));
  }

  public static zero(currency: Currency): Money {
    return new Money(Amount.zero(), currency);
  }

  // Two currencies have no common arithmetic: mixing them is a bug, here and
  // in subtract.
  public add(other: Money): Money {
    if (!this.currency.equals(other.currency)) {
      throw new Error("Cannot add money with different currencies");
    }

    return new Money(this.amount.add(other.amount), this.currency);
  }

  public subtract(other: Money): Money {
    if (!this.currency.equals(other.currency)) {
      throw new Error("Cannot subtract money with different currencies");
    }

    return new Money(this.amount.subtract(other.amount), this.currency);
  }

  public isZero(): boolean {
    return this.amount.isZero();
  }

  public override toString(): string {
    return `${this.amount.toFixed(this.currency.decimals)} ${this.currency.code}`;
  }

  public toJSON(): MoneyJSON {
    return {
      amount: this.amount.toFixed(this.currency.decimals),
      currency: this.currency.code,
    };
  }

  // Each part answers for its own equality.
  protected equalityComponents(): readonly EqualityComponent[] {
    return [this.amount, this.currency];
  }
}
