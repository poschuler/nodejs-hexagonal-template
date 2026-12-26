import type { AmountError } from "../../../../shared/domain/amount.errors.js";
import type { CurrencyError } from "../../../../shared/domain/currency.errors.js";
import { Money } from "../../../../shared/domain/money.js";
import type { PriceError } from "../../../../shared/domain/price.errors.js";
import { Price } from "../../../../shared/domain/price.js";
import { Result } from "../../../../shared/domain/result.js";
import { isProductId } from "../../domain/product/product-id.js";
import {
  type ProductError,
  ProductErrors,
} from "../../domain/product/product.errors.js";
import type { Product } from "../../domain/product/product.js";
import type { ProductRepository } from "../../domain/product/product.repository.js";

type ChangePriceDeps = {
  readonly products: ProductRepository;
  readonly now: () => Date;
};

type ChangePriceInput = {
  readonly id: string;
  readonly amount: string;
  readonly currency: string;
};

type ChangePriceError = AmountError | CurrencyError | PriceError | ProductError;

export class ChangePrice {
  public constructor(private readonly deps: ChangePriceDeps) {}

  public async execute(
    input: ChangePriceInput,
  ): Promise<Result<Product, ChangePriceError>> {
    // Text that is not an id cannot belong to a product.
    const product = isProductId(input.id)
      ? await this.deps.products.findById(input.id)
      : null;

    if (product === null) {
      return Result.failure(ProductErrors.notFound());
    }

    const money = Money.create(input);

    if (!money.ok) {
      return money;
    }

    const price = Price.create(money.value);

    if (!price.ok) {
      return price;
    }

    const change = product.changePrice(price.value, this.deps.now());

    if (!change.ok) {
      return change;
    }

    if (!change.value.changed) {
      return Result.success(product);
    }

    const updated = await this.deps.products.update(product);

    return updated.ok ? Result.success(product) : updated;
  }
}
