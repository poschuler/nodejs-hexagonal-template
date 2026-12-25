import type { ProductId } from "../domain/product-id.js";

export interface ProductIdGenerator {
  generate(): ProductId;
}
