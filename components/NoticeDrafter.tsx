"use client";

import { useState, useRef, useEffect } from "react";
import { Mail, Loader2, CheckCircle, AlertCircle, Copy, Check, Download } from "lucide-react";
import { Document, Paragraph, TextRun, Packer } from "docx";
import type { PlanId } from "@/lib/plans";
import { useClient } from "@/lib/client-context";

type NoticeDetails = {
  notice_type: string;
  notice_number: string;
  notice_date: string;
  issuing_authority: string;
  tax_period: string;
  demand_amount: number;
  tax_amount: number;
  interest_amount: number;
  penalty_amount: number;
  grounds: string[];
  response_due_date: string;
};

type Props = {
  onLimitReached: (plan: PlanId, feature: string) => void;
  onResultSaved: () => void;
};

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

const fmt = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

const SAMPLE_NOTICE = `ASMT-10/2024-25/MUM/7892

Date: 15/01/2025

To: M/s ACME Technologies Pvt Ltd
GSTIN: 27AABCA1234F1ZX

Subject: Scrutiny of return for April 2023 - March 2024

Discrepancies observed:
1. Excess ITC claimed: Rs 1,72,780 more than GSTR-2B data
2. Mismatch in outward supplies: Rs 3,04,500 between GSTR-1 and GSTR-3B
3. ITC reversal not done on exempt supplies: Rs 23,450 under Rule 42

Total demand: Rs 1,96,230 (Tax: Rs 1,72,780 + Interest: Rs 23,450)

Please reply by 20/02/2025.

Assistant Commissioner of State Tax
Ward-7, Mumbai South`;

async function checkAndIncrementUsage(feature: "notices"): Promise<{ ok: boolean; plan?: PlanId }> {
  try {
    const res = await fetch("/api/usage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ feature }),
    });
    if (res.status === 403) {
      const data = await res.json();
      return { ok: false, plan: data.plan };
    }
    return { ok: true };
  } catch {
    return { ok: true };
  }
}

async function saveToHistory(noticeNumber: string, demandAmount: number, letter: string) {
  try {
    await fetch("/api/history", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "notice",
        title: `Notice Reply — ${noticeNumber}`,
        summary: `Demand: ${fmt(demandAmount)} • Reply letter drafted`,
        output: { notice_number: noticeNumber, demand_amount: demandAmount, letter },
      }),
    });
  } catch {}
}

function downloadTxt(letter: string, noticeNumber: string) {
  const blob = new Blob([letter], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `reply-${noticeNumber}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

async function downloadDocx(letter: string, noticeNumber: string) {
  const paragraphs = letter.split("\n").map((line) => {
    if (line.startsWith("Subject:") || /^\d\.\s[A-Z]/.test(line)) {
      return new Paragraph({
        children: [new TextRun({ text: line, bold: true })],
        spacing: { before: 200, after: 100 },
      });
    }
    return new Paragraph({
      children: [new TextRun({ text: line })],
      spacing: { after: 80 },
    });
  });

  const doc = new Document({
    sections: [{ children: paragraphs }],
  });

  const buffer = await Packer.toBlob(doc);
  const url = URL.createObjectURL(buffer);
  const a = document.createElement("a");
  a.href = url;
  a.download = `reply-${noticeNumber}.docx`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function NoticeDrafter({ onLimitReached, onResultSaved }: Props) {
  const { activeClient } = useClient();
  const [noticeText, setNoticeText] = useState(SAMPLE_NOTICE);
  const [taxpayerName, setTaxpayerName] = useState("ACME Technologies Pvt Ltd");
  const [taxpayerGstin, setTaxpayerGstin] = useState("27AABCA1234F1ZX");

  // Pre-fill from active client
  useEffect(() => {
    if (activeClient) {
      setTaxpayerName(activeClient.name);
      setTaxpayerGstin(activeClient.gstin);
    }
  }, [activeClient]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<NoticeDetails | null>(null);
  const [letter, setLetter] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [copied, setCopied] = useState(false);
  const [savedNoticeNumber, setSavedNoticeNumber] = useState("");
  const letterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (letterRef.current) {
      letterRef.current.scrollTop = letterRef.current.scrollHeight;
    }
  }, [letter]);

  async function draft() {
    const usage = await checkAndIncrementUsage("notices");
    if (!usage.ok) {
      onLimitReached(usage.plan ?? "free", "Notice Reply Drafter");
      return;
    }

    setLoading(true);
    setError(null);
    setNotice(null);
    setLetter("");

    const payload = {
      notice_text: noticeText,
      taxpayer_name: taxpayerName,
      taxpayer_gstin: taxpayerGstin,
    };

    // Parse notice details
    try {
      const detailsRes = await fetch(`${API_BASE}/parse-notice`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (detailsRes.ok) {
        const details = await detailsRes.json();
        setNotice(details);
        setSavedNoticeNumber(details.notice_number ?? "notice");
      }
    } catch {}

    // Stream the letter
    try {
      const res = await fetch(`${API_BASE}/draft-notice-reply/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error(await res.text());
      if (!res.body) throw new Error("No response body");

      setLoading(false);
      setStreaming(true);

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let fullLetter = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        fullLetter += chunk;
        setLetter((prev) => prev + chunk);
      }

      setStreaming(false);

      // Save to history after streaming complete
      const noticeNum = savedNoticeNumber || "notice";
      const demandAmt = notice?.demand_amount ?? 0;
      await saveToHistory(noticeNum, demandAmt, fullLetter);
      onResultSaved();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to draft reply");
      setLoading(false);
      setStreaming(false);
    }
  }

  function copyLetter() {
    navigator.clipboard.writeText(letter);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const noticeNum = notice?.notice_number ?? savedNoticeNumber ?? "notice";

  return (
    <div className="p-8">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-slate-900">Notice Reply Drafter</h2>
        <p className="text-sm text-slate-500 mt-1">
          Paste GST notice text to generate a legally structured reply with case law references.
        </p>
      </div>

      <div className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Taxpayer Name</label>
            <input
              value={taxpayerName}
              onChange={(e) => setTaxpayerName(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">GSTIN</label>
            <input
              value={taxpayerGstin}
              onChange={(e) => setTaxpayerGstin(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">Notice Text</label>
          <textarea
            value={noticeText}
            onChange={(e) => setNoticeText(e.target.value)}
            rows={10}
            className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <button
          onClick={draft}
          disabled={loading || streaming || !noticeText.trim()}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
        >
          {loading || streaming ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
          {loading ? "Analysing notice..." : streaming ? "Drafting reply..." : "Draft reply letter"}
        </button>
      </div>

      {error && (
        <div className="mt-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
          {error}
        </div>
      )}

      {notice && (
        <div className="mt-8 grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-5 md:grid-cols-3">
          <div className="md:col-span-3 mb-1">
            <span className="rounded-md bg-blue-100 px-2 py-0.5 text-xs font-bold text-blue-700">{notice.notice_type}</span>
            <span className="ml-2 text-sm font-semibold text-slate-900">{notice.notice_number}</span>
          </div>
          {[
            { label: "Notice Date", value: notice.notice_date },
            { label: "Tax Period", value: notice.tax_period },
            { label: "Due Date", value: notice.response_due_date },
            { label: "Total Demand", value: fmt(notice.demand_amount) },
            { label: "Tax", value: fmt(notice.tax_amount) },
            { label: "Interest", value: fmt(notice.interest_amount) },
          ].map((f) => (
            <div key={f.label}>
              <div className="text-xs text-slate-500">{f.label}</div>
              <div className="mt-0.5 text-sm font-semibold text-slate-900">{f.value}</div>
            </div>
          ))}
          <div className="md:col-span-3">
            <div className="text-xs text-slate-500 mb-1">Grounds</div>
            <ul className="space-y-1">
              {notice.grounds.map((g, i) => (
                <li key={i} className="text-sm text-slate-700 flex items-start gap-2">
                  <span className="mt-0.5 flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full bg-red-100 text-xs font-bold text-red-600">{i + 1}</span>
                  {g}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {(letter || streaming) && (
        <div className="mt-6">
          <div className="mb-3 flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              {streaming ? (
                <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
              ) : (
                <CheckCircle className="h-4 w-4 text-green-600" />
              )}
              <span className="text-sm font-semibold text-slate-700">
                {streaming ? "Generating reply letter..." : "Reply letter ready"}
              </span>
            </div>
            {!streaming && letter && (
              <div className="flex items-center gap-2">
                <button
                  onClick={copyLetter}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "Copied!" : "Copy"}
                </button>
                <button
                  onClick={() => downloadTxt(letter, noticeNum)}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                  .txt
                </button>
                <button
                  onClick={() => downloadDocx(letter, noticeNum)}
                  className="flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100 transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                  .docx
                </button>
              </div>
            )}
          </div>
          <div
            ref={letterRef}
            className="max-h-[500px] overflow-y-auto rounded-xl border border-slate-200 bg-white p-6"
          >
            <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-800">{letter}</pre>
            {streaming && <span className="inline-block h-4 w-0.5 animate-pulse bg-blue-600 ml-0.5" />}
          </div>
        </div>
      )}
    </div>
  );
}
