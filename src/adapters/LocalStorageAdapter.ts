import type { GatewayAdapter } from "./GatewayAdapter";
import type { RoutesDocument } from "../model/routes";

const KEY = "scg-ui:routes";

/** MVP adapter — persists the whole document as JSON in localStorage. */
export class LocalStorageAdapter implements GatewayAdapter {
  async load(): Promise<RoutesDocument> {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return { routes: [] };
      const parsed = JSON.parse(raw) as RoutesDocument;
      if (!parsed || !Array.isArray(parsed.routes)) return { routes: [] };
      return parsed;
    } catch {
      return { routes: [] };
    }
  }

  async save(doc: RoutesDocument): Promise<void> {
    localStorage.setItem(KEY, JSON.stringify(doc));
  }
}
