import { applicationError, type ErrorsOf } from "./application-error.js";

const OR_LIST = new Intl.ListFormat("en", { type: "disjunction" });

export const CurrencyErrors = {
  unsupported: (code: string, supported: readonly string[]) =>
    applicationError(
      "Currency.unsupported",
      `"${code}" is not a supported currency: use ${OR_LIST.format(supported)}.`,
    ),
} as const;

export type CurrencyError = ErrorsOf<typeof CurrencyErrors>;
