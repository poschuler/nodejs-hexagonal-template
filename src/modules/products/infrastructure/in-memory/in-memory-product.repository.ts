import { Result } from "../../../../shared/domain/result.js";
import type {
  PriceHistory,
  RecordedPrice,
} from "../../application/price-history/ports.js";
import type { ProductId } from "../../domain/product/product-id.js";
import {
  type ProductError,
  ProductErrors,
} from "../../domain/product/product.errors.js";
import { Product } from "../../domain/product/product.js";
import type { ProductRepository } from "../../domain/product/product.repository.js";

// For tests: the same contract as the Postgres one, without a database. It
// keeps and returns copies, so a change that is never updated is lost here
// too. It also gives the price history: it is the one that has the data.
export class InMemoryProductRepository
  implements ProductRepository, PriceHistory
{
  readonly #products = new Map<ProductId, Product>();
  // The newest first.
  readonly #prices = new Map<ProductId, readonly RecordedPrice[]>();

  public findById(id: ProductId): Promise<Product | null> {
    const product = this.#products.get(id);

    return Promise.resolve(product === undefined ? null : copyOf(product));
  }

  public add(product: Product): Promise<Result<undefined, ProductError>> {
    if (this.#products.has(product.id)) {
      return Promise.reject(new Error(`Duplicate product id: ${product.id}`));
    }

    if (this.#isTaken(product)) {
      return Promise.resolve(
        Result.failure(ProductErrors.alreadyExists(product.name)),
      );
    }

    this.#products.set(product.id, copyOf(product));
    this.#recordPrice(product);

    return Promise.resolve(Result.success());
  }

  public update(product: Product): Promise<Result<undefined, ProductError>> {
    if (this.#products.get(product.id)?.version !== product.version) {
      return Promise.resolve(Result.failure(ProductErrors.outdated()));
    }

    this.#products.set(product.id, copyOf(product, product.version + 1));
    this.#recordPrice(product);

    return Promise.resolve(Result.success());
  }

  public latest(
    id: ProductId,
    limit: number,
  ): Promise<readonly RecordedPrice[]> {
    return Promise.resolve((this.#prices.get(id) ?? []).slice(0, limit));
  }

  #recordPrice({ id, price, updatedAt }: Product): void {
    const prices = this.#prices.get(id) ?? [];

    if (prices[0]?.price.equals(price)) {
      return;
    }

    this.#prices.set(id, [{ price, since: updatedAt }, ...prices]);
  }

  #isTaken({ name, storeId }: Product): boolean {
    return [...this.#products.values()].some(
      (other) =>
        other.storeId === storeId &&
        other.name.toLowerCase() === name.toLowerCase(),
    );
  }
}

function copyOf(product: Product, version = product.version): Product {
  return Product.rehydrate({
    id: product.id,
    name: product.name,
    storeId: product.storeId,
    price: product.price,
    previousPrice: product.previousPrice,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
    version,
  });
}
