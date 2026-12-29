import { type Static, Type } from "typebox";

import type { AmountError } from "../../../../shared/domain/amount.errors.js";
import type { CurrencyError } from "../../../../shared/domain/currency.errors.js";
import type { PriceError } from "../../../../shared/domain/price.errors.js";
import type { ProductError } from "../../domain/product/product.errors.js";
import type { Product } from "../../domain/product/product.js";
import type { StoreNotFound } from "../../domain/store/store.errors.js";

export const MoneyResponse = Type.Object({
  amount: Type.String(),
  currency: Type.String(),
});

// What the API shows of a product. It does not change because Product does. A
// field that is not here never leaves.
export const ProductResponse = Type.Object(
  {
    id: Type.String(),
    name: Type.String(),
    storeId: Type.String(),
    price: MoneyResponse,
    previousPrice: Type.Union([MoneyResponse, Type.Null()]),
    priceDrop: Type.Union([MoneyResponse, Type.Null()]),
    createdAt: Type.String({ format: "date-time" }),
    updatedAt: Type.String({ format: "date-time" }),
  },
  { description: "The product" },
);
type ProductResponse = Static<typeof ProductResponse>;

export function toProductResponse(product: Product): ProductResponse {
  return {
    id: product.id,
    name: product.name,
    storeId: product.storeId,
    price: product.price.toJSON(),
    previousPrice: product.previousPrice?.toJSON() ?? null,
    priceDrop: product.priceDrop()?.toJSON() ?? null,
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
  };
}

type ProductRouteError =
  | AmountError
  | CurrencyError
  | PriceError
  | ProductError
  | StoreNotFound;

// A code added to any of those errors does not compile until it has a status
// here. A store is part of the body in these routes: not finding it is a 422.
const STATUS_BY_CODE: Record<ProductRouteError["code"], number> = {
  "Amount.invalid": 422,
  "Currency.unsupported": 422,
  "Price.negative": 422,
  "Product.invalidName": 422,
  "Product.currencyMismatch": 422,
  "Store.notFound": 422,
  "Product.alreadyExists": 409,
  "Product.outdated": 409,
  "Product.notFound": 404,
};

export function statusOf(error: ProductRouteError): number {
  return STATUS_BY_CODE[error.code];
}
