import type { Money, MoneyJSON } from "./money.js";
import { type PriceError, PriceErrors } from "./price.errors.js";
import { Result } from "./result.js";
import { type EqualityComponent, ValueObject } from "./value-object.js";

// Money that cannot be negative; zero is a price. It has no operators: the
// arithmetic stays on Money, and a result becomes a Price again only through
// create().
export class Price extends ValueObject {
  public readonly money: Money;

  private constructor(money: Money) {
    super();
    this.money = money;
    Object.freeze(this);
  }

  public static create(money: Money): Result<Price, PriceError> {
    if (money.amount.isNegative()) {
      return Result.failure(PriceErrors.negative(money.toString()));
    }

    return Result.success(new Price(money));
  }

  public override toString(): string {
    return this.money.toString();
  }

  public toJSON(): MoneyJSON {
    return this.money.toJSON();
  }

  // Compared through the Money it holds; equals() checks the class first, so
  // a Price never equals that Money.
  protected equalityComponents(): readonly EqualityComponent[] {
    return [this.money];
  }
}
