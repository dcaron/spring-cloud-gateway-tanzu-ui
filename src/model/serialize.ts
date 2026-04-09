import { FILTERS_BY_NAME } from "../catalog/filters";
import { PREDICATES_BY_NAME } from "../catalog/predicates";
import type { Route, RoutesDocument } from "./routes";

/**
 * Exportable route shape — matches the JSON format expected by SCG on Tanzu
 * at `cf bind-service -c` and at the actuator `/bound-apps/{guid}/routes`
 * endpoint.
 *
 * Notes on quirks, all inherited from the gateway schema:
 *   - `method` is a comma-separated *string*, not an array, to match the
 *     canonical docs example.
 *   - Predicates and filters are serialized as DSL strings via each
 *     factory's `toDsl`.
 *   - Missing/empty optional fields are omitted entirely rather than
 *     serialized as null or [] — the gateway tolerates both but the docs
 *     examples omit them.
 */
export interface ExportedRoute {
  order?: number;
  uri?: string;
  path?: string;
  method?: string;
  predicates?: string[];
  filters?: string[];
  metadata?: { "connect-timeout"?: number; "response-timeout"?: number };
  "sso-enabled"?: boolean;
  roles?: string[];
  scopes?: string[];
  "token-relay"?: boolean;
  tags?: string[];
  description?: string;
}

export interface ExportedRoutesDocument {
  routes: ExportedRoute[];
}

/** Serialize the UI model to the on-wire JSON shape. */
export function toExport(doc: RoutesDocument): ExportedRoutesDocument {
  return { routes: doc.routes.map(serializeRoute) };
}

/** Convenience: serialize + stringify with pretty indentation. */
export function toExportString(doc: RoutesDocument, indent = 2): string {
  return JSON.stringify(toExport(doc), null, indent);
}

function serializeRoute(r: Route): ExportedRoute {
  const out: ExportedRoute = {};

  if (r.order !== undefined) out.order = r.order;
  if (nonEmpty(r.path)) out.path = r.path;
  if (r.method && r.method.length > 0) out.method = r.method.join(",");
  if (nonEmpty(r.uri)) out.uri = r.uri;

  const preds = r.predicates
    .map((p) => {
      const spec = PREDICATES_BY_NAME[p.factory];
      if (!spec) {
        throw new Error(`Unknown predicate factory: ${p.factory}`);
      }
      return spec.toDsl(p.args);
    })
    .filter((s) => s.length > 0);
  if (preds.length > 0) out.predicates = preds;

  const filts = r.filters
    .map((f) => {
      const spec = FILTERS_BY_NAME[f.factory];
      if (!spec) {
        throw new Error(`Unknown filter factory: ${f.factory}`);
      }
      return spec.toDsl(f.args);
    })
    .filter((s) => s.length > 0);
  if (filts.length > 0) out.filters = filts;

  const meta = compactMetadata(r.metadata);
  if (meta) out.metadata = meta;

  if (r["sso-enabled"] !== undefined) out["sso-enabled"] = r["sso-enabled"];
  if (r.roles && r.roles.length > 0) out.roles = r.roles;
  if (r.scopes && r.scopes.length > 0) out.scopes = r.scopes;
  if (r["token-relay"] !== undefined) out["token-relay"] = r["token-relay"];
  if (r.tags && r.tags.length > 0) out.tags = r.tags;
  if (nonEmpty(r.description)) out.description = r.description;

  return out;
}

function compactMetadata(
  m: Route["metadata"],
): ExportedRoute["metadata"] | undefined {
  if (!m) return undefined;
  const out: NonNullable<ExportedRoute["metadata"]> = {};
  if (m["connect-timeout"] !== undefined)
    out["connect-timeout"] = m["connect-timeout"];
  if (m["response-timeout"] !== undefined)
    out["response-timeout"] = m["response-timeout"];
  return Object.keys(out).length > 0 ? out : undefined;
}

function nonEmpty(s: string | undefined): s is string {
  return s !== undefined && s.length > 0;
}
