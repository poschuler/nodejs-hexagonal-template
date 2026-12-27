import { applicationError } from "../domain/application-error.js";

export type FieldError = {
  readonly field: string;
  readonly message: string;
};

// The body is valid JSON but does not have the expected shape.
export const ValidationErrors = {
  invalidBody: (errors: readonly FieldError[]) => ({
    ...applicationError(
      "Validation.invalidBody",
      "The request body is invalid.",
    ),
    errors,
  }),
} as const;
