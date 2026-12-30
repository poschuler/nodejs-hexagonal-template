# Configuration is read once, and passed explicitly

Each program has one function that reads its environment when it starts, checks
it with a Zod schema and returns a plain object. From there, each piece receives
only the part it needs. Nothing else in `src/` looks at `process.env`.

Each program asks only for what it uses, so `migrate` does not need a port. If
something is missing or wrong, the program does not start, and it names every
problem at once. It never prints the values: one of them is a password.

What could connect to the wrong place by accident has no default: the address,
the user, the password and the name of the database. The rest has one that is safe
in production, so the API reference is off unless someone turns it on.

## Considered Options

- **Reading `process.env` where it is needed**: nothing to pass around. A missing
  variable shows up with the first request that needs it, and nobody knows the
  whole list.
- **One schema for every program**: a single list, and `migrate` would refuse to
  start because of a port it does not open.
- **The `dotenv` package**: Node.js already reads `.env` files, with
  `--env-file`.

## Consequences

A wrong deployment fails in its first second, not at three in the morning.
Changing a value means restarting the program. A new variable has to be added to
the schema, to `.env.example`, to `compose.yaml` and to the README.
