# The database decides whether a name is taken

Two stores cannot share a name, and neither can two products of the same store.
Nobody asks first whether the name is free: the repository tries to store it, and
a unique index says no. The repository turns that into `Store.alreadyExists`,
which is an expected failure like any other (ADR-0007).

## Considered Options

- **Asking first, then storing**: it reads well and it fails: two requests at the
  same time both hear that the name is free. The index is needed anyway, so the
  question adds a query and settles nothing.

## Consequences

The rule is not in the domain, where one would look for it, but in the contract of
the repository, which every implementation has to pass. "Corner shop" and "CORNER
SHOP" are the same name, because the index ignores the case.
