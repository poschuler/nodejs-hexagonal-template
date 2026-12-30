# Money is exact decimals, and travels as text

In JavaScript `0.1 + 0.2` is `0.30000000000000004`. A `number` cannot hold most
decimal amounts exactly, so money never touches one.

`Amount` holds an exact decimal and `Money` joins it to a currency, rounding half
up to the decimals of that currency. `Price` is money that cannot be negative.
Outside the domain an amount is text: `"10.00"` in JSON, and `numeric` in
Postgres, which the driver also reads as text.

The arithmetic comes from `bignumber.js`, the only package the domain may
import. It stands in for a type the language lacks, does no I/O, and is hidden
inside `Amount`, so replacing it changes one file.

## Considered Options

- **Whole cents in a `number`**: exact and with no library, but every reader has
  to know the scale, not all currencies have two decimals, and a rate like 0.18
  needs decimals again.
- **`bigint` with a scale**: also exact, and it means writing and testing our own
  division and rounding.
- **Numbers in the JSON**: friendlier to read, but most clients would parse them
  into a float and lose what we protected.

## Consequences

Clients must send and read amounts as text. Money of two currencies cannot be
added by mistake: it throws. An amount with more decimals than its currency is
rounded, not rejected.
