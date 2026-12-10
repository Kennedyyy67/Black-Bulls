import type { AskResponse, AuditEntry, ChecklistItem, Language, Office, RouteResult, Service, TravelMode, User } from "./types";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public field?: string,
    /** set when the client wrote the message itself, so it can be shown again in another language */
    public kind?: "offline" | "failed",
    /** the server's own English message, kept so it can be shown again in another language */
    public raw?: string,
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

/** The server's fixed error sentences (backend/src), in Filipino and Hiligaynon. Unknown ones show as sent. */
const SERVER_ERRORS: Record<string, { fil: string; hil: string }> = {
  "Too many questions at once. Please wait a minute and try again.": {
    fil: "Sobrang daming tanong nang sabay. Maghintay ng isang minuto at subukan ulit.",
    hil: "Madamo gid nga pamangkot sa isa ka higayon. Maghulat sang isa ka minuto kag testingan liwat.",
  },
  "Too many route requests. Please wait a minute and try again.": {
    fil: "Sobrang daming hiling ng ruta. Maghintay ng isang minuto at subukan ulit.",
    hil: "Madamo gid nga pangayo sang ruta. Maghulat sang isa ka minuto kag testingan liwat.",
  },
  "Too many attempts. Please wait a minute and try again.": {
    fil: "Sobrang daming pagsubok. Maghintay ng isang minuto at subukan ulit.",
    hil: "Madamo gid nga pagtilaw. Maghulat sang isa ka minuto kag testingan liwat.",
  },
  "Type a question first.": { fil: "Mag-type muna ng tanong.", hil: "Mag-type anay sang pamangkot." },
  "An account with this email already exists. Log in instead.": {
    fil: "May account na gamit ang email na ito. Mag-log in na lang.",
    hil: "May account na nga naggamit sini nga email. Mag-log in na lang.",
  },
  "Enter a valid email address.": { fil: "Maglagay ng tamang email address.", hil: "Magbutang sang husto nga email address." },
  "That email and password don't match an account.": {
    fil: "Walang account na tugma sa email at password na iyan.",
    hil: "Wala sang account nga nagatupong sa amo nga email kag password.",
  },
  "Use at least 8 characters for your password.": {
    fil: "Gumamit ng hindi bababa sa 8 karakter para sa password mo.",
    hil: "Gamita ang indi magnubo sa 8 ka karakter para sa imo password.",
  },
  "Use at most 72 characters for your password (fewer if it has accents or symbols).": {
    fil: "Hanggang 72 karakter lang ang password mo (mas kaunti kung may accent o simbolo).",
    hil: "Tubtob 72 ka karakter lang ang imo password (mas diutay kon may accent ukon simbolo).",
  },
  "Use at most 128 characters for your password.": {
    fil: "Hanggang 128 karakter lang ang password mo.",
    hil: "Tubtob 128 ka karakter lang ang imo password.",
  },
  "Sign in to use your saved checklist.": {
    fil: "Mag-sign in para magamit ang naka-save mong checklist.",
    hil: "Mag-sign in para magamit ang imo naka-save nga checklist.",
  },
  "That service isn't on your checklist.": {
    fil: "Wala sa checklist mo ang serbisyong iyan.",
    hil: "Wala sa imo checklist ang amo nga serbisyo.",
  },
  "No mapped jeepney route links these two places within walking distance. Try Car or Walk.": {
    fil: "Walang naka-mapang ruta ng jeep na nagdurugtong sa dalawang lugar na ito nang malalakad lang. Subukan ang Car o Walk.",
    hil: "Wala sang naka-mapa nga ruta sang jeep nga nagaangot sining duha ka lugar nga malakat lang. Testingan ang Car ukon Walk.",
  },
  "You're already at the office.": { fil: "Nasa opisina ka na.", hil: "Ara ka na sa opisina." },
  "GovPath data changed while saving. Please try again.": {
    fil: "Nagbago ang datos ng GovPath habang sine-save. Pakisubukan ulit.",
    hil: "Nagbag-o ang datos sang GovPath samtang ginase-save. Palihog testingan liwat.",
  },
  "Something went wrong on our side. Please try again.": {
    fil: "May nangyaring mali sa amin. Pakisubukan ulit.",
    hil: "May sala nga natabo sa amon. Palihog testingan liwat.",
  },
  "No office with that id.": { fil: "Walang opisinang may ganyang id.", hil: "Wala sang opisina nga may amo nga id." },
  "No service with that id.": { fil: "Walang serbisyong may ganyang id.", hil: "Wala sang serbisyo nga may amo nga id." },
  "Not found.": { fil: "Hindi nahanap.", hil: "Wala makita." },
  "Unknown service.": { fil: "Hindi kilalang serbisyo.", hil: "Wala nakilala nga serbisyo." },
  "This field can't be empty.": { fil: "Hindi puwedeng walang laman ito.", hil: "Indi puede nga wala sing sulod ini." },
  "This field must be text.": { fil: "Dapat teksto ang laman nito.", hil: "Dapat teksto ang sulod sini." },
  "Use a real date (YYYY-MM-DD) that isn't in the future.": {
    fil: "Gumamit ng totoong petsa (YYYY-MM-DD) na hindi pa darating.",
    hil: "Gamita ang matuod nga petsa (YYYY-MM-DD) nga indi pa sa palaabuton.",
  },
  "Sign in as an admin to manage office data.": {
    fil: "Mag-sign in bilang admin para mapamahalaan ang datos ng opisina.",
    hil: "Mag-sign in subong admin para madumalahan ang datos sang opisina.",
  },
  "This account doesn't have admin access.": {
    fil: "Walang admin access ang account na ito.",
    hil: "Wala sang admin access ini nga account.",
  },
};

function storedLanguage(language?: string): "en" | "fil" | "hil" {
  let lang: string | null = language ?? null;
  try {
    lang ??= localStorage.getItem("gp_lang");
  } catch {
    /* private mode */
  }
  return lang === "fil" || lang === "hil" ? lang : "en";
}

/** A server error sentence in the given language (or the one picked in settings). */
export function serverError(raw: string, language?: string): string {
  const lang = storedLanguage(language);
  return lang === "en" ? raw : SERVER_ERRORS[raw]?.[lang] ?? raw;
}

/** Any caught error as text in the given language. */
export function errorIn(err: unknown, language?: string): string {
  if (err instanceof ApiError) {
    if (err.kind) return clientError(err.kind, language);
    if (err.raw) return serverError(err.raw, language);
  }
  return err instanceof Error ? err.message : clientError("failed", language);
}

export type ClientErrorKind = keyof typeof CLIENT_ERRORS;

export function clientError(kind: ClientErrorKind, language?: string): string {
  return CLIENT_ERRORS[kind][storedLanguage(language)];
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
    throw new ApiError(clientError("offline"), 0, undefined, "offline");
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (typeof body.error === "string") throw new ApiError(serverError(body.error), res.status, body.field, undefined, body.error);
    throw new ApiError(clientError("failed"), res.status, body.field, "failed");
  }
  return body as T;
}

const json = (data: unknown): RequestInit => ({ body: JSON.stringify(data) });

export const api = {
  services: () => request<{ categories: Record<string, string>; services: Service[] }>("/services"),
  service: (id: string) => request<{ service: Service; office: Office | null }>(`/services/${encodeURIComponent(id)}`),
  offices: () => request<{ districts: string[]; offices: Office[] }>("/offices"),
  /** language: the one picked in Settings; the reply comes back in it whatever language the question is in */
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
