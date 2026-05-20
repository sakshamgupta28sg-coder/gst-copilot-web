"use client";

import { useState } from "react";
import { Users, Plus, Pencil, Trash2, Check, X, AlertCircle } from "lucide-react";
import { useClient } from "@/lib/client-context";
import { saveClient, updateClient, deleteClient, validateGstin, type Client } from "@/lib/clients";

type FormState = {
  name: string;
  gstin: string;
  contact_email: string;
  contact_phone: string;
};

const EMPTY: FormState = { name: "", gstin: "", contact_email: "", contact_phone: "" };

function ClientForm({
  initial,
  onSave,
  onCancel,
}: {
  initial?: FormState;
  onSave: (f: FormState) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<FormState>(initial ?? EMPTY);
  const [error, setError] = useState("");

  function submit() {
    if (!form.name.trim()) return setError("Client name is required");
    if (!validateGstin(form.gstin)) return setError("Invalid GSTIN format (e.g. 27AABCA1234F1ZX)");
    setError("");
    onSave(form);
  }

  return (
    <div className="rounded-xl border border-blue-200 bg-blue-50 p-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">Business name *</label>
          <input
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            placeholder="ACME Technologies Pvt Ltd"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">GSTIN *</label>
          <input
            value={form.gstin}
            onChange={(e) => setForm((f) => ({ ...f, gstin: e.target.value.toUpperCase() }))}
            placeholder="27AABCA1234F1ZX"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">Contact email</label>
          <input
            value={form.contact_email}
            onChange={(e) => setForm((f) => ({ ...f, contact_email: e.target.value }))}
            type="email"
            placeholder="ca@client.com"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">Contact phone</label>
          <input
            value={form.contact_phone}
            onChange={(e) => setForm((f) => ({ ...f, contact_phone: e.target.value }))}
            placeholder="+91 98765 43210"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>
      </div>

      {error && (
        <div className="mt-3 flex items-center gap-2 text-xs text-red-600">
          <AlertCircle className="h-3.5 w-3.5" /> {error}
        </div>
      )}

      <div className="mt-4 flex gap-2">
        <button
          onClick={submit}
          className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
        >
          <Check className="h-3.5 w-3.5" /> Save client
        </button>
        <button
          onClick={onCancel}
          className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
        >
          <X className="h-3.5 w-3.5" /> Cancel
        </button>
      </div>
    </div>
  );
}

export default function ClientsPage() {
  const { clients, activeClient, setActiveClient, refresh } = useClient();
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  function handleAdd(form: FormState) {
    saveClient(form);
    refresh();
    setAdding(false);
  }

  function handleEdit(client: Client, form: FormState) {
    updateClient(client.id, form);
    refresh();
    setEditingId(null);
  }

  function handleDelete(id: string) {
    deleteClient(id);
    refresh();
    setDeletingId(null);
  }

  return (
    <div className="max-w-3xl">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Client Management</h1>
          <p className="mt-1 text-sm text-slate-500">
            Add your CA clients — switch between them in the dashboard to pre-fill their GSTIN.
          </p>
        </div>
        {!adding && (
          <button
            onClick={() => setAdding(true)}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
          >
            <Plus className="h-4 w-4" /> Add client
          </button>
        )}
      </div>

      {adding && (
        <div className="mb-4">
          <ClientForm onSave={handleAdd} onCancel={() => setAdding(false)} />
        </div>
      )}

      {clients.length === 0 && !adding ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-20 text-center">
          <Users className="mb-4 h-12 w-12 text-slate-200" />
          <p className="font-semibold text-slate-600">No clients yet</p>
          <p className="mt-1 text-sm text-slate-400">
            Add your first client to quickly switch GSTINs in the tools.
          </p>
          <button
            onClick={() => setAdding(true)}
            className="mt-5 flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
          >
            <Plus className="h-4 w-4" /> Add first client
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {clients.map((client) => {
            const isActive = activeClient?.id === client.id;
            const isEditing = editingId === client.id;
            const isDeleting = deletingId === client.id;

            if (isEditing) {
              return (
                <div key={client.id}>
                  <ClientForm
                    initial={{ name: client.name, gstin: client.gstin, contact_email: client.contact_email, contact_phone: client.contact_phone }}
                    onSave={(form) => handleEdit(client, form)}
                    onCancel={() => setEditingId(null)}
                  />
                </div>
              );
            }

            return (
              <div
                key={client.id}
                className={`flex items-center gap-4 rounded-xl border bg-white p-4 transition-all ${
                  isActive ? "border-blue-300 ring-1 ring-blue-200" : "border-slate-200"
                }`}
              >
                <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700 font-bold text-sm">
                  {client.name.charAt(0).toUpperCase()}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-slate-900">{client.name}</p>
                    {isActive && (
                      <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 font-mono text-xs text-slate-500">{client.gstin}</p>
                  {(client.contact_email || client.contact_phone) && (
                    <p className="mt-0.5 text-xs text-slate-400">
                      {[client.contact_email, client.contact_phone].filter(Boolean).join(" • ")}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setActiveClient(isActive ? null : client)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                      isActive
                        ? "border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100"
                        : "border border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {isActive ? "Deselect" : "Use"}
                  </button>
                  <button
                    onClick={() => setEditingId(client.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  {isDeleting ? (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleDelete(client.id)}
                        className="rounded-lg bg-red-600 px-2 py-1 text-xs font-medium text-white hover:bg-red-700"
                      >
                        Delete
                      </button>
                      <button
                        onClick={() => setDeletingId(null)}
                        className="rounded-lg px-2 py-1 text-xs text-slate-500 hover:text-slate-700"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setDeletingId(client.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
