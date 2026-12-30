# One image, two programs

The Docker image holds the compiled code and runs either of two programs.
`migrate` updates the tables and ends. `api` serves requests until it is told to
stop. In Compose, and in any deployment, `api` starts only after `migrate` ends
well.

When it is asked to stop, `api` takes no new requests, finishes the ones under way
and closes its connections. Answers sent in the meantime tell the client to close
the connection: otherwise one kept open for later would hold the stop until its
time ran out. After 8 seconds it gives up and exits with an error, before Docker
kills it at 10.

`/health` says that the process is alive, and nothing else. `/ready` says that it
can also reach Postgres. Restarting the API does not repair a database, so only
`/ready` looks at it.

## Considered Options

- **Migrating when the API starts**: one step less. Several copies would try at
  once, a bad migration would restart the API in a loop, and the API would need
  permission to change tables.
- **An image for each program**: smaller by very little, and two versions that
  could stop matching.

## Consequences

While a deployment is under way, the old version of the API may run for a moment
with the new tables. A migration has to leave both working: first add, and remove
only when nobody uses it. In Compose both programs share the same Postgres user;
in production they can have one each.

Going back to the previous version means starting only its `api`: its `migrate`
stops with an error, because it finds a migration it does not know. In Compose,
`docker compose up -d --no-deps api`.
