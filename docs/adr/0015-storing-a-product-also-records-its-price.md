# Storing a product also records its price

`ProductRepository` writes to two tables: the product, and a line in the price
history when its price is new. Both are kept, or none. The use case stores a
product and does not mention the history, so nobody can forget it.

Reading the history is a separate port, `PriceHistory`, because only one use case
needs it.

## Considered Options

- **The use case writes both**: more visible, but it would need a transaction
  shared by two repositories, and each new use case could forget one.
- **A trigger in Postgres**: impossible to forget, and a rule hidden where the
  code does not show it. The in-memory repository would have to imitate it.
- **An event that someone else records**: right when another module is
  interested. Inside one module it is a long way to write one row.

## Consequences

It works because both tables belong to the same thing, a product. When a use case
has to store two different things together, this is not enough, and that
transaction will need its own decision. Knowing whether the price changed reads
the old and the new row in one query, which needs Postgres 18.
