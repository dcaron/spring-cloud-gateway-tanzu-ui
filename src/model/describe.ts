import { FILTERS_BY_NAME } from "../catalog/filters";
import { PREDICATES_BY_NAME } from "../catalog/predicates";
import type { FactorySpec } from "../catalog/types";
import type { Route } from "./routes";

/**
 * Render a Route into natural language for display in the UI. Two views:
 *
 *   - describeTerse:     one or a few running sentences, good for a header.
 *   - describeStructured: a bucketed object the UI can render as labeled
 *                        sections. The same data as terse but without the
 *                        grammar gymnastics.
 *
 * Both implementations delegate per-factory phrasing to FactorySpec.toHuman,
 * so adding a new predicate/filter is a one-file catalog change (same
 * invariant as the DSL serializer).
 */

// ---------------------------------------------------------------------------
// Terse (running prose)
// ---------------------------------------------------------------------------

export function describeTerse(route: Route): string {
  const whenClauses = whenPhrases(route);
  const destination = route.uri ? `forward to \`${route.uri}\`` : "route it";
  const sentences: string[] = [];

  if (whenClauses.length > 0) {
    sentences.push(`When ${joinAnd(whenClauses)}, ${destination}.`);
  } else {
    sentences.push(`For every request, ${destination}.`);
  }

  const filterPhrases = route.filters
    .map((f) => callFactory(FILTERS_BY_NAME[f.factory], f.args))
    .filter((s) => s.length > 0);
  if (filterPhrases.length > 0) {
    sentences.push(`Along the way: ${filterPhrases.join("; ")}.`);
  }

  const auth = authPhrases(route);
  if (auth.length > 0) {
    sentences.push(`Access ${joinAndSemi(auth)}.`);
  }

  const timeout = timeoutPhrase(route);
  if (timeout) sentences.push(`${timeout}.`);

  if (route.tags && route.tags.length > 0) {
    sentences.push(`Tagged ${joinAnd(route.tags.map((t) => `\`${t}\``))}.`);
  }

  if (route.description && route.description.trim().length > 0) {
    sentences.push(`Notes: ${route.description.trim()}`);
  }

  return sentences.join(" ");
}

// ---------------------------------------------------------------------------
// Structured (sections)
// ---------------------------------------------------------------------------

export interface StructuredSection {
  title: string;
  items: string[];
}

export interface StructuredDescription {
  sections: StructuredSection[];
}

export function describeStructured(route: Route): StructuredDescription {
  const sections: StructuredSection[] = [];

  const when = whenPhrases(route);
  if (when.length > 0) {
    sections.push({ title: "When", items: when });
  } else {
    sections.push({ title: "When", items: ["every request"] });
  }

  if (route.uri) {
    sections.push({ title: "Forward to", items: [`\`${route.uri}\``] });
  }

  // Group filters by category so the structured view is scannable on routes
  // with many filters. Categories with no filters are omitted.
  const filtersByCategory = new Map<string, string[]>();
  for (const inst of route.filters) {
    const spec = FILTERS_BY_NAME[inst.factory];
    if (!spec) continue;
    const phrase = callFactory(spec, inst.args);
    if (!phrase) continue;
    const title = categoryTitle(spec.category);
    if (!filtersByCategory.has(title)) filtersByCategory.set(title, []);
    filtersByCategory.get(title)!.push(phrase);
  }
  // Emit in a stable order so the UI doesn't shuffle on re-renders.
  for (const title of CATEGORY_ORDER) {
    const items = filtersByCategory.get(title);
    if (items && items.length > 0) sections.push({ title, items });
    filtersByCategory.delete(title);
  }
  // Any categories we didn't explicitly order (shouldn't happen, but safe).
  for (const [title, items] of filtersByCategory) {
    if (items.length > 0) sections.push({ title, items });
  }

  const auth = authPhrases(route);
  if (auth.length > 0) {
    sections.push({ title: "Access", items: auth });
  }

  const timeoutItems = timeoutItems_(route);
  if (timeoutItems.length > 0) {
    sections.push({ title: "Timeouts", items: timeoutItems });
  }

  if (route.tags && route.tags.length > 0) {
    sections.push({ title: "Tags", items: route.tags });
  }

  if (route.description && route.description.trim().length > 0) {
    sections.push({ title: "Notes", items: [route.description.trim()] });
  }

  return { sections };
}

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

/** Predicate + route-level shorthand clauses, in a stable order. */
function whenPhrases(route: Route): string[] {
  const out: string[] = [];

  if (route.path && route.path.length > 0) {
    out.push(`the path matches \`${route.path}\``);
  }

  if (route.method && route.method.length > 0) {
    out.push(`the HTTP method is ${joinOr(route.method)}`);
  }

  for (const inst of route.predicates) {
    const spec = PREDICATES_BY_NAME[inst.factory];
    const phrase = callFactory(spec, inst.args);
    if (phrase) out.push(phrase);
  }

  return out;
}

function authPhrases(route: Route): string[] {
  const out: string[] = [];

  if (route["sso-enabled"]) out.push("requires SSO login");
  if (route.roles && route.roles.length > 0) {
    out.push(`requires role ${joinAnd(route.roles.map((r) => `\`${r}\``))}`);
  }
  if (route.scopes && route.scopes.length > 0) {
    out.push(`requires scope ${joinAnd(route.scopes.map((s) => `\`${s}\``))}`);
  }
  if (route["token-relay"]) out.push("relays the OAuth2 token downstream");

  return out;
}

function timeoutPhrase(route: Route): string | null {
  const m = route.metadata;
  if (!m) return null;
  const parts: string[] = [];
  if (m["connect-timeout"] !== undefined) {
    parts.push(`connect ${m["connect-timeout"]} ms`);
  }
  if (m["response-timeout"] !== undefined) {
    parts.push(`response ${m["response-timeout"]} ms`);
  }
  return parts.length > 0 ? `Timeouts: ${parts.join(", ")}` : null;
}

function timeoutItems_(route: Route): string[] {
  const m = route.metadata;
  if (!m) return [];
  const items: string[] = [];
  if (m["connect-timeout"] !== undefined) {
    items.push(`connect: ${m["connect-timeout"]} ms`);
  }
  if (m["response-timeout"] !== undefined) {
    items.push(`response: ${m["response-timeout"]} ms`);
  }
  return items;
}

function callFactory(
  spec: FactorySpec | undefined,
  args: Record<string, unknown>,
): string {
  if (!spec) return "";
  try {
    return spec.toHuman(args);
  } catch {
    return "";
  }
}

function categoryTitle(category: string): string {
  switch (category) {
    case "path": return "Request transforms";
    case "header": return "Headers";
    case "routing": return "Response";
    case "traffic": return "Policies";
    case "auth": return "Access";
    case "body": return "Body transforms";
    default: return "Other";
  }
}

const CATEGORY_ORDER: string[] = [
  "Request transforms",
  "Headers",
  "Body transforms",
  "Policies",
  "Response",
  "Access",
  "Other",
];

/** "a" | "a and b" | "a, b, and c" */
function joinAnd(xs: string[]): string {
  if (xs.length === 0) return "";
  if (xs.length === 1) return xs[0];
  if (xs.length === 2) return `${xs[0]} and ${xs[1]}`;
  return `${xs.slice(0, -1).join(", ")}, and ${xs[xs.length - 1]}`;
}

/** "a" | "a or b" | "a, b, or c" */
function joinOr(xs: string[]): string {
  if (xs.length === 0) return "";
  if (xs.length === 1) return xs[0];
  if (xs.length === 2) return `${xs[0]} or ${xs[1]}`;
  return `${xs.slice(0, -1).join(", ")}, or ${xs[xs.length - 1]}`;
}

/** Like joinAnd but uses semicolons between items (for sub-phrases that
 *  already contain their own commas). */
function joinAndSemi(xs: string[]): string {
  if (xs.length === 0) return "";
  if (xs.length === 1) return xs[0];
  return xs.join("; ");
}
