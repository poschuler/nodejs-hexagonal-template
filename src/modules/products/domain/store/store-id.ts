import { isUuidV7 } from "../../../../shared/domain/uuid-v7.js";

// A UUIDv7. The brand exists only for the compiler: no other string passes for
// a StoreId.
export type StoreId = string & { readonly __brand: "StoreId" };

// The only way to turn a string into a StoreId.
export function isStoreId(value: string): value is StoreId {
  return isUuidV7(value);
}
