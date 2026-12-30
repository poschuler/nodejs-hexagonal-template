---
name: change-table
description: Changes a table that already exists without losing data or breaking the version that is running. Use to add, rename or remove a column, or to change a constraint or an index.
---

# Change a table

Read step 3 of `docs/adding-a-module.md` first.

The migration runs before the new version starts, so for a while the old code
uses the new table. Both have to work.

| Change             | How                                                                                                                 |
| ------------------ | ------------------------------------------------------------------------------------------------------------------- |
| Add a column       | Nullable, or with a default that is true for the old rows. The old code does not fill it                            |
| Make it required   | The domain asks for it now. The table, in a later release: once the old code has stopped, fill the empty rows first |
| Rename a column    | See below. If only the name changes, the mapper can already give it another one                                     |
| Remove a column    | First let it be empty and stop using it. Remove it in the next release                                              |
| Add a unique index | Look for repeated rows first, and ask what to do with them                                                          |

1. Say which releases it takes, and agree on it. Write only the first.
2. Write a **new** migration, with `up` and `down`. Never edit one that has
   already run.
3. Test it on a table that already has rows, and with the `insert` of the old
   code. Kysely's `migrateTo` stops at the migration before.
4. Update `CONTEXT.md` if there is a new word, and then the entity, the contract,
   the row, the mapper, the queries and the response, each with its test first.

Easy to get wrong:

- If the value of the old rows is not known, leave them empty. Never invent it.
- Once a column is required, you cannot go back to a version that does not fill
  it.
- A test that reverts the migrations may expect only one: update it.

Ask before running anything that deletes data, `down` included. Never run `down`
while the new code is running. To go back, see ADR-0014. On a big table, say
whether the change blocks it while it runs.

Done when `pnpm check` and `pnpm test:integration` pass.

## Rename a column

Four releases. Each one waits until the one before is the only one running.

| Release | Migration                                           | Writes  | Reads   |
| ------- | --------------------------------------------------- | ------- | ------- |
| 1       | Adds the new column, empty                          | Both    | The old |
| 2       | Copies every row where they differ, and requires it | Both    | The new |
| 3       | Lets the old column be empty                        | The new | The new |
| 4       | Removes the old column                              | The new | The new |

In release 1 the old code still changes only the old column, so the new one can
be wrong, not just empty.
