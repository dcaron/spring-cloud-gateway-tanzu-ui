import type { RoutesDocument } from "../model/routes";

/**
 * Read/write path for a RoutesDocument. All persistence (localStorage now,
 * live actuator/CF in the future) goes through this interface so the UI
 * layer stays oblivious to where routes live.
 */
export interface GatewayAdapter {
  /** Load the current routes document, or an empty one if nothing is stored. */
  load(): Promise<RoutesDocument>;
  /** Persist the full routes document, replacing whatever was there. */
  save(doc: RoutesDocument): Promise<void>;
}
