# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A Vue 3 + Vite + TypeScript SPA that provides a schema-driven form UI for editing the JSON that configures routes for **Spring Cloud Gateway on Tanzu Platform (v2.4)** — the JSON that ships via `cf bind-service -c '<json>'` or `POST /actuator/bound-apps/{guid}/routes`.

Currently offline-only: loads/saves drafts to `localStorage`, exports JSON. No backend. Designed so a live-actuator mode can be added later by implementing a second `GatewayAdapter`.

Upstream references used to build the catalogs:
- https://techdocs.broadcom.com/us/en/vmware-tanzu/spring/api-gateway/2-4/apigateway/developer.html
- https://techdocs.broadcom.com/us/en/vmware-tanzu/spring/api-gateway/2-3/apigateway/developer-predicates.html
- https://techdocs.broadcom.com/us/en/vmware-tanzu/spring/api-gateway/2-3/apigateway/developer-filters.html

## Commands

- `npm run dev` — Vite dev server at http://localhost:5173
- `npm test` — Vitest, single run (`npm run test:watch` for watch mode)
- `npm test -- tests/serialize.spec.ts` — run a single test file
- `npm test -- -t "canonical Tanzu docs example"` — run tests matching a name
- `npm run build` — `vue-tsc -b && vite build`. **This is the type-check.** There is no separate `lint` or `typecheck` script; always run `npm run build` before declaring work done.
- `npm run preview` — serve the built `dist/` to sanity-check production output

## Architecture

The important architectural idea is a **single source of truth + factory catalogs**:

1. **Typed model** (`src/model/routes.ts`) — `RoutesDocument` → `Route[]`. Each `Route` holds `predicates: FactoryInstance[]` and `filters: FactoryInstance[]`, where a `FactoryInstance` is `{ id, factory, args }`. The `id` is a local-only UUID for Vue tracking and is stripped on export.

2. **Factory catalogs** (`src/catalog/predicates.ts`, `src/catalog/filters.ts`) — one `FactorySpec` entry per SCG factory (Path, StripPrefix, RateLimit, …). Each spec declares its `args: ArgSpec[]` (typed: string / number / boolean / enum / string[] / keyValueList) and **two sibling functions**:
   - `toDsl(args)` — emits the exact gateway DSL string (e.g. `RateLimit=5,1s,10,1,OneUserPerSecond`).
   - `toHuman(args)` — emits a natural-language phrase. Predicates phrase a *condition* ("the path matches `/api/**`"); filters phrase an *action* in imperative form ("strip 1 leading path segment"). Backtick-wrap user-provided values; the UI renders those as `<code>` spans.

3. **Serializer** (`src/model/serialize.ts`) — walks the model, invokes each instance's `toDsl`, and produces `ExportedRoutesDocument`. Empty/undefined optional fields are *omitted* (not serialized as `null`).

3b. **Describer** (`src/model/describe.ts`) — walks the model, invokes each instance's `toHuman`, and produces either a running-prose sentence (`describeTerse`) or a grouped sections object (`describeStructured`). The `<RouteNarrative>` component renders both behind a Terse/Structured toggle.

4. **Pinia store** (`src/stores/routes.ts`) — the only place the model is mutated. Components call `store.addPredicate()` / `store.touch()` etc.; the store persists through the adapter on every change.

5. **Adapter layer** (`src/adapters/`) — `GatewayAdapter` is the interface (`load()` / `save()`); `LocalStorageAdapter` is the MVP impl. A future `ActuatorAdapter` should go here without touching UI or store contracts.

6. **Components** (`src/components/`) — the form UI is *generated* from the catalog, not hand-coded per factory. `FactoryForm.vue` walks a `FactorySpec.args` array and picks an input widget per `ArgSpec.type`. `FactoryPicker.vue` is the "+ Add predicate/filter" dropdown, grouped by `category`.

### The critical invariant

**Adding or changing a gateway predicate/filter is a one-file change: add or edit an entry in `src/catalog/predicates.ts` or `src/catalog/filters.ts`, plus a test case in `tests/catalog.spec.ts` (DSL) and coverage comes "for free" in `tests/describe.spec.ts` via the per-factory smoke test.** Do not add per-factory form components, per-factory branches in the serializer, per-factory branches in the describer, or per-factory store actions. If you find yourself wanting to, the abstraction is being violated. Keep `toDsl` and `toHuman` in sync: every factory must define both.

### Quirks inherited from the gateway schema

- `method` exports as a **comma-separated string** (`"GET,POST"`), not a JSON array. This matches the canonical docs example and is enforced by `tests/serialize.spec.ts`.
- Field names use kebab-case strings (`"sso-enabled"`, `"token-relay"`, `"connect-timeout"`) because the gateway expects them that way. They are quoted-key properties in TS.
- `Path=` shorthand on a route emits a Path predicate *plus* `StripPrefix=1` on the gateway side — this is a gateway behavior, not ours. Do not also auto-add a StripPrefix filter when the user fills in the `path` shorthand.

## Conventions

- **Template type assertions**: Vue's template compiler cannot parse inline `(arg as { foo: string }).foo` expressions. If you need a type narrowing in a template, expose a helper function from `<script setup>` (see `asString` / `asEnum` in `src/components/FactoryForm.vue`).
- **`vite.config.ts` imports from `vitest/config`**, not `vite` — this is the merged config type that accepts the `test:` block.
- **Tests use Vitest globals** (`describe` / `it` / `expect`) via `types: ["vitest/globals"]` in `tsconfig.json`. No per-file imports of the globals are needed.
- When adding a new filter/predicate, add a **canonical DSL example** to `tests/catalog.spec.ts` — that file is the spec for the serialization format.
- `tests/serialize.spec.ts` round-trips the exact route from the Tanzu docs page; treat it as a regression anchor. If you change the serializer, update this test deliberately, not casually.
