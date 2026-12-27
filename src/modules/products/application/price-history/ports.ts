import type { Price } from "../../../../shared/domain/price.js";
import type { ProductId } from "../../domain/product/product-id.js";

// A price a product had, and since when.
export type RecordedPrice = {
  readonly price: Price;
  readonly since: Date;
};

// Only for reading: the product repository records each price when it stores
// the product, so none can be forgotten.
export interface PriceHistory {
  // Newest first, starting with the current price. Every stored product has at
  // least one: empty means there is no such product.
  latest(id: ProductId, limit: number): Promise<readonly RecordedPrice[]>;
}
