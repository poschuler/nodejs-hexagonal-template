# HTTP errors share one format

Every error is an RFC 9457 problem, whoever produces it: a route, Fastify or a
bug. It carries the `code` of the error, which is what a client should look at,
and a `detail` for a person to read. The id of the request travels in the
`x-request-id` header and in the log.

The status answers one question at a time:

| Status | When                                                                           |
| ------ | ------------------------------------------------------------------------------ |
| 400    | We cannot read it: the JSON or the URL is broken                               |
| 404    | The id in the URL belongs to nothing, or is not an id                          |
| 409    | It clashes with what is stored                                                 |
| 422    | We can read it, and we do not accept it: a field is missing, or a rule says no |
| 500    | Something failed on our side                                                   |

Fastify adds a few of its own, such as 413 for a body that is too large and 415
for one that is not JSON.

The route picks the status, not the error. A store that does not exist is a 404
in `GET /stores/:id`, where the URL names it, and a 422 in `POST /products`,
where it is a value in the body.

A 500 never says what happened: that is only in the log. An error that brings its
own status is not trusted either, unless Fastify raised it, because the 404 of a
service we called is not our 404.

## Considered Options

- **400 for everything the client did wrong**: the most common. It mixes a request
  that is broken with one that is well made and not accepted.
- **400 for the shape and 422 for the rules**: precise for whoever writes the
  server. For the client both mean "fix the values and send it again".
- **A status inside each error**: shorter routes, and a domain that knows HTTP.

## Consequences

A client can treat every error with the same code. Each entity has a table from
code to status, and a new error does not compile until it has one there.

There is one exception: what cannot even be read as HTTP. Node rejects it before
there is a request, and Fastify answers with its own short JSON. A proxy in front
would answer in its own way too.
