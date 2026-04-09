import { describe, expect, it } from "vitest";
import { toExport } from "../src/model/serialize";
import type { RoutesDocument } from "../src/model/routes";
import { newFactoryInstance, newRoute } from "../src/model/routes";

describe("serialize", () => {
  it("matches the canonical Tanzu docs example", () => {
    const route = newRoute();
    route.order = 1;
    route.path = "/cook/**";
    route.method = ["GET", "POST"];
    route.uri = "lb://internal-service";
    route.predicates = [
      newFactoryInstance("Header", { name: "X-Request-Id", regex: "\\d+" }),
    ];
    route.filters = [newFactoryInstance("StripPrefix", { parts: 1 })];
    route.metadata = { "connect-timeout": 300, "response-timeout": 500 };
    route["sso-enabled"] = true;
    route.roles = ["ADMIN"];
    route.scopes = ["my-resource.read"];
    route["token-relay"] = true;
    route.tags = ["Clothing", "Kids"];

    const doc: RoutesDocument = { routes: [route] };

    expect(toExport(doc)).toEqual({
      routes: [
        {
          order: 1,
          path: "/cook/**",
          method: "GET,POST",
          uri: "lb://internal-service",
          predicates: ["Header=X-Request-Id, \\d+"],
          filters: ["StripPrefix=1"],
          metadata: { "connect-timeout": 300, "response-timeout": 500 },
          "sso-enabled": true,
          roles: ["ADMIN"],
          scopes: ["my-resource.read"],
          "token-relay": true,
          tags: ["Clothing", "Kids"],
        },
      ],
    });
  });

  it("omits empty / undefined optional fields", () => {
    const route = newRoute();
    route.uri = "lb://svc";
    route.predicates = [newFactoryInstance("Path", { patterns: ["/api/**"] })];

    const exported = toExport({ routes: [route] });
    expect(exported.routes[0]).toEqual({
      uri: "lb://svc",
      predicates: ["Path=/api/**"],
    });
    // Verify absence of undefined keys.
    expect("order" in exported.routes[0]).toBe(false);
    expect("metadata" in exported.routes[0]).toBe(false);
    expect("filters" in exported.routes[0]).toBe(false);
    expect("sso-enabled" in exported.routes[0]).toBe(false);
  });

  it("round-trips a simple API route", () => {
    const route = newRoute();
    route.uri = "lb://internal";
    route.predicates = [newFactoryInstance("Path", { patterns: ["/api/**"] })];
    route.filters = [
      newFactoryInstance("AddRequestHeader", {
        name: "X-Forwarded-User",
        value: "gateway",
      }),
      newFactoryInstance("LocalResponseCache", {
        timeToLive: "3m",
        size: "1MB",
      }),
    ];

    const exported = toExport({ routes: [route] });
    expect(exported.routes[0].predicates).toEqual(["Path=/api/**"]);
    expect(exported.routes[0].filters).toEqual([
      "AddRequestHeader=X-Forwarded-User, gateway",
      "LocalResponseCache=3m,1MB",
    ]);
  });

  it("strips local-only id fields from export", () => {
    const route = newRoute();
    route.uri = "lb://svc";
    route.predicates = [newFactoryInstance("Path", { patterns: ["/api/**"] })];

    const exported = toExport({ routes: [route] });
    // The exported shape is typed to disallow `id`, but extra paranoia:
    expect(JSON.stringify(exported)).not.toContain(route.id);
  });

  it("throws on unknown factory names", () => {
    const route = newRoute();
    route.predicates = [newFactoryInstance("Nonsense", {})];
    expect(() => toExport({ routes: [route] })).toThrow(/Unknown predicate/);
  });
});
