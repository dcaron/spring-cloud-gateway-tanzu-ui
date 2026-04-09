# scg-ui

A web GUI for authoring the JSON that configures routes for **[Spring Cloud Gateway on Tanzu Platform](https://techdocs.broadcom.com/us/en/vmware-tanzu/spring/api-gateway/2-4/apigateway/developer.html)** (v2.4, the Cloud Foundry variant).

Instead of hand-writing route JSON like this:

```json
{
  "routes": [
    {
      "order": 1,
      "path": "/cook/**",
      "method": "GET,POST",
      "uri": "lb://internal-service",
      "predicates": ["Header=X-Request-Id, \\d+"],
      "filters": ["StripPrefix=1"],
      "metadata": { "connect-timeout": 300, "response-timeout": 500 },
      "sso-enabled": true,
      "roles": ["ADMIN"],
      "scopes": ["my-resource.read"],
      "token-relay": true,
      "tags": ["Clothing", "Kids"]
    }
  ]
}
```

…you pick predicates and filters from typed dropdowns, fill in the fields they need, and get the JSON generated for you alongside a plain-English description of what the route actually does. When you're happy, copy the JSON and paste it into `cf bind-service -c` or `POST` it to the gateway's `/actuator/bound-apps/{guid}/routes` endpoint.

![scg-ui screenshot](./docs/screenshot.png)

## Features

- **Schema-driven forms** for all 11 commercial predicates (`Path`, `Header`, `Host`, `Method`, `Cookie`, `Query`, `RemoteAddr`, `Weight`, `After`, `Before`, `Between`) and the most common filters (`AddRequestHeader`, `StripPrefix`, `RewritePath`, `RateLimit`, `CircuitBreaker`, `Retry`, `LocalResponseCache`, `TokenRelay`, `SsoLogin`, `Roles`, `Scopes`, and more).
- **Live JSON preview** with Copy, Download, and "Copy `cf bind-service` command" buttons.
- **Plain-English narrative** of each route with a Terse / Structured toggle — useful for reviewing a route without parsing DSL strings in your head.
- **Drafts persist to `localStorage`** — close the tab, come back later, your routes are still there.
- **Offline-first**: no backend, no auth, no network calls. Ships as static files.

## Quick start

```bash
npm install
npm run dev        # Vite dev server on http://localhost:5173
```

Other scripts:

| Command                                   | What it does                                        |
| ----------------------------------------- | --------------------------------------------------- |
| `npm test`                                | Run the Vitest suite once                           |
| `npm run test:watch`                      | Vitest in watch mode                                |
| `npm test -- tests/serialize.spec.ts`     | Run a single test file                              |
| `npm test -- -t "canonical"`              | Run tests matching a name                           |
| `npm run build`                           | Production build to `dist/` (also type-checks)      |
| `npm run preview`                         | Serve the built `dist/` locally                     |

There is no separate `lint` or `typecheck` script — `npm run build` runs `vue-tsc` and is the type-check.

## Using the output with a real gateway

1. Build your routes in the UI.
2. Click **Copy** on the JSON preview panel.
3. Apply them with either of the gateway's two accepted workflows:

   **Via `cf bind-service`** (causes a rebind):
   ```bash
   cf bind-service <app> <gateway-service> -c '<paste-json-here>'
   ```

   **Via the actuator endpoint** (no rebind, updates live):
   ```bash
   curl -u <user>:<pass> -H "Content-Type: application/json" \
     -d @routes.json \
     https://<gateway-host>/actuator/bound-apps/<app-guid>/routes
   ```

Refer to the [Tanzu docs](https://techdocs.broadcom.com/us/en/vmware-tanzu/spring/api-gateway/2-4/apigateway/developer.html) for the authoritative description of each workflow.

## Architecture in one paragraph

A typed `RoutesDocument` is the single source of truth. Two factory catalogs — `src/catalog/predicates.ts` and `src/catalog/filters.ts` — hold one entry per SCG predicate/filter, each declaring its typed argument list and two sibling functions: `toDsl(args)` (emits the gateway DSL string) and `toHuman(args)` (emits the natural-language phrase). The form UI is generated from the catalog — no per-factory components. The JSON exporter (`src/model/serialize.ts`) and the narrative describer (`src/model/describe.ts`) both walk the model and delegate per-factory rendering to those two functions. Pinia holds the store; a `GatewayAdapter` interface wraps persistence (currently `LocalStorageAdapter`; a future `ActuatorAdapter` can talk to a live gateway without touching the UI).

See [CLAUDE.md](./CLAUDE.md) for a deeper tour.

## Adding a new predicate or filter

It's one file change plus one test case. Add an entry like this to `src/catalog/filters.ts`:

```ts
{
  name: "MyFilter",
  description: "What it does, one line.",
  category: "header",
  args: [
    { key: "value", label: "Value", type: "string", required: true },
  ],
  toDsl:   (a) => `MyFilter=${a.value}`,
  toHuman: (a) => `do the thing with \`${a.value}\``,
},
```

Add a canonical example to `tests/catalog.spec.ts`. Done — the form UI, JSON serializer, and plain-English describer all pick it up automatically.

## Scope

**In scope (MVP, shipped):**
- Authoring and exporting route JSON for SCG on Tanzu Platform (v2.4, CF variant)
- All 11 predicates, 25 of the most-used filters
- Terse and structured plain-English narrative
- LocalStorage persistence

**Out of scope (for now):**
- Importing existing JSON back into the model *(planned — requires a reverse parser per factory DSL)*
- Live connection to a running gateway *(the adapter interface exists; implementation does not)*
- The remaining ~20 less-common filters *(catalog has the hook; they just need entries)*
- The [Spring Cloud Gateway for Kubernetes](https://techdocs.broadcom.com/us/en/vmware-tanzu/spring/spring-cloud-gateway-for-kubernetes/) CRD variant — different schema entirely
- OpenAPI-to-routes conversion — SCG has this on the server side

## Tech stack

Vue 3 · Vite · TypeScript · Pinia · Vitest
