"use client";

import { useState, useEffect } from "react";
import { Key, Plus, Trash2, Copy, Check, Eye, EyeOff, Terminal } from "lucide-react";
import { getApiKeys, generateApiKey, revokeApiKey, type ApiKey } from "@/lib/api-keys";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

const CODE_EXAMPLES = [
  {
    label: "cURL",
    lang: "bash",
    code: (key: string) =>
      `curl -X POST ${API_BASE}/parse-invoice/text \\
  -H "Content-Type: application/json" \\
  -H "X-API-Key: ${key}" \\
  -d '{"text": "Invoice No: INV-001\\nSupplier: ACME Ltd\\nGSTIN: 27AABCA1234F1ZX\\nTotal: 59000"}'`,
  },
  {
    label: "Python",
    lang: "python",
    code: (key: string) =>
      `import httpx

client = httpx.Client(
    base_url="${API_BASE}",
    headers={"X-API-Key": "${key}"},
)

# Parse invoice
invoice = client.post("/parse-invoice/text", json={"text": "..."}).json()

# Reconcile
report = client.post("/reconcile", json={
    "period": "Oct-2024",
    "books_data": [...],
    "gstr2b_data": [...],
}).json()

# Draft notice reply (streaming)
with client.stream("POST", "/draft-notice-reply/stream", json={
    "notice_text": "...",
    "taxpayer_name": "ACME Ltd",
    "taxpayer_gstin": "27AABCA1234F1ZX",
}) as r:
    for chunk in r.iter_text():
        print(chunk, end="", flush=True)`,
  },
  {
    label: "JavaScript",
    lang: "javascript",
    code: (key: string) =>
      `const API = "${API_BASE}";
const headers = {
  "Content-Type": "application/json",
  "X-API-Key": "${key}",
};

// Parse invoice
const invoice = await fetch(\`\${API}/parse-invoice/text\`, {
  method: "POST",
  headers,
  body: JSON.stringify({ text: "..." }),
}).then(r => r.json());

// Stream notice reply
const res = await fetch(\`\${API}/draft-notice-reply/stream\`, {
  method: "POST", headers,
  body: JSON.stringify({
    notice_text: "...",
    taxpayer_name: "ACME Ltd",
    taxpayer_gstin: "27AABCA1234F1ZX",
  }),
});
const reader = res.body.getReader();
const decoder = new TextDecoder();
while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  process.stdout.write(decoder.decode(value));
}`,
  },
];

function CodeBlock({ code, lang }: { code: string; lang: string }) {
  const [copied, setCopied] = useState(false);
  function copy() {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  return (
    <div className="relative rounded-xl border border-slate-200 bg-slate-900">
      <button
        onClick={copy}
        className="absolute right-3 top-3 flex items-center gap-1 rounded-md bg-slate-700 px-2 py-1 text-xs text-slate-300 hover:bg-slate-600 transition-colors"
      >
        {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
        {copied ? "Copied" : "Copy"}
      </button>
      <pre className="overflow-x-auto p-4 text-xs text-slate-300 leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export default function ApiKeysPage() {
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [newKeyName, setNewKeyName] = useState("");
  const [generating, setGenerating] = useState(false);
  const [freshKey, setFreshKey] = useState<ApiKey | null>(null);
  const [showFresh, setShowFresh] = useState(false);
  const [activeExample, setActiveExample] = useState(0);
  const [copiedKey, setCopiedKey] = useState(false);

  useEffect(() => { setKeys(getApiKeys()); }, []);

  function generate() {
    if (!newKeyName.trim()) return;
    setGenerating(true);
    const key = generateApiKey(newKeyName.trim());
    setKeys(getApiKeys());
    setFreshKey(key);
    setShowFresh(true);
    setNewKeyName("");
    setGenerating(false);
  }

  function revoke(id: string) {
    revokeApiKey(id);
    setKeys(getApiKeys());
    if (freshKey?.id === id) setFreshKey(null);
  }

  function copyFreshKey() {
    if (!freshKey) return;
    navigator.clipboard.writeText(freshKey.key);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
  }

  const displayKey = freshKey ?? keys[0];

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h1 className="text-xl font-bold text-slate-900">API Keys</h1>
        <p className="mt-1 text-sm text-slate-500">
          Use these keys to call the GST Copilot API directly from your own apps or scripts.
        </p>
      </div>

      {/* Generate new key */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="mb-4 text-sm font-semibold text-slate-900">Generate a new key</h2>
        <div className="flex gap-3">
          <input
            value={newKeyName}
            onChange={(e) => setNewKeyName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && generate()}
            placeholder="Key name (e.g. My Script, Tally Integration)"
            className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
          <button
            onClick={generate}
            disabled={!newKeyName.trim() || generating}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            <Plus className="h-4 w-4" /> Generate
          </button>
        </div>

        {freshKey && (
          <div className="mt-4 rounded-xl border border-green-200 bg-green-50 p-4">
            <p className="mb-2 text-xs font-semibold text-green-800">
              Key generated — copy it now. You won&apos;t see the full key again.
            </p>
            <div className="flex items-center gap-2">
              <code className="flex-1 rounded-lg border border-green-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 select-all">
                {showFresh ? freshKey.key : freshKey.key_prefix}
              </code>
              <button
                onClick={() => setShowFresh((s) => !s)}
                className="rounded-lg border border-green-200 bg-white p-2 text-slate-500 hover:bg-green-50"
              >
                {showFresh ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
              <button
                onClick={copyFreshKey}
                className="flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-2 text-sm font-medium text-white hover:bg-green-700 transition-colors"
              >
                {copiedKey ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copiedKey ? "Copied!" : "Copy"}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Existing keys */}
      {keys.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 px-6 py-4">
            <h2 className="text-sm font-semibold text-slate-900">Your API keys</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {keys.map((k) => (
              <div key={k.id} className="flex items-center gap-4 px-6 py-4">
                <Key className="h-4 w-4 flex-shrink-0 text-slate-400" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-slate-900">{k.name}</p>
                  <p className="mt-0.5 font-mono text-xs text-slate-400">{k.key_prefix}</p>
                </div>
                <div className="text-right text-xs text-slate-400">
                  <p>Created {new Date(k.created_at).toLocaleDateString("en-IN")}</p>
                  <p>{k.last_used ? `Last used ${new Date(k.last_used).toLocaleDateString("en-IN")}` : "Never used"}</p>
                </div>
                <button
                  onClick={() => revoke(k.id)}
                  className="ml-2 rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Code examples */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="mb-4 flex items-center gap-2">
          <Terminal className="h-4 w-4 text-slate-500" />
          <h2 className="text-sm font-semibold text-slate-900">Code examples</h2>
        </div>

        <div className="mb-4 flex gap-2">
          {CODE_EXAMPLES.map((ex, i) => (
            <button
              key={ex.label}
              onClick={() => setActiveExample(i)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                activeExample === i ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {ex.label}
            </button>
          ))}
        </div>

        <CodeBlock
          code={CODE_EXAMPLES[activeExample].code(
            displayKey?.key ?? "gst_live_your_api_key_here"
          )}
          lang={CODE_EXAMPLES[activeExample].lang}
        />

        <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50 p-4 text-xs text-blue-700">
          <strong>Base URL:</strong>{" "}
          <code className="font-mono">{API_BASE}</code>
          <br />
          <strong>Authentication:</strong> Pass your key as the{" "}
          <code className="font-mono">X-API-Key</code> header on every request.
        </div>
      </div>
    </div>
  );
}
