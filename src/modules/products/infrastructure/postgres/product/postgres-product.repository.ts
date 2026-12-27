import { type Kysely, sql, type Transaction } from "kysely";

import { Result } from "../../../../../shared/domain/result.js";
import { isUniqueViolation } from "../../../../../shared/postgres/is-unique-violation.js";
import type { ProductId } from "../../../domain/product/product-id.js";
import {
  type ProductError,
  ProductErrors,
} from "../../../domain/product/product.errors.js";
import type { Product } from "../../../domain/product/product.js";
import type { ProductRepository } from "../../../domain/product/product.repository.js";
import type { ProductsDatabase } from "../products-database.js";
import { toDomain, toRow } from "./product.mapper.js";
import type { ProductRow } from "./product.row.js";

export class PostgresProductRepository implements ProductRepository {
  public constructor(private readonly db: Kysely<ProductsDatabase>) {}

  public async findById(id: ProductId): Promise<Product | null> {
    const { rows } = await sql<ProductRow>`
      select
        id, name, store_id,
        price_amount, price_currency,
        previous_price_amount, previous_price_currency,
        created_at, updated_at, version
      from products.products
      where id = ${id}
    `.execute(this.db);

    return rows[0] === undefined ? null : toDomain(rows[0]);
  }

  public async add(product: Product): Promise<Result<undefined, ProductError>> {
    const row = toRow(product);

    try {
      await this.db.transaction().execute(async (trx) => {
        await sql`
          insert into products.products (
            id, name, store_id,
            price_amount, price_currency,
            previous_price_amount, previous_price_currency,
            created_at, updated_at, version
          )
          values (
            ${row.id}, ${row.name}, ${row.store_id},
            ${row.price_amount}, ${row.price_currency},
            ${row.previous_price_amount}, ${row.previous_price_currency},
            ${row.created_at}, ${row.updated_at}, ${row.version}
          )
        `.execute(trx);

        await recordPrice(trx, row);
      });
    } catch (error) {
      if (isUniqueViolation(error, "products_store_name_key")) {
        return Result.failure(ProductErrors.alreadyExists(product.name));
      }

      throw error;
    }

    return Result.success();
  }

  public async update(
    product: Product,
  ): Promise<Result<undefined, ProductError>> {
    const row = toRow(product);

    return this.db.transaction().execute(async (trx) => {
      const { rows } = await sql<{ version: number; price_changed: boolean }>`
        update products.products
        set price_amount            = ${row.price_amount},
            price_currency          = ${row.price_currency},
            previous_price_amount   = ${row.previous_price_amount},
            previous_price_currency = ${row.previous_price_currency},
            updated_at              = ${row.updated_at},
            version                 = version + 1
        where id = ${row.id}
          and version = ${row.version}
        returning
          new.version,
          (old.price_amount, old.price_currency)
            is distinct from (new.price_amount, new.price_currency)
            as price_changed
      `.execute(trx);

      const updated = rows[0];

      if (updated === undefined) {
        return Result.failure(ProductErrors.outdated());
      }

      if (updated.price_changed) {
        await recordPrice(trx, { ...row, version: updated.version });
      }

      return Result.success();
    });
  }
}

async function recordPrice(
  trx: Transaction<ProductsDatabase>,
  row: ProductRow,
): Promise<void> {
  await sql`
    insert into products.price_history (
      product_id, version, amount, currency, changed_at
    )
    values (
      ${row.id}, ${row.version}, ${row.price_amount}, ${row.price_currency},
      ${row.updated_at}
    )
  `.execute(trx);
}
