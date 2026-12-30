# Plain SQL through Kysely, with migrations per module

Queries are written in SQL with Kysely's `sql` tag, which sends every value as a
parameter. What is in the file is what Postgres runs, and all of Postgres is at
hand. Columns are always named, never `*`. The query builder is configured on the
same connection, for anyone who prefers it.

Each module owns a Postgres schema with its name, its tables and its migrations,
and declares the types of those tables. The module receives a connection that
knows no tables and adds its own, so `shared/` never learns about any module.

A mapper turns a row into an entity and back. A row that cannot be read is
thrown, not returned as a failure: no user can fix it. A stored entity is rebuilt
as it was, without the rules for new ones, so making a rule stricter does not make
old rows unreadable.

## Considered Options

- **An ORM** (Prisma, TypeORM, MikroORM): less SQL to write. In exchange, a second
  model of the data next to the domain's, and queries that have to be guessed.
- **Only the query builder**: it checks the columns, and is one more language to
  read on top of SQL.
- **Only the `pg` driver**: enough for the queries. Kysely adds the transactions,
  the migrations and the builder when it is wanted.
- **One list of migrations for everything**: simpler with one module. With two,
  each one could not move on its own.

## Consequences

TypeScript does not check the SQL: a misspelled column fails when it runs. That
is why every query has an integration test against a real Postgres. A query that
joins the tables of two modules is possible and nothing stops it, but it ties
them together: a module should ask the other through its `index.ts`.
