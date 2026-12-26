import { Result } from "../../../../shared/domain/result.js";
import type { ProductId } from "../../domain/product/product-id.js";
import {
  type ProductError,
  ProductErrors,
} from "../../domain/product/product.errors.js";
import { Product } from "../../domain/product/product.js";
import type { ProductRepository } from "../../domain/product/product.repository.js";

// For tests: the same contract as the Postgres one, without a database. It
// keeps and returns copies, so a change that is never updated is lost here
// too.
export class InMemoryProductRepository implements ProductRepository {
  readonly #products = new Map<ProductId, Product>();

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
        Result.failure(
          ProductErrors.alreadyExists(product.name, product.store),
        ),
      );
    }

    this.#products.set(product.id, copyOf(product));

    return Promise.resolve(Result.success());
  }

  public update(product: Product): Promise<Result<undefined, ProductError>> {
    if (this.#products.get(product.id)?.version !== product.version) {
      return Promise.resolve(Result.failure(ProductErrors.outdated()));
    }

    this.#products.set(product.id, copyOf(product, product.version + 1));

    return Promise.resolve(Result.success());
  }

  #isTaken({ name, store }: Product): boolean {
    return [...this.#products.values()].some(
      (other) => sameText(other.name, name) && sameText(other.store, store),
    );
  }
}

function sameText(left: string, right: string): boolean {
  return left.toLowerCase() === right.toLowerCase();
}

function copyOf(product: Product, version = product.version): Product {
  return Product.rehydrate({
    id: product.id,
    name: product.name,
    store: product.store,
    price: product.price,
    previousPrice: product.previousPrice,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
    version,
  });
}
