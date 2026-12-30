# Node.js hexagonal template

A starting point for Node.js services: TypeScript, Fastify, Kysely and
Postgres, split into
[hexagonal modules](docs/architecture.md#hexagonal-in-short) and tested layer by
layer.

It comes with one working module, `products`: stores register products, change
their prices and keep the history of every price. It is there to be read,
copied and finally deleted.

What is already solved:

- Domain rules in plain TypeScript, with exact money and no framework.
- Expected failures as values, and one error format over HTTP (RFC 9457).
- Dependency rules between folders, checked on every run.
- Unit, contract, integration and e2e tests.
- An API reference made from the routes, health checks and a clean shutdown.
- A Docker image, a Compose file and a CI workflow.

What is not here, and you will probably need:

- **Authentication.** Anyone who can reach the API can change a price. Do not
  publish it as it is.
- Rate limits, caching, metrics and background jobs.

## Quick start

You only need Docker.

```bash
cp .env.example .env
docker compose up -d --build --wait
```

This starts Postgres, creates the tables and opens the API. The reference, with
every route and a form to try it, is at <http://localhost:3000/docs/>. If another
program uses port 3000 or 5432, change `PORT` or `PG_PORT` in `.env`.

```bash
curl http://localhost:3000/stores \
  -H 'content-type: application/json' \
  -d '{ "name": "Corner shop" }'
```

| Route                             | What it does                              |
| --------------------------------- | ----------------------------------------- |
| `POST /stores`                    | Registers a store                         |
| `GET /stores/:id`                 | Reads a store                             |
| `POST /products`                  | Registers a product in a store            |
| `GET /products/:id`               | Reads a product, with its last price drop |
| `PUT /products/:id/price`         | Changes the price of a product            |
| `GET /products/:id/price-history` | Lists its last 100 prices, newest first   |
| `GET /health`                     | The process is up                         |
| `GET /ready`                      | The process can reach Postgres            |

To stop it:

```bash
docker compose down            # keeps the data
docker compose down --volumes  # deletes the data
```

After changing the code, start it with `--build`: without it, Compose runs the
previous image.

## Development

You need Node.js 26, pnpm and Docker. Only Postgres runs in Docker; the API runs
on your computer and restarts when you save a file.

```bash
pnpm install
docker compose up -d --wait postgres
pnpm db:migrate
pnpm db:seed   # optional: some stores and products to try
pnpm dev
```

If the whole stack is up, stop its API first with `docker compose stop api`: both
use the same port.

| Command                         | What it does                                                        |
| ------------------------------- | ------------------------------------------------------------------- |
| `pnpm dev`                      | Runs the API and restarts it on every change                        |
| `pnpm db:migrate`               | Applies the pending migrations                                      |
| `pnpm db:migrate:down products` | Reverts the last one of that module, **and the data in its tables** |
| `pnpm db:seed`                  | Adds example data. It can be repeated                               |
| `pnpm check`                    | Format, lint, types, dependency rules and unit tests                |
| `pnpm lint:fix`, `pnpm format`  | Fix what can be fixed alone                                         |
| `pnpm build`, `pnpm start`      | Compile to `dist/` and run it                                       |

To try the routes by hand, open [`requests/api.http`](requests/api.http) in VS
Code with the REST Client extension.

## Structure

```
src/
├── entrypoints/        the programs: api and migrate
├── modules/
│   └── products/
│       ├── domain/          the rules: entities and what they accept
│       ├── application/     the use cases, and the ports they need
│       ├── http/            the way in: one file per route
│       ├── infrastructure/  the way out: Postgres, in memory, ids
│       └── index.ts         the only door: it wires the module
└── shared/             what any module can use
```

Dependencies point to the domain
([ADR-0001](docs/adr/0001-modules-are-hexagonal-with-an-application-layer.md)).
`pnpm check` fails when one of these is broken
([ADR-0004](docs/adr/0004-dependency-boundaries-are-enforced-with-dependency-cruiser.md)):

| Folder                        | Can import                                                      |
| ----------------------------- | --------------------------------------------------------------- |
| `domain`                      | Itself and `shared/domain`. No packages                         |
| `application`                 | The above, and itself                                           |
| `http`                        | The inner layers, `shared` and packages, but not Kysely or `pg` |
| `infrastructure`              | The inner layers, `shared` and any package                      |
| `index.ts`                    | Everything in its module                                        |
| `shared`                      | Never a module                                                  |
| Entrypoints and other modules | A module only through its `index.ts`                            |

## Configuration

Every program reads its variables once, when it starts. If one is missing or
wrong, it does not start and says which.

| Variable       | Default   | Used by      | What it is                             |
| -------------- | --------- | ------------ | -------------------------------------- |
| `PG_HOST`      | required  | api, migrate | Postgres address                       |
| `PG_PORT`      | `5432`    | api, migrate | Postgres port                          |
| `PG_USER`      | required  | api, migrate | Postgres user                          |
| `PG_PASSWORD`  | required  | api, migrate | Postgres password                      |
| `PG_NAME`      | required  | api, migrate | Database name                          |
| `LOG_LEVEL`    | `info`    | api, migrate | From `fatal` to `trace`, or `silent`   |
| `PORT`         | `3000`    | api          | Port of the API                        |
| `HOST`         | `0.0.0.0` | api          | Address it listens on                  |
| `DOCS_ENABLED` | `false`   | api          | Publishes the reference under `/docs/` |

## Tests

| Command                 | What it proves                                     | Needs        |
| ----------------------- | -------------------------------------------------- | ------------ |
| `pnpm test`             | The rules, the use cases and the routes, in memory | Nothing      |
| `pnpm test:integration` | The queries, the migrations and the real programs  | Docker       |
| `pnpm test:e2e`         | The image, used over HTTP                          | The stack up |

The contract tests run twice, against the in-memory repositories and against
Postgres, so the fakes used by the unit tests behave like the real thing.

## Good to know

- **Postgres 18 or newer.** Saving a price reads the old and the new row in one
  query, which older versions cannot do
  ([ADR-0015](docs/adr/0015-storing-a-product-also-records-its-price.md)).
- **Amounts are text**, like `"10.00"`, so they never pass through a float. They
  are rounded to the decimals of their currency
  ([ADR-0008](docs/adr/0008-money-is-exact-decimals-and-travels-as-text.md)).
- **PEN and USD** are the supported currencies. Adding one is one line in
  [`currency.ts`](src/shared/domain/currency.ts).

## Read more

- [Architecture](docs/architecture.md): the pieces, and the path of a request
- [Adding a module](docs/adding-a-module.md): what to write, in which order
- [Glossary](CONTEXT.md): the words of the domain

Every decision is written down in [`docs/adr`](docs/adr), with what else was
considered and what it costs. To begin with:

- [Expected failures are results, and the rest is thrown](docs/adr/0007-expected-failures-are-results-and-the-rest-is-thrown.md)
- [HTTP errors share one format](docs/adr/0013-http-errors-share-one-format.md),
  and when it is a 400 or a 422
- [Money is exact decimals, and travels as text](docs/adr/0008-money-is-exact-decimals-and-travels-as-text.md)
- [Plain SQL through Kysely](docs/adr/0006-plain-sql-through-kysely-and-migrations-per-module.md)

## Skills (beta)

Instructions for coding assistants, in [`.agents/skills`](.agents/skills). They
are **in beta**: they may change, and what they produce needs a careful review.

| Skill           | What it does                                         |
| --------------- | ---------------------------------------------------- |
| `start-project` | Gives the project its name, and removes `products`   |
| `add-module`    | A new module, up to its first working route          |
| `add-entity`    | An entity with its rules, repository and table       |
| `add-use-case`  | Something the application can do, with its route     |
| `change-table`  | Changes a table without breaking the running version |

## Start your own project

Press **Use this template** on GitHub, or clone a version:

```bash
git clone --branch v1.0.0 https://github.com/poschuler/nodejs-hexagonal-template.git
```

Then put your own name in `package.json`, `compose.yaml` and
`src/shared/http/docs.ts`.

## Versions

| Version  | What it adds                                           |
| -------- | ------------------------------------------------------ |
| `v1.0.0` | The base: one module, HTTP, Postgres, tests and Docker |

## License

[MIT](LICENSE)
