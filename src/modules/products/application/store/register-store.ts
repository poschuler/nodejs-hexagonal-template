import type { Result } from "../../../../shared/domain/result.js";
import type { StoreError } from "../../domain/store/store.errors.js";
import { Store } from "../../domain/store/store.js";
import type { StoreRepository } from "../../domain/store/store.repository.js";
import type { StoreIdGenerator } from "./ports.js";

type RegisterStoreDeps = {
  readonly stores: StoreRepository;
  readonly ids: StoreIdGenerator;
  readonly now: () => Date;
};

type RegisterStoreInput = {
  readonly name: string;
};

export class RegisterStore {
  public constructor(private readonly deps: RegisterStoreDeps) {}

  public async execute(
    input: RegisterStoreInput,
  ): Promise<Result<Store, StoreError>> {
    const store = Store.create({
      id: this.deps.ids.generate(),
      name: input.name,
      now: this.deps.now(),
    });

    if (!store.ok) {
      return store;
    }

    const added = await this.deps.stores.add(store.value);

    return added.ok ? store : added;
  }
}
