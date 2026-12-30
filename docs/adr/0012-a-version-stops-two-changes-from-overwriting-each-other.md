# A version stops two changes from overwriting each other

Changing a price is reading the product, applying the rules and storing it. If
two requests read the same product, the second to store it would erase the first
change without knowing it was there.

Each product carries a version number. The update only applies if the stored
version is still the one that was read, and raises it by one. If it is not,
nothing is stored and the answer is `Product.outdated`, a 409.

The new price and its line in the price history are stored in one transaction,
so the history has no gaps (ADR-0015).

## Considered Options

- **The last one wins**: nothing to write, and changes disappear in silence.
- **Locking the row while it is being changed**: the second request waits instead
  of failing. It holds a connection during the whole use case, and the use case
  would have to know about transactions.
- **Retrying inside the use case**: it hides the conflict, and applies a price
  that someone chose while looking at another one.

## Consequences

Under many changes to the same product, some requests fail and the client
decides whether to try again. It covers the time between reading and storing
inside one request. It does not know what a person had on the screen a minute
before: the API does not show the version, so for that it would have to publish
it and ask for it back.
