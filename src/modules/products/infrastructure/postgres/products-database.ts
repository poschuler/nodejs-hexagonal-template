import type { PriceHistoryRow } from "./price-history/price-history.row.js";
import type { ProductRow } from "./product/product.row.js";
import type { StoreRow } from "./store/store.row.js";

// The tables of this module, for Kysely's query builder. The queries here are
// plain SQL, but both work on the same connection: use the builder where it
// reads better. A new table adds its line here and its own file.
export type ProductsDatabase = {
  readonly "products.products": ProductRow;
  readonly "products.stores": StoreRow;
  readonly "products.price_history": PriceHistoryRow;
};
