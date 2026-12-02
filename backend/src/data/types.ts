export type RequirementLevel = "Mandatory" | "Conditional";
export type FeeTag = "Supplied" | "Fixed" | "Waived" | "Variable" | "Statutory limits" | "Estimate" | "Unverified";
export type SourceStatus = "verified" | "to-check" | "related" | "office-only";
export type Category = "business" | "civil" | "nbi" | "lto" | "social" | "barangay";

export interface Requirement {
  label: string;
  level: RequirementLevel;
  /** id of a related GovPath service (e.g. a prerequisite document) */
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
  /** ISO date the source was last checked, or null when not recorded */
  checked: string | null;
}

export interface Processing {
  /** supplied = team estimate, published = agency's published standard, none = not recorded */
  kind: "supplied" | "published" | "none";
  counter?: string;
  release?: string;
  note?: string;
}

export interface Service {
  id: string;
  title: string;
  shortTitle: string;
  category: Category;
  /** an office id, "barangay" (resident's own hall) or an online-only office */
  officeId: string;
  officeLabel: string;
  link: string | null;
  requirements: Requirement[];
  steps: string[];
  processing: Processing;
  fees: Fee[];
  feesNeedConfirmation: boolean;
  headline: { fee: string; time: string };
  sources: Source[];
  toVerify: string[];
  keywords: string[];
  /** LTO services: show accredited driving schools / clinics */
  providers?: boolean;
  /** ranking prior for near-ties (default 1): the common case wins when a question is generic */
  prior?: number;
}

export type OfficeKind = "government" | "online" | "barangay" | "driving-school" | "clinic";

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
  /** how the coordinates were obtained — always shown so nobody routes on a guess unknowingly */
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
