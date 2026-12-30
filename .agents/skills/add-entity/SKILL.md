---
name: add-entity
description: Adds an entity to a module, with its rules, repository and table, but no routes. Use when a module has something new to store, with its own id.
---

# Add an entity

Read steps 1 to 3 of `docs/adding-a-module.md`. The example is `store` in
`src/modules/products`; look at `product` when it changes after being created.

Agree on its rules before writing: what it accepts, what can change, what must be
unique. For each part, write one test, see it fail, and then the code.

1. **Domain**: the id, the errors, the entity and the port.
2. **Contract and in-memory repository.**
3. **Postgres**: a new migration, the row, the mapper, the queries and the id
   generator. Run the same contract against it.

Easy to get wrong:

- An expected failure is returned as a `Result`; it is not thrown.
- Something unique needs a unique index. Looking first is not enough: two
  requests can look at the same time.
- If it can change, it needs a `version`.
- Queries are plain SQL and name their columns. Never `select *`.
- Another module's entity is kept by its id, with its own type here and without a
  foreign key.
- If storing it has no expected failure, `add` returns nothing.
- The port has `findById` even if no route reads yet: the contract needs it.
- If you need a piece that only another module has, like `price.mapper.ts`, move
  it to `shared/`. Do not copy it.
- The port of the id generator goes in `application/`, in `ports.ts`.

Done when `pnpm check` and `pnpm test:integration` pass.
