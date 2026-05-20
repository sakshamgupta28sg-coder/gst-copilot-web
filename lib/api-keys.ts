export type ApiKey = {
  id: string;
  name: string;
  key: string;        // full key — shown only once at creation
  key_prefix: string; // first 12 chars, shown in list
  created_at: string;
  last_used: string | null;
  call_count: number;
};

const KEY = "gst_copilot_api_keys";

export function getApiKeys(): ApiKey[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}

export function generateApiKey(name: string): ApiKey {
  const random = Array.from(crypto.getRandomValues(new Uint8Array(24)))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  const key = `gst_live_${random}`;
  const newKey: ApiKey = {
    id: crypto.randomUUID(),
    name,
    key,
    key_prefix: key.slice(0, 16) + "...",
    created_at: new Date().toISOString(),
    last_used: null,
    call_count: 0,
  };
  const keys = getApiKeys();
  localStorage.setItem(KEY, JSON.stringify([...keys, newKey]));
  return newKey;
}

export function revokeApiKey(id: string): void {
  const keys = getApiKeys().filter((k) => k.id !== id);
  localStorage.setItem(KEY, JSON.stringify(keys));
}
