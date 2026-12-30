# Modules meet only through index.ts, and are wired by hand

A module has one door, its `index.ts`. It exports a function that receives what
the module needs, such as the database connection, and returns what the
application uses: its routes. If another module needs something from it, it also
returns a function for that, and the entrypoint passes it on. It also exports
the module's migrations. Nobody imports anything else from a module.

Inside, `index.ts` is the only file that picks the concrete pieces. It creates
the repositories, gives them to the use cases, and gives those to the routes,
with `new` and in plain sight. The entrypoints do the same one level up: they
create the connection and call each module.

## Considered Options

- **A dependency injection container**: it saves writing the wiring, but hides
  it. A missing piece fails when the program runs, not when it compiles, and
  most containers need decorators or names to register each class.
- **Wiring everything in the entrypoint**: fine with one module. With five, the
  entrypoint would know the inside of all of them.

## Consequences

Adding a use case means adding a line to `index.ts`. In exchange, the wiring is
checked by the compiler and can be read from top to bottom, and the inside of a
module can change without anyone else noticing.
