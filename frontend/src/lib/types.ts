export type RequirementLevel = "Mandatory" | "Conditional";
export type FeeTag = "Supplied" | "Fixed" | "Waived" | "Variable" | "Statutory limits" | "Estimate" | "Unverified";
export type SourceStatus = "verified" | "to-check" | "related" | "office-only";
export type Category = "business" | "civil" | "nbi" | "lto" | "social" | "barangay";
export type Language = "en" | "fil" | "hil";
export type Intent = "requirements" | "fee" | "time" | "where" | "steps" | "general";
export type OfficeKind = "government" | "online" | "barangay" | "driving-school" | "clinic";

export interface Requirement {
  label: string;
  level: RequirementLevel;
  related?: string;
}

export interface Fee {
  label: string;
  amount: string | null;
  tag: FeeTag;
  note?: string;
}

export interface Source {
  title: string;
  status: SourceStatus;
  checked: string | null;
}

export interface Service {
  id: string;
  title: string;
  shortTitle: string;
  category: Category;
  officeId: string;
  officeLabel: string;
  link: string | null;
  requirements: Requirement[];
  steps: string[];
  processing: { kind: "supplied" | "published" | "none"; counter?: string; release?: string; note?: string };
  fees: Fee[];
  feesNeedConfirmation: boolean;
  headline: { fee: string; time: string };
  sources: Source[];
  toVerify: string[];
  providers?: boolean;
  cited: boolean;
  lastChecked: string | null;
  verifiedByAdmin: { date: string; by: string } | null;
}

export interface Office {
  id: string;
  kind: OfficeKind;
  name: string;
  shortName: string;
  address: string;
  district: string;
  phone?: string;
  link?: string;
  lat: number | null;
  lng: number | null;
  coordSource:
    | "supplied-plus-code"
    | "cross-checked"
    | "osm"
    | "overture"
    | "street-address"
    | "approximate"
    | "geocoded"
    | "boundary-centre"
    | "district-centroid"
    | "none";
  note?: string;
  lastVerified?: string | null;
}

export type AskResponse =
  | {
      type: "answer";
      language: Language;
      intent: Intent;
      intro: string;
      followUp: boolean;
      service: Service;
      office: Office | null;
      barangay: Office | null;
      alternatives: Array<{ id: string; title: string }>;
      sections: string[];
    }
  | {
      type: "nomatch" | "smalltalk";
      language: Language;
      intent: Intent;
      intro: string;
      suggestions: string[];
    };

export interface User {
  id: string;
  email: string;
  role: "resident" | "admin";
}

export interface ChecklistItem {
  serviceId: string;
  checked: string[];
  barangayId?: string | null;
  addedAt: string;
  service: Service;
  office: Office | null;
}

export interface RouteStep {
  instruction: string;
  distance: number;
  name: string;
  location: [number, number];
}

/** car and walk follow the road network; commute is a jeepney ride between two walks */
export type TravelMode = "car" | "foot" | "commute";

export interface RouteResult {
  source: "osrm" | "estimate" | "jeepney";
  mode: TravelMode;
  distance: number;
  duration: number;
  geometry: Array<[number, number]>;
  steps: RouteStep[];
}

export interface AuditEntry {
  at: string;
  by: string;
  action: string;
  target: string;
}
