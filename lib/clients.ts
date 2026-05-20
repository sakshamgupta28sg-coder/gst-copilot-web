export type Client = {
  id: string;
  name: string;
  gstin: string;
  contact_email: string;
  contact_phone: string;
  created_at: string;
};

const KEY = "gst_copilot_clients";

export function getClients(): Client[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}

export function saveClient(client: Omit<Client, "id" | "created_at">): Client {
  const clients = getClients();
  const newClient: Client = {
    ...client,
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
  };
  localStorage.setItem(KEY, JSON.stringify([...clients, newClient]));
  return newClient;
}

export function updateClient(id: string, updates: Partial<Client>): void {
  const clients = getClients().map((c) => (c.id === id ? { ...c, ...updates } : c));
  localStorage.setItem(KEY, JSON.stringify(clients));
}

export function deleteClient(id: string): void {
  const clients = getClients().filter((c) => c.id !== id);
  localStorage.setItem(KEY, JSON.stringify(clients));
  // Clear active client if it was deleted
  if (getActiveClientId() === id) clearActiveClient();
}

const ACTIVE_KEY = "gst_copilot_active_client";

export function getActiveClientId(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(ACTIVE_KEY);
}

export function setActiveClientId(id: string | null): void {
  if (id) localStorage.setItem(ACTIVE_KEY, id);
  else localStorage.removeItem(ACTIVE_KEY);
}

export function clearActiveClient(): void {
  localStorage.removeItem(ACTIVE_KEY);
}

export function validateGstin(gstin: string): boolean {
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(gstin.trim());
}
