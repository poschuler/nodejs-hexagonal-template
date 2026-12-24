import type { Result } from "../../../shared/domain/result.js";
import type { ProductId } from "./product-id.js";
import type { ProductError } from "./product.errors.js";
import type { Product } from "./product.js";

export interface ProductRepository {
  findById(id: ProductId): Promise<Product | null>;

  // A store has one product per name, whatever the case. Only the storage can
  // tell under concurrent requests, so adding is also the check: it fails
  // with Product.alreadyExists.
  add(product: Product): Promise<Result<undefined, ProductError>>;

  // For a product that is already stored: a missing one is a bug, and throws.
  // Its name and store never change, so it cannot collide with another.
  update(product: Product): Promise<void>;
}
