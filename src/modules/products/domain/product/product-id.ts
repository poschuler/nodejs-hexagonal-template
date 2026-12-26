import { isUuidV7 } from "../../../../shared/domain/uuid-v7.js";

// A UUIDv7. The brand exists only for the compiler: no other string passes for
// a ProductId.
export type ProductId = string & { readonly __brand: "ProductId" };

// The only way to turn a string into a ProductId.
export function isProductId(value: string): value is ProductId {
  return isUuidV7(value);
}
