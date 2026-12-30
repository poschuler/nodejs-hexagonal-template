---
name: change-table
description: Changes a table that already exists without losing data or breaking the version that is running. Use to add, rename or remove a column, or to change a constraint or an index.
---

# Change a table

The migration runs before the new version starts, so for a while the old code
uses the new table. Both have to work.

| Change             | How                                                                                                                 |
| ------------------ | ------------------------------------------------------------------------------------------------------------------- |
| Add a column       | Nullable, or with a default that is true for the old rows. The old code does not fill it                            |
| Make it required   | The domain asks for it now. The table, in a later release: once the old code has stopped, fill the empty rows first |
| Rename a column    | Add the new one, write both, copy, and remove the old one later                                                     |
| Remove a column    | First stop using it. Remove it in the next release                                                                  |
| Add a unique index | Look for repeated rows first, and ask what to do with them                                                          |

1. Say which releases it takes, and agree on it. Write only the first.
2. Write a **new** migration, with `up` and `down`. Never edit one that has
   already run.
3. Test it on a table that already has rows, and with the `insert` of the old
   code. Kysely's `migrateTo` stops at the migration before.
4. Update the entity, the contract, the row, the mapper, the queries and the
   response, each with its test first.

Ask before running anything that deletes data, `down` included. Never run `down`
while the new code is running. To go back, see ADR-0014. On a big table, say
whether the change blocks it while it runs.

Done when `pnpm check` and `pnpm test:integration` pass.
