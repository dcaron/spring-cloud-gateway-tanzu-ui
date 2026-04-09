import { describe, expect, it } from "vitest";
import { PREDICATES, PREDICATES_BY_NAME } from "../src/catalog/predicates";
import { FILTERS, FILTERS_BY_NAME } from "../src/catalog/filters";

describe("predicate catalog", () => {
  it("has unique factory names", () => {
    const names = PREDICATES.map((p) => p.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("serializes canonical examples to expected DSL strings", () => {
    const cases: Array<[string, Record<string, unknown>, string]> = [
      ["Path", { patterns: ["/api/**"] }, "Path=/api/**"],
      [
        "Path",
        { patterns: ["/api/**"], matchTrailingSlash: false },
        "Path=/api/**,false",
      ],
      ["Method", { methods: ["GET", "POST"] }, "Method=GET,POST"],
      ["Host", { patterns: ["**.example.com"] }, "Host=**.example.com"],
      [
        "Header",
        { name: "X-Request-Id", regex: "\\d+" },
        "Header=X-Request-Id, \\d+",
      ],
      ["Header", { name: "Content-Type" }, "Header=Content-Type"],
      ["Cookie", { name: "session", regex: "abc.*" }, "Cookie=session, abc.*"],
      [
        "Query",
        { name: "baz", regex: "ba." },
        "Query=baz, ba.",
      ],
      ["Query", { name: "baz" }, "Query=baz"],
      ["After", { datetime: "2017-01-20T17:42:47.789-07:00[America/Denver]" },
        "After=2017-01-20T17:42:47.789-07:00[America/Denver]"],
      ["Before", { datetime: "2017-01-20T17:42:47.789-07:00[America/Denver]" },
        "Before=2017-01-20T17:42:47.789-07:00[America/Denver]"],
      ["Between", { from: "a", to: "b" }, "Between=a,b"],
      ["RemoteAddr", { sources: ["192.168.1.1/24"] }, "RemoteAddr=192.168.1.1/24"],
      ["Weight", { group: "group1", weight: 8 }, "Weight=group1, 8"],
    ];

    for (const [name, args, expected] of cases) {
      const spec = PREDICATES_BY_NAME[name];
      expect(spec, `predicate ${name} not found`).toBeDefined();
      expect(spec.toDsl(args), `${name}(${JSON.stringify(args)})`).toBe(expected);
    }
  });

  it("every predicate produces a non-empty string when given its sample args", () => {
    // Sanity check: each factory must produce *something* starting with its name.
    for (const p of PREDICATES) {
      const dsl = p.toDsl(sampleArgs(p.args));
      expect(dsl.startsWith(p.name)).toBe(true);
    }
  });
});

describe("filter catalog", () => {
  it("has unique factory names", () => {
    const names = FILTERS.map((f) => f.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("serializes canonical examples to expected DSL strings", () => {
    const cases: Array<[string, Record<string, unknown>, string]> = [
      ["StripPrefix", { parts: 1 }, "StripPrefix=1"],
      ["StripPrefix", { parts: 2 }, "StripPrefix=2"],
      ["PrefixPath", { prefix: "/v1" }, "PrefixPath=/v1"],
      ["SetPath", { template: "/{segment}" }, "SetPath=/{segment}"],
      [
        "RewritePath",
        { regex: "/red/(?<segment>.*)", replacement: "/$\\{segment}" },
        "RewritePath=/red/(?<segment>.*), /$\\{segment}",
      ],
      [
        "AddRequestHeader",
        { name: "X-Request-Foo", value: "Bar" },
        "AddRequestHeader=X-Request-Foo, Bar",
      ],
      [
        "AddResponseHeader",
        { name: "X-Response-Foo", value: "Bar" },
        "AddResponseHeader=X-Response-Foo, Bar",
      ],
      [
        "AddRequestParameter",
        { name: "foo", value: "bar" },
        "AddRequestParameter=foo, bar",
      ],
      [
        "SetRequestHeader",
        { name: "X-Req", value: "v2" },
        "SetRequestHeader=X-Req, v2",
      ],
      [
        "SetResponseHeader",
        { name: "X-Resp", value: "v2" },
        "SetResponseHeader=X-Resp, v2",
      ],
      [
        "RemoveRequestHeader",
        { name: "X-Request-Foo" },
        "RemoveRequestHeader=X-Request-Foo",
      ],
      [
        "RemoveResponseHeader",
        { name: "X-Response-Foo" },
        "RemoveResponseHeader=X-Response-Foo",
      ],
      ["SecureHeaders", {}, "SecureHeaders"],
      ["RedirectTo", { status: 302, url: "https://example.com" },
        "RedirectTo=302, https://example.com"],
      ["SetStatus", { status: 418 }, "SetStatus=418"],
      [
        "RateLimit",
        {
          replenishRate: 5,
          window: "1s",
          burstCapacity: 10,
          requestedTokens: 1,
          partitionKey: "OneUserPerSecond",
        },
        "RateLimit=5,1s,10,1,OneUserPerSecond",
      ],
      [
        "CircuitBreaker",
        { name: "myBreaker" },
        "CircuitBreaker=myBreaker",
      ],
      [
        "CircuitBreaker",
        { name: "myBreaker", fallbackUri: "forward:/fallback" },
        "CircuitBreaker=myBreaker, forward:/fallback",
      ],
      ["Retry", { retries: 3 }, "Retry=3"],
      [
        "Retry",
        { retries: 3, statuses: ["BAD_GATEWAY", "GATEWAY_TIMEOUT"] },
        "Retry=3,BAD_GATEWAY,GATEWAY_TIMEOUT",
      ],
      [
        "LocalResponseCache",
        { timeToLive: "3m", size: "1MB" },
        "LocalResponseCache=3m,1MB",
      ],
      ["RequestSize", { max: "5000000" }, "RequestSize=5000000"],
      ["SsoLogin", {}, "SsoLogin"],
      ["TokenRelay", {}, "TokenRelay"],
      ["Roles", { roles: ["ADMIN", "USER"] }, "Roles=ADMIN,USER"],
      ["Scopes", { scopes: ["read", "write"] }, "Scopes=read,write"],
      [
        "ClaimHeader",
        { claim: "sub", header: "X-User" },
        "ClaimHeader=sub,X-User",
      ],
    ];

    for (const [name, args, expected] of cases) {
      const spec = FILTERS_BY_NAME[name];
      expect(spec, `filter ${name} not found`).toBeDefined();
      expect(spec.toDsl(args), `${name}(${JSON.stringify(args)})`).toBe(expected);
    }
  });

  it("every filter produces a non-empty string starting with its name", () => {
    for (const f of FILTERS) {
      const dsl = f.toDsl(sampleArgs(f.args));
      expect(dsl.startsWith(f.name)).toBe(true);
    }
  });
});

/** Build a minimal-valid arg map for a factory — used for smoke coverage. */
function sampleArgs(args: readonly { key: string; type: string }[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const a of args) {
    switch (a.type) {
      case "string": out[a.key] = "sample"; break;
      case "number": out[a.key] = 1; break;
      case "boolean": out[a.key] = true; break;
      case "enum": out[a.key] = "Default"; break;
      case "string[]": out[a.key] = ["sample"]; break;
      case "keyValueList": out[a.key] = [{ key: "k", value: "v" }]; break;
    }
  }
  return out;
}
