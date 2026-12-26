import { Result } from "../../../../shared/domain/result.js";
import { isStoreId } from "../../domain/store/store-id.js";
import {
  type StoreError,
  StoreErrors,
} from "../../domain/store/store.errors.js";
import type { Store } from "../../domain/store/store.js";
import type { StoreRepository } from "../../domain/store/store.repository.js";

type GetStoreDeps = {
  readonly stores: StoreRepository;
};

type GetStoreInput = {
  readonly id: string;
};

export class GetStore {
  public constructor(private readonly deps: GetStoreDeps) {}

  public async execute(
    input: GetStoreInput,
  ): Promise<Result<Store, StoreError>> {
    // Text that is not an id cannot belong to a store.
    const store = isStoreId(input.id)
      ? await this.deps.stores.findById(input.id)
      : null;

    return store === null
      ? Result.failure(StoreErrors.notFound())
      : Result.success(store);
  }
}
