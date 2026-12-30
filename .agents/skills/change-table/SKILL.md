---
name: change-table
description: Changes a table that already exists without losing data or breaking the version that is running. Use to add, rename or remove a column, or to change a constraint or an index.
---

# Change a table

The migration runs before the new version starts, so for a while the old code
uses the new table. Both have to work.

| Change             | How                                                             |
| ------------------ | --------------------------------------------------------------- |
| Add a column       | Nullable or with a default: the old code does not fill it       |
| Make it required   | In a later release, once every row has a value                  |
| Rename a column    | Add the new one, write both, copy, and remove the old one later |
| Remove a column    | First stop using it. Remove it in the next release              |
| Add a unique index | Look for repeated rows first, and ask what to do with them      |

1. Say which releases it takes, and agree on it.
2. Add the new case to the contract and see it fail.
3. Write a **new** migration, with `up` and `down`. Never edit one that has
   already run.
4. Update the row, the mapper, the queries and both repositories.
5. Test the migration on a table that already has rows.

Ask before anything that deletes data, `down` included. On a big table, say
whether the change blocks it while it runs.

Done when `pnpm check` and `pnpm test:integration` pass.
