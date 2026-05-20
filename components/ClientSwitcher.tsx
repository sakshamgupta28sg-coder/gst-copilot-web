"use client";

import { useState, useRef, useEffect } from "react";
import { ChevronDown, Users, Check, Plus } from "lucide-react";
import { useClient } from "@/lib/client-context";
import Link from "next/link";

export default function ClientSwitcher() {
  const { clients, activeClient, setActiveClient } = useClient();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function close(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
      >
        <Users className="h-3.5 w-3.5 text-slate-400" />
        <span className="max-w-[120px] truncate">
          {activeClient ? activeClient.name : "Personal"}
        </span>
        <ChevronDown className="h-3 w-3 text-slate-400" />
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-1 w-64 rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="border-b border-slate-100 px-3 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wide">
            Switch Client
          </div>

          {/* Personal (no client) */}
          <button
            onClick={() => { setActiveClient(null); setOpen(false); }}
            className="flex w-full items-center gap-2 px-3 py-2.5 text-left hover:bg-slate-50 transition-colors"
          >
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-slate-500 text-xs font-bold">P</div>
            <span className="flex-1 text-sm text-slate-700">Personal</span>
            {!activeClient && <Check className="h-3.5 w-3.5 text-blue-600" />}
          </button>

          {clients.map((client) => (
            <button
              key={client.id}
              onClick={() => { setActiveClient(client); setOpen(false); }}
              className="flex w-full items-center gap-2 px-3 py-2.5 text-left hover:bg-slate-50 transition-colors"
            >
              <div className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700 text-xs font-bold">
                {client.name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium text-slate-900">{client.name}</div>
                <div className="truncate text-xs font-mono text-slate-400">{client.gstin}</div>
              </div>
              {activeClient?.id === client.id && <Check className="h-3.5 w-3.5 flex-shrink-0 text-blue-600" />}
            </button>
          ))}

          <div className="border-t border-slate-100 p-2">
            <Link
              href="/dashboard/clients"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-lg px-2 py-2 text-xs font-medium text-blue-600 hover:bg-blue-50 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              Manage clients
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
