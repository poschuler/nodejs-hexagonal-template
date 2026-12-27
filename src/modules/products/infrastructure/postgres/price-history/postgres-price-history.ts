import { type Kysely, sql } from "kysely";

import type {
  PriceHistory,
  RecordedPrice,
} from "../../../application/price-history/ports.js";
import type { ProductId } from "../../../domain/product/product-id.js";
import { toPrice } from "../price.mapper.js";
import type { ProductsDatabase } from "../products-database.js";
import type { PriceHistoryRow } from "./price-history.row.js";

export class PostgresPriceHistory implements PriceHistory {
  public constructor(private readonly db: Kysely<ProductsDatabase>) {}

  public async latest(
    id: ProductId,
    limit: number,
  ): Promise<readonly RecordedPrice[]> {
    const { rows } = await sql<PriceHistoryRow>`
      select product_id, version, amount, currency, changed_at
      from products.price_history
      where product_id = ${id}
      order by version desc
      limit ${limit}
    `.execute(this.db);

    return rows.map((row) => ({
      price: toPrice(
        `price history row ${row.product_id} v${row.version}`,
        row.amount,
        row.currency,
      ),
      since: row.changed_at,
    }));
  }
}
