import { Money } from "../../../../shared/domain/money.js";
import { Price } from "../../../../shared/domain/price.js";

// Throws like the mappers that use it: the user cannot fix a stored price.
export function toPrice(row: string, amount: string, currency: string): Price {
  const money = Money.create({ amount, currency });

  if (!money.ok) {
    throw new Error(`Unreadable ${row}: ${money.error.detail}`);
  }

  const price = Price.create(money.value);

  if (!price.ok) {
    throw new Error(`Unreadable ${row}: ${price.error.detail}`);
  }

  return price.value;
}
