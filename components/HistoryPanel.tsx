"use client";

import { useEffect, useState } from "react";
import { X, FileText, BarChart3, Mail, Trash2, Clock } from "lucide-react";

type HistoryItem = {
  id: string;
  type: "invoice" | "reconciliation" | "notice";
  title: string;
  summary: string;
  created_at: string;
};

const ICON_MAP = {
  invoice: FileText,
  reconciliation: BarChart3,
  notice: Mail,
};

const TYPE_COLORS = {
  invoice: "bg-blue-100 text-blue-700",
  reconciliation: "bg-purple-100 text-purple-700",
  notice: "bg-amber-100 text-amber-700",
};

type Props = {
  open: boolean;
  onClose: () => void;
  refreshKey?: number;
};

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function HistoryPanel({ open, onClose, refreshKey }: Props) {
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    fetch("/api/history")
      .then((r) => r.json())
      .then((data) => setItems(Array.isArray(data) ? data : []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [open, refreshKey]);

  async function deleteItem(id: string) {
    await fetch(`/api/history?id=${id}`, { method: "DELETE" });
    setItems((prev) => prev.filter((i) => i.id !== id));
  }

  if (!open) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/30"
        onClick={onClose}
      />

      {/* Slide-over panel */}
      <div className="fixed inset-y-0 right-0 z-50 flex w-full max-w-sm flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="font-bold text-slate-900">History</h2>
            <p className="text-xs text-slate-500">Your last 50 results</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading && (
            <div className="flex items-center justify-center py-16 text-sm text-slate-400">
              Loading...
            </div>
          )}

          {!loading && items.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Clock className="mb-3 h-10 w-10 text-slate-200" />
              <p className="text-sm font-medium text-slate-500">No history yet</p>
              <p className="mt-1 text-xs text-slate-400">
                Results will appear here after you use any feature.
              </p>
            </div>
          )}

          {!loading && items.map((item) => {
            const Icon = ICON_MAP[item.type];
            return (
              <div
                key={item.id}
                className="group flex items-start gap-3 border-b border-slate-100 px-5 py-4 hover:bg-slate-50"
              >
                <div className={`mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg ${TYPE_COLORS[item.type]}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-slate-900">{item.title}</p>
                    <button
                      onClick={() => deleteItem(item.id)}
                      className="flex-shrink-0 rounded p-0.5 text-slate-300 opacity-0 hover:text-red-500 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500 line-clamp-2">{item.summary}</p>
                  <p className="mt-1 text-xs text-slate-400">{timeAgo(item.created_at)}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
