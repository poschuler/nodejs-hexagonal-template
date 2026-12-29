import {
  applicationError,
  type ErrorsOf,
} from "../../../../shared/domain/application-error.js";

export const StoreErrors = {
  invalidName: (maxLength: number) =>
    applicationError(
      "Store.invalidName",
      `A store name must have between 1 and ${maxLength} characters, and no control characters.`,
    ),
  alreadyExists: (name: string) =>
    applicationError(
      "Store.alreadyExists",
      `There is already a store named "${name}".`,
    ),
  notFound: () =>
    applicationError("Store.notFound", "There is no store with that id."),
} as const;

export type StoreError = ErrorsOf<typeof StoreErrors>;

// For a use case that only looks a store up: the others cannot happen there.
export type StoreNotFound = ReturnType<typeof StoreErrors.notFound>;
