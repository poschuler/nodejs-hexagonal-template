# Fastify with TypeBox, one file per route

The HTTP layer is Fastify. Each route has its own file, with its request, its
response and its handler. The handler calls one use case and translates the
result.

The shapes are TypeBox schemas, and each one is used four times: it checks the
request, gives TypeScript its type, removes from the response whatever it does
not name, and describes the route in the API reference.

A schema only checks the shape: that `name` is there and is text. How long a name
can be is a rule, and rules live in the domain, whatever the way in. The one
exception is a generous limit on the length of amounts and currencies, which
protects the server and says nothing about the business.

Values are checked as they arrive. Fastify converts them by default, so a `7`
would pass as the text `"7"`; here that is turned off.

## Considered Options

- **Express**: the best known, but validation, types and the reference would come
  from three different libraries.
- **NestJS**: all included, with decorators, its own container and its own idea
  of a module, which would compete with ours.
- **Zod for the routes**: we already use it for the configuration. Fastify works
  with JSON Schema: a TypeBox schema already is one, and a Zod schema needs
  another library to become one.
- **One file per entity**: fewer files at first, and one that never stops growing.

## Consequences

The reference cannot forget a field, because it is made from what the server
checks. There are two schema libraries, each in one place: Zod reads the
environment and TypeBox describes HTTP. A response field that is missing from its
schema disappears without an error, so the tests compare whole responses.
