# Nothing happens at import time

Importing a file never reads the environment, opens a connection or starts a
timer. Everything with an effect is created by a function that someone calls,
and the first call is always in `src/entrypoints/`.

An `export const db = createPool(...)` looks harmless, but then importing any
file that leads to it opens a connection. A unit test needs a database it never
uses, the order of the imports starts to matter, and two tests cannot have
different settings.

Constants are fine: a table of currencies has no effect on anything.

## Considered Options

- **Shared instances exported from a file**: the usual way in Node.js, and less
  to pass around. It is what this decision avoids.

## Consequences

What a piece needs is always visible in its parameters, so a test can give it
something else. The price is passing the connection and the logger from one
function to the next.

The linter helps: in `src/`, only the entrypoints may use `process.env` or a
top-level `await`. An exported instance is not detected by any tool, so it has to be
noticed in review. Importing an entrypoint would start a program, and that is
forbidden too (ADR-0004).
