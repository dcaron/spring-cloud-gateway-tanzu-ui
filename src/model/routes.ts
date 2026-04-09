export type HttpMethod =
  | "GET"
  | "POST"
  | "PUT"
  | "DELETE"
  | "PATCH"
  | "HEAD"
  | "OPTIONS";

export const HTTP_METHODS: HttpMethod[] = [
  "GET",
  "POST",
  "PUT",
  "DELETE",
  "PATCH",
  "HEAD",
  "OPTIONS",
];

/** One row in a route's predicates[] or filters[] array in the UI model. */
export interface FactoryInstance {
  /** Local-only UUID so Vue can track the instance as args mutate. Stripped on export. */
  id: string;
  /** Factory name, e.g. "Path" or "StripPrefix". Matches FactorySpec.name. */
  factory: string;
  /** Arg values keyed by ArgSpec.key. */
  args: Record<string, unknown>;
}

export type PredicateInstance = FactoryInstance;
export type FilterInstance = FactoryInstance;

export interface RouteMetadata {
  "connect-timeout"?: number;
  "response-timeout"?: number;
}

export interface Route {
  /** Local-only UUID. Stripped on export. */
  id: string;
  order?: number;
  uri?: string;
  /** Shorthand: emits a Path predicate + StripPrefix=1 on export. */
  path?: string;
  method?: HttpMethod[];
  predicates: PredicateInstance[];
  filters: FilterInstance[];
  metadata?: RouteMetadata;
  "sso-enabled"?: boolean;
  roles?: string[];
  scopes?: string[];
  "token-relay"?: boolean;
  tags?: string[];
  description?: string;
}

export interface RoutesDocument {
  routes: Route[];
}

export function newRoute(): Route {
  return {
    id: crypto.randomUUID(),
    predicates: [],
    filters: [],
  };
}

export function newFactoryInstance(
  factory: string,
  args: Record<string, unknown> = {},
): FactoryInstance {
  return { id: crypto.randomUUID(), factory, args };
}
