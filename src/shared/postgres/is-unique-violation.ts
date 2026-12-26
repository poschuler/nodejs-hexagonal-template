import { DatabaseError } from "pg";

const UNIQUE_VIOLATION = "23505";

// Whether a query failed because of that unique index, and not another one: a
// repeated id, for example, breaks the primary key and is a bug.
export function isUniqueViolation(error: unknown, index: string): boolean {
  return (
    error instanceof DatabaseError &&
    error.code === UNIQUE_VIOLATION &&
    error.constraint === index
  );
}
