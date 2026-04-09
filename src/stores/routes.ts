import { defineStore } from "pinia";
import { LocalStorageAdapter } from "../adapters/LocalStorageAdapter";
import { FILTERS_BY_NAME } from "../catalog/filters";
import { PREDICATES_BY_NAME } from "../catalog/predicates";
import {
  newFactoryInstance,
  newRoute,
  type FactoryInstance,
  type Route,
  type RoutesDocument,
} from "../model/routes";
import { toExportString } from "../model/serialize";

const adapter = new LocalStorageAdapter();

interface State {
  doc: RoutesDocument;
  selectedRouteId: string | null;
  ready: boolean;
}

export const useRoutesStore = defineStore("routes", {
  state: (): State => ({
    doc: { routes: [] },
    selectedRouteId: null,
    ready: false,
  }),

  getters: {
    selectedRoute(state): Route | null {
      return (
        state.doc.routes.find((r) => r.id === state.selectedRouteId) ?? null
      );
    },
    jsonPreview(state): string {
      try {
        return toExportString(state.doc);
      } catch (e) {
        return `// error: ${(e as Error).message}`;
      }
    },
  },

  actions: {
    async init(): Promise<void> {
      this.doc = await adapter.load();
      if (this.doc.routes.length > 0) {
        this.selectedRouteId = this.doc.routes[0].id;
      }
      this.ready = true;
    },

    async persist(): Promise<void> {
      await adapter.save(this.doc);
    },

    addRoute(): Route {
      const r = newRoute();
      r.uri = "lb://service-name";
      this.doc.routes.push(r);
      this.selectedRouteId = r.id;
      void this.persist();
      return r;
    },

    deleteRoute(id: string): void {
      const idx = this.doc.routes.findIndex((r) => r.id === id);
      if (idx === -1) return;
      this.doc.routes.splice(idx, 1);
      if (this.selectedRouteId === id) {
        this.selectedRouteId = this.doc.routes[0]?.id ?? null;
      }
      void this.persist();
    },

    selectRoute(id: string): void {
      this.selectedRouteId = id;
    },

    addPredicate(routeId: string, factoryName: string): void {
      const route = this.requireRoute(routeId);
      const spec = PREDICATES_BY_NAME[factoryName];
      if (!spec) throw new Error(`Unknown predicate: ${factoryName}`);
      route.predicates.push(newFactoryInstance(factoryName, defaultArgs(spec)));
      void this.persist();
    },

    addFilter(routeId: string, factoryName: string): void {
      const route = this.requireRoute(routeId);
      const spec = FILTERS_BY_NAME[factoryName];
      if (!spec) throw new Error(`Unknown filter: ${factoryName}`);
      route.filters.push(newFactoryInstance(factoryName, defaultArgs(spec)));
      void this.persist();
    },

    removePredicate(routeId: string, instanceId: string): void {
      const route = this.requireRoute(routeId);
      route.predicates = route.predicates.filter((p) => p.id !== instanceId);
      void this.persist();
    },

    removeFilter(routeId: string, instanceId: string): void {
      const route = this.requireRoute(routeId);
      route.filters = route.filters.filter((f) => f.id !== instanceId);
      void this.persist();
    },

    /** Called by form widgets whenever a field mutates. */
    touch(): void {
      void this.persist();
    },

    requireRoute(id: string): Route {
      const route = this.doc.routes.find((r) => r.id === id);
      if (!route) throw new Error(`Route not found: ${id}`);
      return route;
    },
  },
});

/** Pre-fill arg values from each ArgSpec's `default`, if present. */
function defaultArgs(spec: { args: { key: string; default?: unknown }[] }): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const a of spec.args) {
    if (a.default !== undefined) out[a.key] = a.default;
  }
  return out;
}

// Keep FactoryInstance re-exported for component imports.
export type { FactoryInstance };
