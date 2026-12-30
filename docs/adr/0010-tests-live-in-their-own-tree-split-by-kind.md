# Tests live in their own tree, split by kind

Tests are in `test/`, not next to the code. The first folder says what a test
needs to run, which is what decides when it can run:

- `unit/` needs nothing. It covers the rules, the use cases and the routes, with
  the in-memory repositories.
- `integration/` needs Docker. It runs the queries, the migrations and the real
  programs against a Postgres of its own.
- `e2e/` needs the whole stack up, and uses it over HTTP like any client.

`contract/` holds tests that are written once and run twice: against the
in-memory repository in `unit/`, and against Postgres in `integration/`. They say
what any implementation of a port has to do.

Tests import the code through `#src/`, so moving a test does not break its
imports. The code itself uses relative imports, and the alias is forbidden there.

## Considered Options

- **Tests next to the code**: easy to find, but a file name has to say what each
  one needs, and a contract shared by two adapters belongs next to neither.
- **Mocks instead of in-memory repositories**: each test would describe how the
  repository answers, and nothing would check that Postgres answers the same.
- **Only integration tests**: the most faithful, and too slow to run on every
  save.

## Consequences

The in-memory repositories can be trusted, because they pass the same tests as
the real ones. They are also more code to maintain: a new method in a port means
writing it twice, and its contract. A test that never reaches an `expect` fails,
so an empty one cannot pass unnoticed.
