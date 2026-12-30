---
name: start-project
description: Turns this template into a new project, in two parts - gives it its own name, and removes the example module `products`. Use when starting a project from the template, renaming it, or removing `products`.
---

# Start a project

Two parts, at two moments. Ask which one is wanted.

## Give it a name

Ask for the name of the project and of the database. Then change:

- `package.json`: name, description, keywords, author and version.
- `compose.yaml`: `name`, and `image` in both services.
- `src/shared/http/docs.ts`: what the API reference shows.
- `.env.example`: `PG_NAME`.
- `README.md`: title, introduction, "Start your own project" and "Versions".
- `LICENSE`: ask, do not choose.

A database that already exists keeps its old name. Creating it again deletes its
data: ask first.

Done when `git grep nodejs-hexagonal-template` finds only this file and
`pnpm check` passes.

## Remove `products`

Only when another module already works: `products` is the example the guide and
these skills point to.

1. Follow "Removing `products`" in `docs/adding-a-module.md`.
2. Point the guide and these skills to the new module.
3. Update the README, `docs/architecture.md` and the ADRs that talk about it.
4. Its tables stay in every database that has them. Say so, and drop them only
   if asked.

Done when each result of `git grep -i products` has a reason to be there, and
`pnpm check`, `pnpm test:integration` and `pnpm test:e2e` pass.
