# Dependency boundaries are enforced with dependency-cruiser

The layers of ADR-0001 and the doors of ADR-0002 are rules about who may import
whom. dependency-cruiser checks them in `pnpm check`, here and in CI, and a
broken one fails the build. The rules are in `.dependency-cruiser.json`, each
one with a comment that says why it exists.

They protect what is expensive to undo: a domain that depends on a library, a
query outside `infrastructure/`, a module that reaches inside another. They do
not close the list of folders, so a module can have a `workers/` folder without
asking for permission.

## Considered Options

- **Conventions and code review**: free, until the first hurried change. A wrong
  import is one line, and easy to miss.
- **One package per layer or module**: the strongest wall, with a manifest and a
  build for each one. Too much for a service of this size.
- **Import rules in the linter**: enough to forbid a path, but a rule like "only
  your own module" would have to be written again for each module.

## Consequences

A wrong import is found in seconds, with the name of the rule. A new way in,
such as a `cli/` or `graphql/` folder, has to be added by name to the rule that
keeps adapters apart. The rules see imports, not intentions: a business rule
written inside a route passes them all.
