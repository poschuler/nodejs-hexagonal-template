import type { AmountError } from "../../../../shared/domain/amount.errors.js";
import type { CurrencyError } from "../../../../shared/domain/currency.errors.js";
import { Money } from "../../../../shared/domain/money.js";
import type { PriceError } from "../../../../shared/domain/price.errors.js";
import { Price } from "../../../../shared/domain/price.js";
import { Result } from "../../../../shared/domain/result.js";
import type { ProductError } from "../../domain/product/product.errors.js";
import { Product } from "../../domain/product/product.js";
import type { ProductRepository } from "../../domain/product/product.repository.js";
import { isStoreId } from "../../domain/store/store-id.js";
import {
  type StoreNotFound,
  StoreErrors,
} from "../../domain/store/store.errors.js";
import type { StoreRepository } from "../../domain/store/store.repository.js";
import type { ProductIdGenerator } from "./ports.js";

type RegisterProductDeps = {
  readonly products: ProductRepository;
  readonly stores: StoreRepository;
  readonly ids: ProductIdGenerator;
  readonly now: () => Date;
};

type RegisterProductInput = {
  readonly name: string;
  readonly storeId: string;
  readonly amount: string;
  readonly currency: string;
};

type RegisterProductError =
  | AmountError
  | CurrencyError
  | PriceError
  | ProductError
  | StoreNotFound;

export class RegisterProduct {
  public constructor(private readonly deps: RegisterProductDeps) {}

  public async execute(
    input: RegisterProductInput,
  ): Promise<Result<Product, RegisterProductError>> {
    // Text that is not an id cannot belong to a store.
    const store = isStoreId(input.storeId)
      ? await this.deps.stores.findById(input.storeId)
      : null;

    if (store === null) {
      return Result.failure(StoreErrors.notFound());
    }

    const money = Money.create(input);

    if (!money.ok) {
      return money;
    }

    const price = Price.create(money.value);

    if (!price.ok) {
      return price;
    }

    const product = Product.create({
      id: this.deps.ids.generate(),
      name: input.name,
      storeId: store.id,
      price: price.value,
      now: this.deps.now(),
    });

    if (!product.ok) {
      return product;
    }

    const added = await this.deps.products.add(product.value);

    return added.ok ? product : added;
  }
}
