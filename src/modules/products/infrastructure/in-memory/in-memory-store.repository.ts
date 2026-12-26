import { Result } from "../../../../shared/domain/result.js";
import type { StoreId } from "../../domain/store/store-id.js";
import {
  type StoreError,
  StoreErrors,
} from "../../domain/store/store.errors.js";
import type { Store } from "../../domain/store/store.js";
import type { StoreRepository } from "../../domain/store/store.repository.js";

// For tests: the same contract as the Postgres one, without a database. A
// store never changes, so it needs no copies.
export class InMemoryStoreRepository implements StoreRepository {
  readonly #stores = new Map<StoreId, Store>();

  public findById(id: StoreId): Promise<Store | null> {
    return Promise.resolve(this.#stores.get(id) ?? null);
  }

  public add(store: Store): Promise<Result<undefined, StoreError>> {
    if (this.#stores.has(store.id)) {
      return Promise.reject(new Error(`Duplicate store id: ${store.id}`));
    }

    if (this.#isTaken(store.name)) {
      return Promise.resolve(
        Result.failure(StoreErrors.alreadyExists(store.name)),
      );
    }

    this.#stores.set(store.id, store);

    return Promise.resolve(Result.success());
  }

  #isTaken(name: string): boolean {
    return [...this.#stores.values()].some(
      (other) => other.name.toLowerCase() === name.toLowerCase(),
    );
  }
}
