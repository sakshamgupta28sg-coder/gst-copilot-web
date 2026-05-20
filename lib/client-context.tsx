"use client";

import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import { getClients, getActiveClientId, setActiveClientId, type Client } from "@/lib/clients";

type ClientContextValue = {
  clients: Client[];
  activeClient: Client | null;
  setActiveClient: (client: Client | null) => void;
  refresh: () => void;
};

const ClientContext = createContext<ClientContextValue>({
  clients: [],
  activeClient: null,
  setActiveClient: () => {},
  refresh: () => {},
});

export function ClientProvider({ children }: { children: ReactNode }) {
  const [clients, setClients] = useState<Client[]>([]);
  const [activeClient, setActiveClientState] = useState<Client | null>(null);

  function refresh() {
    const all = getClients();
    setClients(all);
    const activeId = getActiveClientId();
    setActiveClientState(all.find((c) => c.id === activeId) ?? null);
  }

  useEffect(() => { refresh(); }, []);

  function setActiveClient(client: Client | null) {
    setActiveClientState(client);
    setActiveClientId(client?.id ?? null);
  }

  return (
    <ClientContext.Provider value={{ clients, activeClient, setActiveClient, refresh }}>
      {children}
    </ClientContext.Provider>
  );
}

export function useClient() {
  return useContext(ClientContext);
}
