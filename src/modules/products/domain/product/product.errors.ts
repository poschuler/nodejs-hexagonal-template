import {
  applicationError,
  type ErrorsOf,
} from "../../../../shared/domain/application-error.js";

export const ProductErrors = {
  invalidName: (maxLength: number) =>
    applicationError(
      "Product.invalidName",
      `A product name must have between 1 and ${maxLength} characters, and no control characters.`,
    ),
  invalidStore: (maxLength: number) =>
    applicationError(
      "Product.invalidStore",
      `A store must have between 1 and ${maxLength} characters, and no control characters.`,
    ),
  currencyMismatch: (current: string, received: string) =>
    applicationError(
      "Product.currencyMismatch",
      `The product is priced in ${current}, not in ${received}.`,
    ),
  alreadyExists: (name: string, store: string) =>
    applicationError(
      "Product.alreadyExists",
      `"${name}" is already registered in ${store}.`,
    ),
  notFound: () =>
    applicationError("Product.notFound", "There is no product with that id."),
  outdated: () =>
    applicationError(
      "Product.outdated",
      "The product changed since it was read. Read it again and retry.",
    ),
} as const;

export type ProductError = ErrorsOf<typeof ProductErrors>;
