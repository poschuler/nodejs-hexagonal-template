import { isValidName } from "../../../../shared/domain/is-valid-name.js";
import { Result } from "../../../../shared/domain/result.js";
import type { StoreId } from "./store-id.js";
import { type StoreError, StoreErrors } from "./store.errors.js";

const MAX_NAME_LENGTH = 100;

type NewStore = {
  readonly id: StoreId;
  readonly name: string;
  readonly now: Date;
};

type StoreState = {
  readonly id: StoreId;
  readonly name: string;
  readonly createdAt: Date;
};

// Who sells the products. It never changes once registered, so it has no
// version. The id and the time are given, never generated here.
export class Store {
  public readonly id: StoreId;
  public readonly name: string;
  public readonly createdAt: Date;

  private constructor(state: StoreState) {
    this.id = state.id;
    this.name = state.name;
    this.createdAt = state.createdAt;
  }

  public static create(input: NewStore): Result<Store, StoreError> {
    // "é" can be one character or two: NFC keeps a single spelling.
    const name = input.name.trim().normalize("NFC");

    if (!isValidName(name, MAX_NAME_LENGTH)) {
      return Result.failure(StoreErrors.invalidName(MAX_NAME_LENGTH));
    }

    return Result.success(
      new Store({ id: input.id, name, createdAt: input.now }),
    );
  }

  // A stored store, as it was. The rules of create() are for new stores:
  // tightening one must not make the old ones unreadable.
  public static rehydrate(state: StoreState): Store {
    return new Store(state);
  }
}
