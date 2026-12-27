import { describe, expect, it } from "vitest";

import {
  toDomain,
  toRow,
} from "#src/modules/products/infrastructure/postgres/product/product.mapper.js";
import type { ProductRow } from "#src/modules/products/infrastructure/postgres/product/product.row.js";

const ROW: ProductRow = {
  id: "0193e5a0-7c1b-7a2e-9f3d-2b6c8e4f1a05",
  name: "Coffee",
  store_id: "0193e5a0-7c1b-7a2e-9f3d-2b6c8e4f1b01",
  price_amount: "8.50",
  price_currency: "PEN",
  previous_price_amount: "10.00",
  previous_price_currency: "PEN",
  created_at: new Date("2026-12-01T10:00:00.000Z"),
  updated_at: new Date("2026-12-02T10:00:00.000Z"),
  version: 2,
};

const NEVER_CHANGED: ProductRow = {
  ...ROW,
  previous_price_amount: null,
  previous_price_currency: null,
};

describe("toDomain", () => {
  it("builds the product the row describes", () => {
    const product = toDomain(ROW);

    expect({
      id: product.id,
      name: product.name,
      storeId: product.storeId,
      price: product.price.toString(),
      previousPrice: product.previousPrice?.toString(),
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
      version: product.version,
    }).toEqual({
      id: ROW.id,
      name: "Coffee",
      storeId: ROW.store_id,
      price: "8.50 PEN",
      previousPrice: "10.00 PEN",
      createdAt: ROW.created_at,
      updatedAt: ROW.updated_at,
      version: 2,
    });
  });

  it("has no previous price when its columns are empty", () => {
    expect(toDomain(NEVER_CHANGED).previousPrice).toBeNull();
  });

  it.each<[string, Partial<ProductRow>]>([
    ["an id that is not a UUIDv7", { id: "42" }],
    ["a store id that is not a UUIDv7", { store_id: "42" }],
    ["an amount that is not a number", { price_amount: "NaN" }],
    ["an unsupported currency", { price_currency: "XXX" }],
    ["a negative price", { price_amount: "-1.00" }],
    ["a previous amount without currency", { previous_price_currency: null }],
    ["a previous currency without amount", { previous_price_amount: null }],
  ])("throws on %s", (_case, corrupt) => {
    expect(() => toDomain({ ...ROW, ...corrupt })).toThrow(
      /^Unreadable product row/,
    );
  });
});

describe("toRow", () => {
  it.each([
    ["a price change", ROW],
    ["no price change", NEVER_CHANGED],
  ])("gives back the row of a product with %s", (_case, row) => {
    expect(toRow(toDomain(row))).toEqual(row);
  });
});
