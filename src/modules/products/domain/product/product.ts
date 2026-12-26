import type { Money } from "../../../../shared/domain/money.js";
import type { Price } from "../../../../shared/domain/price.js";
import { Result } from "../../../../shared/domain/result.js";
import type { ProductId } from "./product-id.js";
import { type ProductError, ProductErrors } from "./product.errors.js";

const MAX_NAME_LENGTH = 200;
const MAX_STORE_LENGTH = 100;

type NewProduct = {
  readonly id: ProductId;
  readonly name: string;
  readonly store: string;
  readonly price: Price;
  readonly now: Date;
};

type ProductState = {
  readonly id: ProductId;
  readonly name: string;
  readonly store: string;
  readonly price: Price;
  readonly previousPrice: Price | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly version: number;
};

// Something a store sells, whose price we track. An entity: it is the same
// product while its price changes. The id and the time are given, never
// generated here.
export class Product {
  public readonly id: ProductId;
  public readonly name: string;
  public readonly store: string;
  public readonly createdAt: Date;
  // The version that was read. The repository compares it when updating, and
  // is the one that raises it.
  public readonly version: number;
  #price: Price;
  #previousPrice: Price | null;
  #updatedAt: Date;

  private constructor(state: ProductState) {
    this.id = state.id;
    this.name = state.name;
    this.store = state.store;
    this.createdAt = state.createdAt;
    this.version = state.version;
    this.#price = state.price;
    this.#previousPrice = state.previousPrice;
    this.#updatedAt = state.updatedAt;
  }

  public static create(input: NewProduct): Result<Product, ProductError> {
    const name = input.name.trim();
    const store = input.store.trim();

    if (!isValidText(name, MAX_NAME_LENGTH)) {
      return Result.failure(ProductErrors.invalidName(MAX_NAME_LENGTH));
    }

    if (!isValidText(store, MAX_STORE_LENGTH)) {
      return Result.failure(ProductErrors.invalidStore(MAX_STORE_LENGTH));
    }

    return Result.success(
      new Product({
        id: input.id,
        name,
        store,
        price: input.price,
        previousPrice: null,
        createdAt: input.now,
        updatedAt: input.now,
        version: 1,
      }),
    );
  }

  // A stored product, as it was. The rules of create() are for new products:
  // tightening one must not make the old ones unreadable.
  public static rehydrate(state: ProductState): Product {
    return new Product(state);
  }

  public get price(): Price {
    return this.#price;
  }

  // Only the price right before the current one; null until the first change.
  public get previousPrice(): Price | null {
    return this.#previousPrice;
  }

  public get updatedAt(): Date {
    return this.#updatedAt;
  }

  // The same price is not a failure, just nothing to do: changed tells the
  // caller whether there is something to save.
  public changePrice(
    newPrice: Price,
    now: Date,
  ): Result<{ readonly changed: boolean }, ProductError> {
    const current = this.#price.money.currency;
    const received = newPrice.money.currency;

    if (!received.equals(current)) {
      return Result.failure(
        ProductErrors.currencyMismatch(current.code, received.code),
      );
    }

    if (newPrice.equals(this.#price)) {
      return Result.success({ changed: false });
    }

    this.#previousPrice = this.#price;
    this.#price = newPrice;
    this.#updatedAt = now;

    return Result.success({ changed: true });
  }

  // How much the last change lowered the price, or null if it did not.
  public priceDrop(): Money | null {
    if (this.#previousPrice === null) {
      return null;
    }

    const drop = this.#previousPrice.money.subtract(this.#price.money);

    return drop.amount.isPositive() ? drop : null;
  }
}

// Control characters (a line break, a NUL) have no place in a name, and some
// databases refuse to store them.
function isValidText(text: string, max: number): boolean {
  return text.length >= 1 && text.length <= max && !/\p{Cc}/u.test(text);
}
