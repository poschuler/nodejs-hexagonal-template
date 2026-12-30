# Adding a module

From the inside out: the rules first, then the use cases, then the outside. Each
step can be tested before the next one exists. The example is a module `alerts`
with an entity `Alert`; for each file, look at its twin in `products`.

## Do you need a module?

A module is a part of the business with its own words and its own tables. If the
new thing only makes sense inside an existing module, it is another entity there:
`Store` and `Product` share one. When in doubt, start inside. Splitting later is
easier than joining.

## The steps

### 1. The domain

`src/modules/alerts/domain/alert/`

| File                  | What it holds                                                            |
| --------------------- | ------------------------------------------------------------------------ |
| `alert-id.ts`         | The type of its id                                                       |
| `alert.errors.ts`     | What can go wrong, each with a code like `Alert.notFound`                |
| `alert.ts`            | The entity: `create` checks the rules, `rehydrate` rebuilds a stored one |
| `alert.repository.ts` | The port to store it                                                     |

Test it in `test/unit/modules/alerts/domain/`. `pnpm check` asks for full coverage
here.

### 2. The use cases

`src/modules/alerts/application/alert/`

One class per use case, with an `execute`. The ports that only the use cases
need, like the id generator, go in `ports.ts`.

Write the contract of the repository in `test/contract/`, and the in-memory
repository that passes it in `infrastructure/in-memory/`. The tests of the use
cases run on it.

### 3. Postgres

`src/modules/alerts/infrastructure/`

| File                                                | What it holds                               |
| --------------------------------------------------- | ------------------------------------------- |
| `postgres/migrations/202701150001_create_alerts.ts` | The table, with `up` and `down`             |
| `postgres/alerts-migrations.ts`                     | The schema and the folder of the migrations |
| `postgres/alerts-database.ts`                       | The tables of the module                    |
| `postgres/alert/alert.row.ts`                       | A row, as Postgres gives it                 |
| `postgres/alert/alert.mapper.ts`                    | From row to entity, and back                |
| `postgres/alert/postgres-alert.repository.ts`       | The queries                                 |
| `uuidv7-alert-id-generator.ts`                      | The ids                                     |

Run the same contract against it in `test/integration/`. TypeScript does not check
the SQL, so every column has to be covered there.

### 4. The routes

`src/modules/alerts/http/alert/`

| File                    | What it holds                                    |
| ----------------------- | ------------------------------------------------ |
| `create-alert.route.ts` | One route: request, response and handler         |
| `alert.response.ts`     | What the API shows, and the status of each error |
| `alert.routes.ts`       | The list of routes                               |

A schema checks the shape, never a rule. If a text can be very long and travels
on, give it a generous limit: each way in protects itself.

### 5. The door

`src/modules/alerts/index.ts` creates the pieces and returns `addRoutes`. It also
exports the migrations.

### 6. Plug it in

- `src/entrypoints/api.ts`: `createAlertsModule({ db }).addRoutes(app);`
- `src/entrypoints/migrate.ts`: its migrations, in the list `modules`.
- `scripts/seed.ts`: some example data for development.
- `CONTEXT.md`: its words.

Test the wiring too: the `index.ts`, the migrations and, in
`test/integration/entrypoints/`, that the programs know the module. To run one
file: `pnpm test <file>` or `pnpm test:integration <file>`.

Then run `pnpm check` and `pnpm test:integration`.

## When a module needs another

An alert needs the price of a product, and products belong to another module:

1. `alerts` declares what it needs, in `application/alert/ports.ts`:
   `findPrice(id): Promise<Price | null>`.
2. `products` offers it: `createProductsModule` also returns `findPrice`, built
   on a use case. It gives a value from `shared/domain`, never its entity.
3. `api.ts` connects them: `createAlertsModule({ db, products })`.

Neither imports the other. `alerts` keeps the id with its own type,
`domain/alert/product-id.ts`.

## Adding something smaller

| To add     | Touch                                                                                                      |
| ---------- | ---------------------------------------------------------------------------------------------------------- |
| A use case | Its class, and a line in `index.ts`                                                                        |
| A route    | Its file, the list in `*.routes.ts`, `index.ts` if the use case is new, the README and `requests/api.http` |
| A column   | A new migration, the row, the mapper, the queries and the contract                                         |
| An error   | `*.errors.ts`; the compiler then asks for its status                                                       |
| A variable | `config.ts`, `.env.example`, `compose.yaml` and the README                                                 |

A migration that has already run somewhere is never edited: write another one.
While a new version is deployed the old one is still running, so add first, and
remove in a later release.

## Where other things go

| Thing                               | Where                                                                                                                                                                  |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A calculation of the business       | `domain/`, as a method or a plain function                                                                                                                             |
| A client of another service         | A port in `application/`, and its adapter in `infrastructure/`, with a timeout                                                                                         |
| A worker, a scheduled task or a CLI | Its own folder in the module, next to `http/`, calling the same use cases, and an entrypoint to start it. Add the folder to the rule `adapters-do-not-know-each-other` |
| Data the application needs to work  | A migration, in plain SQL and with fixed ids. Example data for development goes in `scripts/seed.ts`                                                                   |
| Something two modules use           | `shared/`, when the second one needs it and not before                                                                                                                 |
| Something from another module       | Ask for it through its `index.ts`. Keep the id, do not join its tables                                                                                                 |

A folder called `utils/` is allowed, and usually means that something has not
found its name yet.

## Names

- `alert.row.ts` is about one entity; `alerts-database.ts` is about the module.
- A file has the name of what it exports, in lower case with hyphens.
- Code uses the words of `CONTEXT.md`.

## Removing `products`

First look in `src/entrypoints/api.ts`: if another module receives something from
`products`, decide what will provide it, and change that module before deleting.

Once you have your own module, delete `src/modules/products`, its tests, its lines
in the two entrypoints and the words of `CONTEXT.md` that nothing uses any more.
Point the e2e test and the entrypoints test to your routes. `pnpm check` finds
the broken imports, but not the SQL or the routes that the tests use: run them
all.
