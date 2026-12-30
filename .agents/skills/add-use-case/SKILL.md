---
name: add-use-case
description: Adds something the application can do, with its HTTP route. Use for a new action or query on an existing entity, or for a new route.
---

# Add a use case

Read steps 2 and 4 of `docs/adding-a-module.md`. In `src/modules/products`, look
at `register-product` to create something, `change-price` to change it and
`get-product` to read it.

For each step, write one test, see it fail, and then the code.

1. **The rule**, if there is a new one, in the entity.
2. **The use case**: one class with an `execute`. If it needs a new query, it
   goes in the port, the contract and both repositories.
3. **The route**: one file, added to `*.routes.ts`.
4. **The door**: create the use case in `index.ts`, and test the route through
   it. Without that line the route answers 500.
5. **The README and `requests/api.http`**: add the route to both.

Easy to get wrong:

- The schema checks only the shape. A rule lives in the domain. Both answer 422;
  400 is for what cannot be read.
- A route calls one use case and turns its result into a response. Nothing else.
- The response has its own type: never return the entity.
- The route declares its own statuses, and no other. The ones any route can
  answer are already in `src/shared/http/docs.ts`.
- For data of another module, follow "When a module needs another" in the guide.
- If you need a piece that only another module has, like `price.request.ts`, move
  it to `shared/`. Do not copy it.

Done when `pnpm check` and `pnpm test:integration` pass.
