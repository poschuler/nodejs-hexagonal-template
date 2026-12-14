import { applicationError, type ErrorsOf } from "./application-error.js";

export const PriceErrors = {
  negative: (money: string) =>
    applicationError("Price.negative", `A price cannot be negative: ${money}.`),
} as const;

export type PriceError = ErrorsOf<typeof PriceErrors>;
