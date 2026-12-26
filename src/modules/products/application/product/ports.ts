import type { ProductId } from "../../domain/product/product-id.js";

export interface ProductIdGenerator {
  generate(): ProductId;
}
