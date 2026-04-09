import type { FactorySpec, KeyValueList } from "./types";

const str = (v: unknown, fallback = ""): string =>
  v === undefined || v === null ? fallback : String(v);

const list = (v: unknown): string[] =>
  Array.isArray(v) ? (v as unknown[]).map(String).filter((s) => s.length > 0) : [];

const kv = (v: unknown): KeyValueList =>
  Array.isArray(v) ? (v as KeyValueList) : [];

/** Join a list grammatically: ["a"] → "a", ["a","b"] → "a or b", ["a","b","c"] → "a, b, or c". */
const joinOr = (xs: string[]): string => {
  if (xs.length === 0) return "(none)";
  if (xs.length === 1) return xs[0];
  if (xs.length === 2) return `${xs[0]} or ${xs[1]}`;
  return `${xs.slice(0, -1).join(", ")}, or ${xs[xs.length - 1]}`;
};

/**
 * Commercial + open-source predicate factories for SCG on Tanzu (v2.4).
 * Sourced from:
 *   https://techdocs.broadcom.com/us/en/vmware-tanzu/spring/api-gateway/2-4/apigateway/developer-predicates.html
 */
export const PREDICATES: FactorySpec[] = [
  {
    name: "After",
    description: "Matches requests made after a ZonedDateTime.",
    category: "routing",
    args: [
      {
        key: "datetime",
        label: "Datetime (ISO)",
        type: "string",
        required: true,
        placeholder: "2017-01-20T17:42:47.789-07:00[America/Denver]",
      },
    ],
    toDsl: (a) => `After=${str(a.datetime)}`,
    toHuman: (a) => `the request arrives after ${str(a.datetime, "(datetime)")}`,
  },
  {
    name: "Before",
    description: "Matches requests made before a ZonedDateTime.",
    category: "routing",
    args: [
      {
        key: "datetime",
        label: "Datetime (ISO)",
        type: "string",
        required: true,
        placeholder: "2017-01-20T17:42:47.789-07:00[America/Denver]",
      },
    ],
    toDsl: (a) => `Before=${str(a.datetime)}`,
    toHuman: (a) => `the request arrives before ${str(a.datetime, "(datetime)")}`,
  },
  {
    name: "Between",
    description: "Matches requests made between two ZonedDateTimes.",
    category: "routing",
    args: [
      { key: "from", label: "From", type: "string", required: true },
      { key: "to", label: "To", type: "string", required: true },
    ],
    toDsl: (a) => `Between=${str(a.from)},${str(a.to)}`,
    toHuman: (a) =>
      `the request arrives between ${str(a.from, "(from)")} and ${str(a.to, "(to)")}`,
  },
  {
    name: "Cookie",
    description: "Matches requests with a cookie whose value matches a regex.",
    category: "header",
    args: [
      { key: "name", label: "Cookie name", type: "string", required: true },
      {
        key: "regex",
        label: "Value regex",
        type: "string",
        required: true,
        placeholder: "ch.p",
      },
    ],
    toDsl: (a) => `Cookie=${str(a.name)}, ${str(a.regex)}`,
    toHuman: (a) =>
      `the ${str(a.name, "(cookie)")} cookie matches \`${str(a.regex, ".*")}\``,
  },
  {
    name: "Header",
    description: "Matches requests with a header whose value matches a regex.",
    category: "header",
    args: [
      { key: "name", label: "Header name", type: "string", required: true },
      {
        key: "regex",
        label: "Value regex",
        type: "string",
        placeholder: "\\d+",
      },
    ],
    toDsl: (a) => {
      const name = str(a.name);
      const regex = str(a.regex);
      return regex ? `Header=${name}, ${regex}` : `Header=${name}`;
    },
    toHuman: (a) => {
      const name = str(a.name, "(header)");
      const regex = str(a.regex);
      return regex
        ? `the \`${name}\` header matches \`${regex}\``
        : `the \`${name}\` header is present`;
    },
  },
  {
    name: "Host",
    description: "Matches requests whose Host header matches Ant-style patterns.",
    category: "routing",
    args: [
      {
        key: "patterns",
        label: "Host patterns",
        type: "string[]",
        required: true,
        placeholder: "**.example.com",
      },
    ],
    toDsl: (a) => `Host=${list(a.patterns).join(",")}`,
    toHuman: (a) => {
      const patterns = list(a.patterns);
      return patterns.length > 0
        ? `the host matches ${joinOr(patterns.map((p) => `\`${p}\``))}`
        : "the host matches (any)";
    },
  },
  {
    name: "Method",
    description: "Matches requests with one of the given HTTP methods.",
    category: "routing",
    args: [
      {
        key: "methods",
        label: "HTTP methods",
        type: "string[]",
        required: true,
        placeholder: "GET",
      },
    ],
    toDsl: (a) => `Method=${list(a.methods).join(",")}`,
    toHuman: (a) => {
      const methods = list(a.methods);
      return methods.length > 0
        ? `the HTTP method is ${joinOr(methods)}`
        : "the HTTP method is (any)";
    },
  },
  {
    name: "Path",
    description: "Matches requests whose path matches Ant-style patterns.",
    category: "path",
    args: [
      {
        key: "patterns",
        label: "Path patterns",
        type: "string[]",
        required: true,
        placeholder: "/api/**",
      },
      {
        key: "matchTrailingSlash",
        label: "Match trailing slash",
        type: "boolean",
        default: true,
      },
    ],
    toDsl: (a) => {
      const patterns = list(a.patterns).join(",");
      return a.matchTrailingSlash === false
        ? `Path=${patterns},false`
        : `Path=${patterns}`;
    },
    toHuman: (a) => {
      const patterns = list(a.patterns);
      const trailing =
        a.matchTrailingSlash === false ? " (exact, no trailing slash)" : "";
      return patterns.length > 0
        ? `the path matches ${joinOr(patterns.map((p) => `\`${p}\``))}${trailing}`
        : "the path matches (any)";
    },
  },
  {
    name: "Query",
    description: "Matches requests with a query parameter (optionally matching a regex).",
    category: "routing",
    args: [
      { key: "name", label: "Param name", type: "string", required: true },
      {
        key: "regex",
        label: "Value regex (optional)",
        type: "string",
      },
    ],
    toDsl: (a) => {
      const name = str(a.name);
      const regex = str(a.regex);
      return regex ? `Query=${name}, ${regex}` : `Query=${name}`;
    },
    toHuman: (a) => {
      const name = str(a.name, "(param)");
      const regex = str(a.regex);
      return regex
        ? `the \`${name}\` query param matches \`${regex}\``
        : `the \`${name}\` query param is present`;
    },
  },
  {
    name: "RemoteAddr",
    description: "Matches requests whose remote address is in one of the given CIDRs.",
    category: "routing",
    args: [
      {
        key: "sources",
        label: "CIDR blocks",
        type: "string[]",
        required: true,
        placeholder: "192.168.1.1/24",
      },
    ],
    toDsl: (a) => `RemoteAddr=${list(a.sources).join(",")}`,
    toHuman: (a) => {
      const sources = list(a.sources);
      return sources.length > 0
        ? `the client IP is in ${joinOr(sources.map((s) => `\`${s}\``))}`
        : "the client IP is in (any)";
    },
  },
  {
    name: "Weight",
    description: "Splits traffic between routes in a named group by weight.",
    category: "traffic",
    args: [
      { key: "group", label: "Group name", type: "string", required: true },
      { key: "weight", label: "Weight", type: "number", required: true },
    ],
    toDsl: (a) => `Weight=${str(a.group)}, ${str(a.weight)}`,
    toHuman: (a) =>
      `the traffic split in group \`${str(a.group, "(group)")}\` assigns weight ${str(a.weight, "0")} to this route`,
  },
];

void kv;

export const PREDICATES_BY_NAME: Record<string, FactorySpec> = Object.fromEntries(
  PREDICATES.map((p) => [p.name, p]),
);
