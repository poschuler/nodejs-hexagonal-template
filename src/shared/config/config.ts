import { z } from "zod";

type EnvSource = Readonly<Record<string, string | undefined>>;

const LOG_LEVELS = [
  "fatal",
  "error",
  "warn",
  "info",
  "debug",
  "trace",
  "silent",
] as const;

export type LogLevel = (typeof LOG_LEVELS)[number];

export type PostgresConfig = {
  readonly host: string;
  readonly port: number;
  readonly user: string;
  readonly password: string;
  readonly dbName: string;
};

export type MigrateConfig = {
  readonly app: { readonly logLevel: LogLevel };
  readonly db: { readonly postgres: PostgresConfig };
};

export type HttpConfig = {
  readonly port: number;
  readonly host: string;
  readonly docsEnabled: boolean;
};

export type ApiConfig = MigrateConfig & { readonly http: HttpConfig };

const required = z.string().trim().min(1);
const port = z.coerce.number().int().min(1).max(65_535);

// What every process needs: the log and the database.
const CommonEnv = z.object({
  LOG_LEVEL: z.enum(LOG_LEVELS).default("info"),
  PG_HOST: required,
  PG_PORT: port.default(5432),
  PG_USER: required,
  // Not trimmed: a space can be part of a password.
  PG_PASSWORD: z.string().min(1),
  PG_NAME: required,
});

const ApiEnv = CommonEnv.extend({
  PORT: port.default(3000),
  // Every address: inside a container, 127.0.0.1 would be unreachable.
  HOST: required.default("0.0.0.0"),
  // Compared as a text: Boolean("false") is true.
  DOCS_ENABLED: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
});

export function loadMigrateConfig(env: EnvSource): MigrateConfig {
  return toCommonConfig(parseEnv(CommonEnv, env));
}

export function loadApiConfig(env: EnvSource): ApiConfig {
  const vars = parseEnv(ApiEnv, env);

  return {
    ...toCommonConfig(vars),
    http: {
      port: vars.PORT,
      host: vars.HOST,
      docsEnabled: vars.DOCS_ENABLED,
    },
  };
}

function toCommonConfig(vars: z.output<typeof CommonEnv>): MigrateConfig {
  return {
    app: { logLevel: vars.LOG_LEVEL },
    db: {
      postgres: {
        host: vars.PG_HOST,
        port: vars.PG_PORT,
        user: vars.PG_USER,
        password: vars.PG_PASSWORD,
        dbName: vars.PG_NAME,
      },
    },
  };
}

// Reports every problem at once, by variable name and never by value: one of
// them is a password.
function parseEnv<T extends z.ZodType>(schema: T, env: EnvSource): z.output<T> {
  const result = schema.safeParse(env);

  if (!result.success) {
    throw new Error(
      `Invalid environment variables:\n${z.prettifyError(result.error)}`,
    );
  }

  return result.data;
}
