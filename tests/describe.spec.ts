import { describe, expect, it } from "vitest";
import { describeStructured, describeTerse } from "../src/model/describe";
import { FILTERS } from "../src/catalog/filters";
import { PREDICATES } from "../src/catalog/predicates";
import { newFactoryInstance, newRoute } from "../src/model/routes";
import type { FactorySpec } from "../src/catalog/types";

describe("describe — canonical Tanzu docs example", () => {
  const route = (() => {
    const r = newRoute();
    r.order = 1;
    r.path = "/cook/**";
    r.method = ["GET", "POST"];
    r.uri = "lb://internal-service";
    r.predicates = [
      newFactoryInstance("Header", { name: "X-Request-Id", regex: "\\d+" }),
    ];
    r.filters = [newFactoryInstance("StripPrefix", { parts: 1 })];
    r.metadata = { "connect-timeout": 300, "response-timeout": 500 };
    r["sso-enabled"] = true;
    r.roles = ["ADMIN"];
    r.scopes = ["my-resource.read"];
    r["token-relay"] = true;
    r.tags = ["Clothing", "Kids"];
    return r;
  })();

  it("terse: mentions every load-bearing field", () => {
    const text = describeTerse(route);
    // Anchor on key phrases rather than pinning whitespace/punctuation byte-exact.
    expect(text).toContain("the path matches `/cook/**`");
    expect(text).toContain("the HTTP method is GET or POST");
    expect(text).toContain("the `X-Request-Id` header matches `\\d+`");
    expect(text).toContain("forward to `lb://internal-service`");
    expect(text).toContain("strip 1 leading path segment");
    expect(text).toContain("requires SSO login");
    expect(text).toContain("`ADMIN`");
    expect(text).toContain("`my-resource.read`");
    expect(text).toContain("relays the OAuth2 token downstream");
    expect(text).toContain("connect 300 ms");
    expect(text).toContain("response 500 ms");
    expect(text).toContain("`Clothing`");
    expect(text).toContain("`Kids`");
  });

  it("terse: opens with 'When ... , forward to ...'", () => {
    const text = describeTerse(route);
    expect(text.startsWith("When ")).toBe(true);
    // "forward to `lb://internal-service`." should land in the first sentence.
    const firstSentenceEnd = text.indexOf(".");
    const firstSentence = text.slice(0, firstSentenceEnd);
    expect(firstSentence).toContain("forward to `lb://internal-service`");
  });

  it("structured: emits the expected section titles in order", () => {
    const struct = describeStructured(route);
    const titles = struct.sections.map((s) => s.title);
    expect(titles).toEqual([
      "When",
      "Forward to",
      "Request transforms",
      "Access",
      "Timeouts",
      "Tags",
    ]);
  });

  it("structured: section items match", () => {
    const struct = describeStructured(route);
    const byTitle = Object.fromEntries(
      struct.sections.map((s) => [s.title, s.items] as const),
    );

    expect(byTitle["When"]).toEqual([
      "the path matches `/cook/**`",
      "the HTTP method is GET or POST",
      "the `X-Request-Id` header matches `\\d+`",
    ]);
    expect(byTitle["Forward to"]).toEqual(["`lb://internal-service`"]);
    expect(byTitle["Request transforms"]).toEqual(["strip 1 leading path segment"]);
    expect(byTitle["Access"]).toEqual([
      "requires SSO login",
      "requires role `ADMIN`",
      "requires scope `my-resource.read`",
      "relays the OAuth2 token downstream",
    ]);
    expect(byTitle["Timeouts"]).toEqual([
      "connect: 300 ms",
      "response: 500 ms",
    ]);
    expect(byTitle["Tags"]).toEqual(["Clothing", "Kids"]);
  });
});

describe("describe — empty route", () => {
  it("terse: handles a blank route gracefully", () => {
    const text = describeTerse(newRoute());
    expect(text).toContain("every request");
  });

  it("structured: includes a 'When' section even when empty", () => {
    const struct = describeStructured(newRoute());
    expect(struct.sections[0]).toEqual({
      title: "When",
      items: ["every request"],
    });
  });
});

describe("describe — catalog coverage", () => {
  it("every predicate has a non-empty toHuman", () => {
    for (const p of PREDICATES) {
      const out = p.toHuman(sampleArgs(p));
      expect(out.length, `predicate ${p.name}`).toBeGreaterThan(0);
    }
  });

  it("every filter has a non-empty toHuman", () => {
    for (const f of FILTERS) {
      const out = f.toHuman(sampleArgs(f));
      expect(out.length, `filter ${f.name}`).toBeGreaterThan(0);
    }
  });
});

/** Minimal arg map that satisfies every declared argument type. */
function sampleArgs(spec: FactorySpec): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const a of spec.args) {
    switch (a.type) {
      case "string": out[a.key] = "sample"; break;
      case "number": out[a.key] = 1; break;
      case "boolean": out[a.key] = true; break;
      case "enum": out[a.key] = a.options[0]; break;
      case "string[]": out[a.key] = ["sample"]; break;
      case "keyValueList": out[a.key] = [{ key: "k", value: "v" }]; break;
    }
  }
  return out;
}
