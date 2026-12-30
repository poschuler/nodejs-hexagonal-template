# Expected failures are results, and the rest is thrown

A failure the program knows about is returned: a name that is too long, a store
that already exists, a product nobody can find. The function gives back a
`Result`, which holds either the value or an error with a `code`, such as
`Store.alreadyExists`, and a `detail` that is safe to show.

A failure nobody can act on is thrown: Postgres is down, or the code has a bug,
like adding soles to dollars. Nobody catches it on the way, so it reaches the
server, which logs it and answers a 500 (ADR-0013).

The question that tells them apart is whether the caller can do something about
it.

## Considered Options

- **Exceptions for everything**: less to write, but a signature does not say what
  can fail, and a forgotten `catch` turns "that name is taken" into a 500.
- **A library such as neverthrow or Effect**: more tools to combine results, and
  a style that spreads to every file. The type we need fits in a few lines.

## Consequences

The compiler does not let anyone use the value without looking at `ok` first,
and each route has to give a status to every error it can receive. The price is
an `if (!result.ok)` after each step that can fail.
