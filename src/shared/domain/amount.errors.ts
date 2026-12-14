import { applicationError, type ErrorsOf } from "./application-error.js";

export const AmountErrors = {
  invalid: (input: string) =>
    applicationError(
      "Amount.invalid",
      `"${input}" is not a decimal amount such as 4.50.`,
    ),
} as const;

export type AmountError = ErrorsOf<typeof AmountErrors>;
