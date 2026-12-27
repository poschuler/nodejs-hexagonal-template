import type { Result } from "../../../../shared/domain/result.js";
import type { ProductId } from "./product-id.js";
import type { ProductError } from "./product.errors.js";
import type { Product } from "./product.js";

// Storing a product also records its price in the price history, in the same
// step: both are kept, or none.
export interface ProductRepository {
  findById(id: ProductId): Promise<Product | null>;

  // A store has one product per name, whatever the case. Only the storage can
  // tell under concurrent requests, so adding is also the check: it fails
  // with Product.alreadyExists.
  add(product: Product): Promise<Result<undefined, ProductError>>;

  // Stores the changes only if nobody updated the product since it was read,
  // and raises its version; otherwise fails with Product.outdated, also when
  // it is not stored. To change it again, read it again. The name and store
  // never change, so it cannot fail with Product.alreadyExists.
  update(product: Product): Promise<Result<undefined, ProductError>>;
}
