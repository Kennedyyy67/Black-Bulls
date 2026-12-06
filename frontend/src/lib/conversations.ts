/**
 * Multiple saved conversations for the /ask chat, persisted in sessionStorage.
 * Each conversation's messages live under their own key; a small index lists
 * id/title/updatedAt so the sidebar can render history without loading every
 * conversation's full message array.
 */
const INDEX_KEY = "gp_conversations_v1";
const CURRENT_KEY = "gp_current_chat_id";
const DATA_PREFIX = "gp_chat_";

export interface ConversationMeta {
  id: string;
  title: string;
  updatedAt: number;
}

export function newConversationId(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function loadIndex(): ConversationMeta[] {
  try {
    const raw = sessionStorage.getItem(INDEX_KEY);
    const v = raw ? JSON.parse(raw) : [];
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

function saveIndex(list: ConversationMeta[]) {
  sessionStorage.setItem(INDEX_KEY, JSON.stringify(list));
}

export function loadCurrentId(): string | null {
  return sessionStorage.getItem(CURRENT_KEY);
}

export function saveCurrentId(id: string) {
  sessionStorage.setItem(CURRENT_KEY, id);
}

export function loadConversationData<T>(id: string): T | null {
  try {
    const raw = sessionStorage.getItem(DATA_PREFIX + id);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function saveConversationData<T>(id: string, data: T) {
  sessionStorage.setItem(DATA_PREFIX + id, JSON.stringify(data));
}

/** Insert/update this conversation's entry in the index. Pass title=null to omit it from the sidebar (no real question asked yet). */
export function touchIndex(id: string, title: string | null) {
  const list = loadIndex().filter((c) => c.id !== id);
  if (title) list.unshift({ id, title, updatedAt: Date.now() });
  saveIndex(list.slice(0, 30));
}

export function removeFromIndex(id: string) {
  saveIndex(loadIndex().filter((c) => c.id !== id));
  sessionStorage.removeItem(DATA_PREFIX + id);
}
