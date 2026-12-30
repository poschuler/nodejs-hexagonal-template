---
name: add-module
description: Adds a new hexagonal module, from its first entity to its first working route. Use when a new part of the business needs its own words and tables. For something inside an existing module, use add-entity or add-use-case.
---

# Add a module

Read `docs/adding-a-module.md`, `CONTEXT.md` and
`src/modules/products/index.ts` first.

1. **Is it a module?** Apply "Do you need a module?" from the guide. If it is
   not, say why and use `add-entity`.
2. **Agree on the words and the rules.** Ask what is missing, then add the words
   to `CONTEXT.md`.
3. **The first entity**, with `add-entity`.
4. **The migrations.** `index.ts` exports them. Add them to
   `src/entrypoints/migrate.ts`.
5. **The first use case and its route**, with `add-use-case`. `index.ts` now
   creates the module: add it to `src/entrypoints/api.ts`, and its routes to the
   README.

Stop after each step: show what was done and wait. One entity and one use case
are enough; the rest comes later, one by one.

Done when the route answers in the running application, and `pnpm check` and
`pnpm test:integration` pass.
