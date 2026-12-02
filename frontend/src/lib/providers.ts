import { haversine, hasPin } from "./format";
import type { Office } from "./types";

export type ProviderKind = "driving-school" | "clinic";

/** which LTO prerequisite providers each service needs (from its requirement list) */
const NEEDS: Record<string, ProviderKind[]> = {
  "lto-student-driver-permit": ["driving-school", "clinic"],
  "lto-non-professional-driver-license": ["driving-school", "clinic"],
  "lto-professional-driver-license": ["clinic"],
};

export const NEED_LABEL: Record<ProviderKind, string> = {
  "driving-school": "Driving schools · theoretical / practical course certificate",
  clinic: "Clinics · medical certificate",
};

export interface ProviderGroup {
  kind: ProviderKind;
  items: Array<{ o: Office & { lat: number; lng: number }; d: number }>;
}

/** the three nearest providers of each kind a service needs, measured from `origin` */
export function suggestProviders(serviceId: string, providers: Office[], origin: [number, number]): ProviderGroup[] {
  return (NEEDS[serviceId] ?? [])
    .map((kind) => ({
      kind,
      items: providers
        .filter(hasPin)
        .filter((o) => o.kind === kind)
        .map((o) => ({ o, d: haversine(origin, [o.lat, o.lng]) }))
        .sort((a, b) => a.d - b.d)
        .slice(0, 3),
    }))
    .filter((g) => g.items.length > 0);
}
