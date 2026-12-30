# Working in this repository

- Read `docs/architecture.md` first, and use the words of `CONTEXT.md`.
- To add or change something, follow `docs/adding-a-module.md`. There is a skill
  for each common task in `.agents/skills`.
- Decisions are in `docs/adr`. Do not go against one without saying so.
- Write the test first and see it fail.
- Before finishing, run `pnpm check` and `pnpm test:integration`, which needs
  Docker.
