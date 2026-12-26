import type { Result } from "../../../../shared/domain/result.js";
import type { StoreId } from "./store-id.js";
import type { StoreError } from "./store.errors.js";
import type { Store } from "./store.js";

export interface StoreRepository {
  findById(id: StoreId): Promise<Store | null>;

  // No two stores share a name, whatever the case. Only the storage can tell
  // under concurrent requests, so adding is also the check: it fails with
  // Store.alreadyExists.
  add(store: Store): Promise<Result<undefined, StoreError>>;
}
