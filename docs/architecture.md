# Architecture

One service, split into modules. Each module keeps its rules in the middle, and
everything that touches the outside at the edges
([ADR-0001](adr/0001-modules-are-hexagonal-with-an-application-layer.md)).
The words used here are in [`CONTEXT.md`](../CONTEXT.md).

## Hexagonal, in short

Also called _ports and adapters_: the program works without knowing who uses it
or where it keeps its data. The rules are inside. Everything else plugs in from
outside, and can be changed for something else.

| Word            | What it means                            | Here                                                               |
| --------------- | ---------------------------------------- | ------------------------------------------------------------------ |
| Inside          | The rules and what the program can do    | `domain/`, `application/`                                          |
| Port            | A way in or out, described by the inside | The use cases, and interfaces like `ProductRepository`             |
| Driving adapter | What uses the program                    | The routes in `http/`, like `change-price.route.ts`, and the tests |
| Driven adapter  | What the program uses                    | The classes in `infrastructure/`, like `PostgresProductRepository` |

One rule holds it together: **dependencies point inwards**. `infrastructure/`
knows the domain, and the domain does not know there is a database.

The use cases are the ports on the way in (_driving ports_). They have no
separate interface: the routes already depend inwards, so there is nothing to
invert.

The hexagon says nothing about what is inside. Splitting it into a domain and use
cases is our choice, and so are the entities and value objects.

## The pieces of a module

```mermaid
flowchart LR
  client([Client])
  http["http<br/>one file per route"]
  infra["infrastructure<br/>Postgres, UUIDv7,<br/>in memory for the tests"]
  pg[(Postgres)]

  subgraph inside [Inside: no HTTP, no SQL]
    app["application<br/>use cases"]
    domain["domain<br/>Store, Product, Price"]
    ports{{"ports<br/>ProductRepository, StoreRepository,<br/>PriceHistory, id generators"}}
  end

  client -->|HTTP| http
  http --> app
  app --> domain
  app --> ports
  infra -.->|implements| ports
  infra -->|SQL| pg
```

The arrow to look at is the dotted one. The use cases need to store products, but
they do not depend on Postgres: they ask for a port, and `infrastructure`
depends on it. That is why the tests can put a repository in memory in its place.

The ports are drawn together, but each one lives where it is needed, in
`domain/` or in `application/`.

## The path of a request

Changing a price is the longest trip. If the price is the same as before, it ends
before storing anything.

```mermaid
sequenceDiagram
  participant C as Client
  participant R as change-price.route
  participant U as ChangePrice
  participant D as ProductRepository
  participant P as Product

  C->>R: PUT /products/:id/price
  Note over R: is the body the right shape? if not, 422
  R->>U: execute(id, amount, currency)
  U->>D: findById(id)
  D-->>U: the product, or null
  Note over U: builds the Price: exact, not negative
  U->>P: changePrice(price, now)
  P-->>U: changed, or a failure
  U->>D: update(product)
  Note over D: stores the product and its history,<br/>if nobody changed it meanwhile
  D-->>U: done, or Product.outdated
  U-->>R: Result
  R-->>C: 200 and the product, or a problem
```

Any step can end the trip with a failure, which comes back as a value
([ADR-0007](adr/0007-expected-failures-are-results-and-the-rest-is-thrown.md)),
and the route turns it into a status
([ADR-0013](adr/0013-http-errors-share-one-format.md)). If something breaks, it is
thrown, and `shared/http` answers a 500.

## Who puts it together

A use case only knows its ports, so someone has to hand it the real thing. That
happens in two places, both written by hand
([ADR-0002](adr/0002-modules-meet-only-through-index-and-are-wired-by-hand.md)):

- **`index.ts`**, one per module, picks its pieces: it gives the Postgres
  repositories to the use cases, and the use cases to the routes.
- **`src/entrypoints/`** starts the programs. `migrate.ts` updates the tables and
  ends. `api.ts` runs after it, and stays
  ([ADR-0014](adr/0014-one-image-two-programs.md)).

`api.ts` goes from top to bottom:

1. Reads the configuration, or stops.
2. Prepares the connection to Postgres. The first query opens it.
3. Creates the server, with its error format, its probes and its reference.
4. Creates each module and adds its routes. A new module is one more line here.
5. Prepares the stop, so the requests under way can finish.
6. Opens the port, once everything is ready.

`shared/` holds what any module can use, like `Money`, the server and the
connection. It knows no module.
