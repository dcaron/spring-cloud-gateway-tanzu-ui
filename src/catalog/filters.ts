import type { FactorySpec, KeyValueList } from "./types";

const str = (v: unknown, fallback = ""): string =>
  v === undefined || v === null ? fallback : String(v);

const num = (v: unknown, fallback = 0): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

const list = (v: unknown): string[] =>
  Array.isArray(v) ? (v as unknown[]).map(String).filter((s) => s.length > 0) : [];

const kv = (v: unknown): KeyValueList =>
  Array.isArray(v) ? (v as KeyValueList) : [];

/** Grammatical join for "and" lists. */
const joinAnd = (xs: string[]): string => {
  if (xs.length === 0) return "(none)";
  if (xs.length === 1) return xs[0];
  if (xs.length === 2) return `${xs[0]} and ${xs[1]}`;
  return `${xs.slice(0, -1).join(", ")}, and ${xs[xs.length - 1]}`;
};

/**
 * Commercial + open-source filter factories for SCG on Tanzu (v2.4).
 * Sourced from:
 *   https://techdocs.broadcom.com/us/en/vmware-tanzu/spring/api-gateway/2-4/apigateway/developer-filters.html
 *
 * MVP catalog: all predicates + the most-used filters with fully-typed args.
 * Less common filters can be added the same way — one entry each.
 */
export const FILTERS: FactorySpec[] = [
  // -- Headers ------------------------------------------------------------
  {
    name: "AddRequestHeader",
    description: "Add a header to the downstream request.",
    category: "header",
    args: [
      { key: "name", label: "Header name", type: "string", required: true },
      { key: "value", label: "Value", type: "string", required: true },
    ],
    toDsl: (a) => `AddRequestHeader=${str(a.name)}, ${str(a.value)}`,
    toHuman: (a) =>
      `add request header \`${str(a.name, "(header)")}: ${str(a.value, "(value)")}\``,
  },
  {
    name: "AddResponseHeader",
    description: "Add a header to the upstream response.",
    category: "header",
    args: [
      { key: "name", label: "Header name", type: "string", required: true },
      { key: "value", label: "Value", type: "string", required: true },
    ],
    toDsl: (a) => `AddResponseHeader=${str(a.name)}, ${str(a.value)}`,
    toHuman: (a) =>
      `add response header \`${str(a.name, "(header)")}: ${str(a.value, "(value)")}\``,
  },
  {
    name: "AddRequestParameter",
    description: "Add a query parameter to the downstream request.",
    category: "header",
    args: [
      { key: "name", label: "Param name", type: "string", required: true },
      { key: "value", label: "Value", type: "string", required: true },
    ],
    toDsl: (a) => `AddRequestParameter=${str(a.name)}, ${str(a.value)}`,
    toHuman: (a) =>
      `add request query param \`${str(a.name, "(param)")}=${str(a.value, "(value)")}\``,
  },
  {
    name: "SetRequestHeader",
    description: "Replace an existing request header value.",
    category: "header",
    args: [
      { key: "name", label: "Header name", type: "string", required: true },
      { key: "value", label: "New value", type: "string", required: true },
    ],
    toDsl: (a) => `SetRequestHeader=${str(a.name)}, ${str(a.value)}`,
    toHuman: (a) =>
      `set request header \`${str(a.name, "(header)")}\` to \`${str(a.value, "(value)")}\``,
  },
  {
    name: "SetResponseHeader",
    description: "Replace an existing response header value.",
    category: "header",
    args: [
      { key: "name", label: "Header name", type: "string", required: true },
      { key: "value", label: "New value", type: "string", required: true },
    ],
    toDsl: (a) => `SetResponseHeader=${str(a.name)}, ${str(a.value)}`,
    toHuman: (a) =>
      `set response header \`${str(a.name, "(header)")}\` to \`${str(a.value, "(value)")}\``,
  },
  {
    name: "RemoveRequestHeader",
    description: "Remove a header from the downstream request.",
    category: "header",
    args: [{ key: "name", label: "Header name", type: "string", required: true }],
    toDsl: (a) => `RemoveRequestHeader=${str(a.name)}`,
    toHuman: (a) => `remove request header \`${str(a.name, "(header)")}\``,
  },
  {
    name: "RemoveResponseHeader",
    description: "Remove a header from the upstream response.",
    category: "header",
    args: [{ key: "name", label: "Header name", type: "string", required: true }],
    toDsl: (a) => `RemoveResponseHeader=${str(a.name)}`,
    toHuman: (a) => `remove response header \`${str(a.name, "(header)")}\``,
  },
  {
    name: "SecureHeaders",
    description: "Add a bundle of security-recommended response headers.",
    category: "header",
    args: [],
    toDsl: () => `SecureHeaders`,
    toHuman: () => "add the standard security response headers",
  },

  // -- Path --------------------------------------------------------------
  {
    name: "StripPrefix",
    description: "Strip N leading path segments from the downstream request.",
    category: "path",
    args: [
      {
        key: "parts",
        label: "Parts",
        type: "number",
        required: true,
        default: 1,
        min: 0,
      },
    ],
    toDsl: (a) => `StripPrefix=${num(a.parts, 1)}`,
    toHuman: (a) => {
      const n = num(a.parts, 1);
      return `strip ${n} leading path segment${n === 1 ? "" : "s"}`;
    },
  },
  {
    name: "PrefixPath",
    description: "Prepend a prefix to the downstream request path.",
    category: "path",
    args: [{ key: "prefix", label: "Prefix", type: "string", required: true }],
    toDsl: (a) => `PrefixPath=${str(a.prefix)}`,
    toHuman: (a) => `prepend \`${str(a.prefix, "(prefix)")}\` to the path`,
  },
  {
    name: "SetPath",
    description: "Replace the downstream request path with a template.",
    category: "path",
    args: [{ key: "template", label: "Template", type: "string", required: true }],
    toDsl: (a) => `SetPath=${str(a.template)}`,
    toHuman: (a) => `replace the path with \`${str(a.template, "(template)")}\``,
  },
  {
    name: "RewritePath",
    description: "Rewrite the downstream request path using a regex replacement.",
    category: "path",
    args: [
      { key: "regex", label: "Regex", type: "string", required: true },
      { key: "replacement", label: "Replacement", type: "string", required: true },
    ],
    toDsl: (a) => `RewritePath=${str(a.regex)}, ${str(a.replacement)}`,
    toHuman: (a) =>
      `rewrite the path \`${str(a.regex, "(regex)")}\` → \`${str(a.replacement, "(replacement)")}\``,
  },
  {
    name: "RedirectTo",
    description: "Redirect matching requests to a URL.",
    category: "routing",
    args: [
      { key: "status", label: "HTTP status", type: "number", required: true, default: 302 },
      { key: "url", label: "URL", type: "string", required: true },
    ],
    toDsl: (a) => `RedirectTo=${num(a.status, 302)}, ${str(a.url)}`,
    toHuman: (a) =>
      `redirect to \`${str(a.url, "(url)")}\` with HTTP ${num(a.status, 302)}`,
  },
  {
    name: "SetStatus",
    description: "Set the HTTP status of the response.",
    category: "routing",
    args: [
      { key: "status", label: "HTTP status", type: "number", required: true },
    ],
    toDsl: (a) => `SetStatus=${num(a.status)}`,
    toHuman: (a) => `set the response status to ${num(a.status)}`,
  },

  // -- Traffic -----------------------------------------------------------
  {
    name: "RateLimit",
    description:
      "Apply a token-bucket rate limit. replenishRate = tokens/window, burstCapacity = bucket size.",
    category: "traffic",
    args: [
      { key: "replenishRate", label: "Replenish rate", type: "number", required: true, default: 5 },
      {
        key: "window",
        label: "Window",
        type: "string",
        required: true,
        default: "1s",
        help: "Duration string, e.g. 1s, 1m, 1h",
      },
      { key: "burstCapacity", label: "Burst capacity", type: "number", required: true, default: 10 },
      {
        key: "requestedTokens",
        label: "Requested tokens",
        type: "number",
        default: 1,
      },
      {
        key: "partitionKey",
        label: "Partition key",
        type: "enum",
        options: ["OneUserPerSecond", "OneUserPerApi", "Default"],
        default: "Default",
      },
    ],
    toDsl: (a) =>
      `RateLimit=${num(a.replenishRate, 5)},${str(a.window, "1s")},${num(a.burstCapacity, 10)},${num(a.requestedTokens, 1)},${str(a.partitionKey, "Default")}`,
    toHuman: (a) =>
      `rate-limit to ${num(a.replenishRate, 5)} requests per ${str(a.window, "1s")} (burst ${num(a.burstCapacity, 10)}, partitioned by ${str(a.partitionKey, "Default")})`,
  },
  {
    name: "CircuitBreaker",
    description: "Wrap the route in a circuit breaker with an optional fallback URI.",
    category: "traffic",
    args: [
      { key: "name", label: "Breaker name", type: "string", required: true },
      {
        key: "fallbackUri",
        label: "Fallback URI",
        type: "string",
        help: "Optional, e.g. forward:/fallback",
      },
    ],
    toDsl: (a) => {
      const name = str(a.name);
      const fallback = str(a.fallbackUri);
      return fallback ? `CircuitBreaker=${name}, ${fallback}` : `CircuitBreaker=${name}`;
    },
    toHuman: (a) => {
      const name = str(a.name, "(breaker)");
      const fallback = str(a.fallbackUri);
      return fallback
        ? `wrap in circuit breaker \`${name}\` with fallback \`${fallback}\``
        : `wrap in circuit breaker \`${name}\``;
    },
  },
  {
    name: "Retry",
    description: "Retry failed requests up to N times for matching statuses.",
    category: "traffic",
    args: [
      { key: "retries", label: "Retries", type: "number", required: true, default: 3 },
      {
        key: "statuses",
        label: "Statuses",
        type: "string[]",
        placeholder: "BAD_GATEWAY",
      },
    ],
    toDsl: (a) => {
      const statuses = list(a.statuses);
      const base = `Retry=${num(a.retries, 3)}`;
      return statuses.length > 0 ? `${base},${statuses.join(",")}` : base;
    },
    toHuman: (a) => {
      const retries = num(a.retries, 3);
      const statuses = list(a.statuses);
      const base = `retry up to ${retries} time${retries === 1 ? "" : "s"}`;
      return statuses.length > 0
        ? `${base} on ${joinAnd(statuses.map((s) => `\`${s}\``))}`
        : base;
    },
  },
  {
    name: "LocalResponseCache",
    description: "Cache responses locally for a given duration and size.",
    category: "traffic",
    args: [
      { key: "timeToLive", label: "Time to live", type: "string", required: true, default: "3m" },
      { key: "size", label: "Size", type: "string", required: true, default: "1MB" },
    ],
    toDsl: (a) => `LocalResponseCache=${str(a.timeToLive, "3m")},${str(a.size, "1MB")}`,
    toHuman: (a) =>
      `cache responses for ${str(a.timeToLive, "3m")} (up to ${str(a.size, "1MB")})`,
  },
  {
    name: "RequestSize",
    description: "Reject requests whose body exceeds this size.",
    category: "traffic",
    args: [{ key: "max", label: "Max size", type: "string", required: true, placeholder: "5000000" }],
    toDsl: (a) => `RequestSize=${str(a.max)}`,
    toHuman: (a) => `reject requests larger than ${str(a.max, "(max)")} bytes`,
  },

  // -- Auth / SSO --------------------------------------------------------
  {
    name: "SsoLogin",
    description: "Redirect unauthenticated requests to the configured SSO provider.",
    category: "auth",
    args: [],
    toDsl: () => `SsoLogin`,
    toHuman: () => "require SSO login (redirect unauthenticated users)",
  },
  {
    name: "TokenRelay",
    description: "Forward the current OAuth2 access token downstream.",
    category: "auth",
    args: [],
    toDsl: () => `TokenRelay`,
    toHuman: () => "relay the OAuth2 access token downstream",
  },
  {
    name: "Roles",
    description: "Allow access only when the user has any of the listed roles.",
    category: "auth",
    args: [
      { key: "roles", label: "Required roles", type: "string[]", required: true },
    ],
    toDsl: (a) => `Roles=${list(a.roles).join(",")}`,
    toHuman: (a) => {
      const roles = list(a.roles);
      return roles.length > 0
        ? `require role ${joinAnd(roles.map((r) => `\`${r}\``))}`
        : "require role (none configured)";
    },
  },
  {
    name: "Scopes",
    description: "Allow access only when the token has any of the listed scopes.",
    category: "auth",
    args: [
      { key: "scopes", label: "Required scopes", type: "string[]", required: true },
    ],
    toDsl: (a) => `Scopes=${list(a.scopes).join(",")}`,
    toHuman: (a) => {
      const scopes = list(a.scopes);
      return scopes.length > 0
        ? `require scope ${joinAnd(scopes.map((s) => `\`${s}\``))}`
        : "require scope (none configured)";
    },
  },
  {
    name: "ClaimHeader",
    description: "Copy a JWT claim into a request header.",
    category: "auth",
    args: [
      { key: "claim", label: "Claim name", type: "string", required: true },
      { key: "header", label: "Header name", type: "string", required: true },
    ],
    toDsl: (a) => `ClaimHeader=${str(a.claim)},${str(a.header)}`,
    toHuman: (a) =>
      `copy JWT claim \`${str(a.claim, "(claim)")}\` into request header \`${str(a.header, "(header)")}\``,
  },
];

void kv;

export const FILTERS_BY_NAME: Record<string, FactorySpec> = Object.fromEntries(
  FILTERS.map((f) => [f.name, f]),
);
