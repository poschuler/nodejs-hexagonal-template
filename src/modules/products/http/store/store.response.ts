import type { StoreError } from "../../domain/store/store.errors.js";
import type { Store } from "../../domain/store/store.js";

// What the API shows of a store. It does not change because Store does.
export type StoreResponse = {
  readonly id: string;
  readonly name: string;
  readonly createdAt: string;
};

export function toStoreResponse(store: Store): StoreResponse {
  return {
    id: store.id,
    name: store.name,
    createdAt: store.createdAt.toISOString(),
  };
}

// A code added to StoreError does not compile until it has a status here.
const STATUS_BY_CODE: Record<StoreError["code"], number> = {
  "Store.invalidName": 422,
  "Store.alreadyExists": 409,
  "Store.notFound": 404,
};

export function statusOf(error: StoreError): number {
  return STATUS_BY_CODE[error.code];
}
