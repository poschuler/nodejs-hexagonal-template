import { Money } from "../../../../../shared/domain/money.js";
import { Price } from "../../../../../shared/domain/price.js";
import { isProductId } from "../../../domain/product/product-id.js";
import { Product } from "../../../domain/product/product.js";
import { isStoreId } from "../../../domain/store/store-id.js";
import type { ProductRow } from "./product.row.js";

// The user cannot fix a stored row that this version cannot read (edited by
// hand, or in a currency no longer supported), so it throws instead of
// returning a failure.
export function toDomain(row: ProductRow): Product {
  if (!isProductId(row.id)) {
    throw new Error(
      `Unreadable product row ${row.id}: the id is not a UUIDv7.`,
    );
  }

  if (!isStoreId(row.store_id)) {
    throw new Error(
      `Unreadable product row ${row.id}: the store id is not a UUIDv7.`,
    );
  }

  return Product.rehydrate({
    id: row.id,
    name: row.name,
    storeId: row.store_id,
    price: toPrice(row.id, row.price_amount, row.price_currency),
    previousPrice: toPreviousPrice(row),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    version: row.version,
  });
}

export function toRow(product: Product): ProductRow {
  const price = product.price.toJSON();
  const previousPrice = product.previousPrice?.toJSON();

  return {
    id: product.id,
    name: product.name,
    store_id: product.storeId,
    price_amount: price.amount,
    price_currency: price.currency,
    previous_price_amount: previousPrice?.amount ?? null,
    previous_price_currency: previousPrice?.currency ?? null,
    created_at: product.createdAt,
    updated_at: product.updatedAt,
    version: product.version,
  };
}

// No previous price is both columns empty. Only one of them is corrupt, and
// toPrice rejects the empty half.
function toPreviousPrice(row: ProductRow): Price | null {
  const amount = row.previous_price_amount;
  const currency = row.previous_price_currency;

  if (amount === null && currency === null) {
    return null;
  }

  return toPrice(row.id, amount ?? "", currency ?? "");
}

function toPrice(id: string, amount: string, currency: string): Price {
  const money = Money.create({ amount, currency });

  if (!money.ok) {
    throw new Error(`Unreadable product row ${id}: ${money.error.detail}`);
  }

  const price = Price.create(money.value);

  if (!price.ok) {
    throw new Error(`Unreadable product row ${id}: ${price.error.detail}`);
  }

  return price.value;
}
