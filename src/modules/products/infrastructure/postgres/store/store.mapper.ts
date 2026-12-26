import { isStoreId } from "../../../domain/store/store-id.js";
import { Store } from "../../../domain/store/store.js";
import type { StoreRow } from "./store.row.js";

// The user cannot fix a stored row that this version cannot read (edited by
// hand), so it throws instead of returning a failure.
export function toDomain(row: StoreRow): Store {
  if (!isStoreId(row.id)) {
    throw new Error(`Unreadable store row ${row.id}: the id is not a UUIDv7.`);
  }

  return Store.rehydrate({
    id: row.id,
    name: row.name,
    createdAt: row.created_at,
  });
}

export function toRow(store: Store): StoreRow {
  return {
    id: store.id,
    name: store.name,
    created_at: store.createdAt,
  };
}
