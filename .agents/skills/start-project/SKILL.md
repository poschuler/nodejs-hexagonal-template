---
name: start-project
description: Turns this template into a new project, in two parts - gives it its own name, and removes the example module `products`. Use when starting a project from the template, renaming it, or removing `products`.
---

# Start a project

Two parts, at two moments. Ask which one is wanted.

## Give it a name

Ask for the name of the project and of the database. Then change:

- `package.json`: name, description, keywords, author and version.
- `compose.yaml`: `name`, and `image` in both services. Do it before building, or
  the new image replaces the one of the template.
- `src/shared/http/docs.ts`: title and version.
- `.env.example`, and `.env` if there is one: `PG_NAME`.
- `CONTEXT.md`: its title.
- `README.md`: title, introduction, "Start your own project" and "Versions".
- The license: ask, do not choose. It is in `LICENSE`, `package.json` and the
  README. The MIT license asks to keep its notice in copies.

A database that already exists keeps its old name. Creating it again deletes its
data: ask first.

Done when `git grep nodejs-hexagonal-template` finds only this file and
`pnpm check` passes.

## Remove `products`

Only when another module already works, and better late than early: `products` is
the example the guide and these skills point to. If the new module does not show
something yet, like a version or a unique name, link to the example in the
template:
https://github.com/poschuler/nodejs-hexagonal-template/tree/v1.0.0/src/modules/products

1. Look in `src/entrypoints/api.ts` for modules that receive something from
   `products`. If there is one, stop and ask what will provide it, or whether
   the module can do without it.
2. Follow "Removing `products`" in `docs/adding-a-module.md`.
3. Point the guide and these skills to the new module.
4. Update the README, `docs/architecture.md` and the ADRs. If a decision still
   stands, change its example; if it was only about `products`, delete it.
5. Its tables stay in every database that has them. Say so, and drop them only
   if asked.
6. Code in `shared/` that nobody uses any more stays, unless asked: it belongs to
   the project, not to the example.
7. Delete this part, and "Removing `products`" in the guide.

Done when each result of `git grep -i -E "product|store"` has a reason to be
there, and `pnpm check`, `pnpm test:integration` and `pnpm test:e2e` pass.
