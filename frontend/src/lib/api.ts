import type { AskResponse, AuditEntry, ChecklistItem, Language, Office, RouteResult, Service, TravelMode, User } from "./types";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public field?: string,
  ) {
    super(message);
  }
}

/** The two errors the client writes itself, in the language picked in settings (server errors arrive as sent). */
const CLIENT_ERRORS = {
  offline: {
    en: "Can't reach GovPath right now. Check your connection and try again.",
    fil: "Hindi maabot ang GovPath ngayon. Tingnan ang koneksiyon mo at subukan ulit.",
    hil: "Indi maabot ang GovPath subong. Usisaa ang imo koneksyon kag testingan liwat.",
  },
  failed: {
    en: "Something went wrong. Please try again.",
    fil: "May nangyaring mali. Pakisubukan ulit.",
    hil: "May sala nga natabo. Palihog testingan liwat.",
  },
} as const;

function clientError(kind: keyof typeof CLIENT_ERRORS): string {
  let lang: string | null = null;
  try {
    lang = localStorage.getItem("gp_lang");
  } catch {
    /* private mode */
  }
  return CLIENT_ERRORS[kind][lang === "fil" || lang === "hil" ? lang : "en"];
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      credentials: "same-origin",
      ...init,
      headers: { "Content-Type": "application/json", ...(init.headers ?? {}) },
    });
  } catch {
    throw new ApiError(clientError("offline"), 0);
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(body.error ?? clientError("failed"), res.status, body.field);
  return body as T;
}

const json = (data: unknown): RequestInit => ({ body: JSON.stringify(data) });

export const api = {
  services: () => request<{ categories: Record<string, string>; services: Service[] }>("/services"),
  service: (id: string) => request<{ service: Service; office: Office | null }>(`/services/${encodeURIComponent(id)}`),
  offices: () => request<{ districts: string[]; offices: Office[] }>("/offices"),
  /** language: the one picked in Settings, or null to let GovPath reply in the language of the question */
  ask: (question: string, lastServiceId: string | null, barangayId: string | null, language: Language | null) =>
    request<AskResponse>("/ask", { method: "POST", ...json({ question, lastServiceId, barangayId, language }) }),
  route: (from: [number, number], to: [number, number], mode: TravelMode) =>
    request<RouteResult>(`/route?from=${from.join(",")}&to=${to.join(",")}&mode=${mode}`),
  weather: () =>
    request<
      | { available: true; temperatureC: number; heatIndexC: number; humidityPct: number; weatherCode: number; observedAt: string }
      | { available: false }
    >("/weather"),

  me: () => request<{ user: User | null }>("/auth/me"),
  signup: (email: string, password: string) =>
    request<{ user: User }>("/auth/signup", { method: "POST", ...json({ email, password }) }),
  login: (email: string, password: string) =>
    request<{ user: User }>("/auth/login", { method: "POST", ...json({ email, password }) }),
  logout: () => request<{ ok: true }>("/auth/logout", { method: "POST" }),

  checklist: () => request<{ items: ChecklistItem[] }>("/checklist"),
  saveToChecklist: (serviceId: string, barangayId?: string | null) =>
    request<{ items: ChecklistItem[] }>("/checklist", { method: "POST", ...json({ serviceId, barangayId }) }),
  updateChecklist: (serviceId: string, patch: { checked?: string[]; barangayId?: string | null }) =>
    request<{ items: ChecklistItem[] }>(`/checklist/${encodeURIComponent(serviceId)}`, { method: "PATCH", ...json(patch) }),
  removeFromChecklist: (serviceId: string) =>
    request<{ items: ChecklistItem[] }>(`/checklist/${encodeURIComponent(serviceId)}`, { method: "DELETE" }),

  adminOverview: () =>
    request<{ offices: Office[]; services: Service[]; users: number; audit: AuditEntry[] }>("/admin/overview"),
  adminUpdateOffice: (id: string, patch: Partial<Office>) =>
    request<{ office: Office }>(`/admin/offices/${encodeURIComponent(id)}`, { method: "PATCH", ...json(patch) }),
  adminVerifyService: (id: string) =>
    request<{ service: Service }>(`/admin/services/${encodeURIComponent(id)}/verify`, { method: "POST" }),
};
