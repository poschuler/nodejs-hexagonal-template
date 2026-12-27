// An expected failure is a plain value: a code callers can branch on and a
// detail that is safe to show. Unexpected failures are thrown instead.
// "Application" is the whole program, not the application layer: every layer
// uses this shape, and the prefix of the code says where the error comes from.
export type ApplicationError<C extends string = string> = {
  readonly code: C;
  readonly detail: string;
};

export function applicationError<C extends string>(
  code: C,
  detail: string,
): ApplicationError<C> {
  return { code, detail };
}

// The union of the errors a group of factories returns, so it is never
// written by hand: export type ProductError = ErrorsOf<typeof ProductErrors>.
export type ErrorsOf<
  T extends Record<string, (...args: never[]) => ApplicationError>,
> = ReturnType<T[keyof T]>;
