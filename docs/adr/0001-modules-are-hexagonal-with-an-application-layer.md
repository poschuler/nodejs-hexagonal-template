# Modules are hexagonal, with an application layer

Each module lives in `src/modules/<module>/` and has four folders. `domain/`
holds the entities, the value objects and their rules. `application/` holds the
use cases, one class each. `http/` is the way in: it turns a request into a call
to a use case. `infrastructure/` is the way out: Postgres, the in-memory
repositories and the id generators.

The domain and the use cases know no framework and do no I/O. When they need
something from outside they ask for it through a port, an interface that
`infrastructure/` implements.

A port lives where it is needed. `ProductRepository` is in `domain/`, because it
stores the domain's own entity. `ProductIdGenerator` and `PriceHistory` are in
`application/`, because only the use cases ask for them.

## Considered Options

- **Routes, services and repositories**: fewer files, but services end up
  knowing the database, and testing a rule needs one.
- **Every port in `domain/`**: the domain would declare interfaces it never
  uses.
- **Routes that call the repository for simple reads**: less code today, and two
  ways to do the same thing tomorrow.

## Consequences

Everything has its place: a rule, a use case, a route and a query are always
found in the same folder, whoever wrote them. The rules and the use cases are
tested in milliseconds without a database, and an adapter changes without
touching them.

The price is a few more files. Some use cases, like `GetStore`, only pass a call
along: a few lines, written once, that keep every route alike and leave a place
for the rule that may come later. A service with no rules at all, only data to
store and read, would not need this structure.
