import Link from "next/link";
import { FileText, BarChart3, Mail, CheckCircle, ArrowRight, Zap, Shield, Clock } from "lucide-react";

const stats = [
  { value: "< 5s", label: "Invoice parsed" },
  { value: "< 30s", label: "Reconciliation" },
  { value: "< 60s", label: "Notice reply" },
  { value: "100%", label: "GST Act compliant" },
];

const features = [
  {
    icon: FileText,
    title: "Invoice Parser",
    description:
      "Upload any GST invoice — PDF, image, or text. Extracts supplier GSTIN, HSN codes, tax breakdowns, and line items with 97%+ accuracy.",
    bullets: ["CGST / SGST / IGST split", "HSN code validation", "Reverse charge detection"],
  },
  {
    icon: BarChart3,
    title: "GSTR-2B Reconciliation",
    description:
      "Paste your purchase register and GSTR-2B data. Get a mismatch report in seconds — flagging ITC at risk before your GSTR-3B deadline.",
    bullets: ["Amount & rate mismatches", "Missing-in-2B detection", "ITC safe vs at-risk split"],
  },
  {
    icon: Mail,
    title: "Notice Reply Drafter",
    description:
      "Upload any GST notice (ASMT-10, DRC-01, SCN). Get a legally structured reply with relevant case laws and attachments checklist.",
    bullets: ["ASMT-10 / DRC-01 / SCN support", "Ground-wise submissions", "Legal citations included"],
  },
];

const steps = [
  { step: "01", title: "Upload your document", desc: "Invoice, reconciliation data, or GST notice — any format." },
  { step: "02", title: "AI analyses instantly", desc: "Claude extracts, compares, and flags issues in seconds." },
  { step: "03", title: "Download or copy output", desc: "Structured data, mismatch reports, or ready-to-file letters." },
];

const plans = [
  {
    name: "SME",
    price: "₹999",
    period: "/mo",
    description: "For small businesses filing their own GST",
    features: ["50 invoices/month", "GSTR-2B reconciliation", "5 notice replies/month", "Email support"],
    cta: "Get started",
    highlight: false,
  },
  {
    name: "CA Starter",
    price: "₹2,499",
    period: "/mo",
    description: "For CAs managing up to 20 clients",
    features: ["500 invoices/month", "Unlimited reconciliation", "25 notice replies/month", "Priority support", "Client management"],
    cta: "Start free trial",
    highlight: true,
  },
  {
    name: "CA Pro",
    price: "₹5,999",
    period: "/mo",
    description: "For large CA firms and enterprises",
    features: ["Unlimited invoices", "Unlimited reconciliation", "Unlimited notice replies", "Dedicated support", "API access", "White-label reports"],
    cta: "Contact sales",
    highlight: false,
  },
];

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen">
      {/* Nav */}
      <nav className="sticky top-0 z-50 border-b border-slate-200 bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
              <Shield className="h-4 w-4" />
            </div>
            <span className="text-lg font-bold text-slate-900">GST Copilot</span>
          </div>
          <div className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex">
            <a href="#features" className="hover:text-slate-900">Features</a>
            <a href="#how-it-works" className="hover:text-slate-900">How it works</a>
            <a href="#pricing" className="hover:text-slate-900">Pricing</a>
          </div>
          <Link
            href="/dashboard"
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
          >
            Try Demo
          </Link>
        </div>
      </nav>

      <main className="flex-1">
        {/* Hero */}
        <section className="bg-gradient-to-b from-blue-50 to-white px-6 py-24 text-center">
          <div className="mx-auto max-w-4xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
              <Zap className="h-3 w-3" />
              AI-powered GST compliance for CAs &amp; SMEs
            </div>
            <h1 className="mt-4 text-5xl font-extrabold leading-tight tracking-tight text-slate-900 md:text-6xl">
              GST compliance that takes{" "}
              <span className="text-blue-600">minutes,</span>
              <br />not days
            </h1>
            <p className="mt-6 text-xl text-slate-600 max-w-2xl mx-auto">
              Parse invoices, detect GSTR-2B mismatches, and draft legally compliant notice replies — all powered by AI trained on the GST Act.
            </p>
            <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
              <Link
                href="/dashboard"
                className="flex items-center gap-2 rounded-xl bg-blue-600 px-8 py-4 text-base font-semibold text-white shadow-lg hover:bg-blue-700 transition-colors"
              >
                Try the demo free <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#pricing"
                className="rounded-xl border border-slate-300 bg-white px-8 py-4 text-base font-semibold text-slate-700 hover:border-slate-400 transition-colors"
              >
                See pricing
              </a>
            </div>
          </div>
        </section>

        {/* Stats */}
        <section className="border-y border-slate-200 bg-white px-6 py-12">
          <div className="mx-auto grid max-w-4xl grid-cols-2 gap-8 md:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="text-center">
                <div className="text-3xl font-extrabold text-blue-600">{s.value}</div>
                <div className="mt-1 text-sm text-slate-500">{s.label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Features */}
        <section id="features" className="px-6 py-24 bg-slate-50">
          <div className="mx-auto max-w-6xl">
            <div className="text-center mb-16">
              <h2 className="text-3xl font-bold text-slate-900">Everything you need for GST compliance</h2>
              <p className="mt-4 text-lg text-slate-600">Three AI tools, one platform — built specifically for Indian GST.</p>
            </div>
            <div className="grid gap-8 md:grid-cols-3">
              {features.map((f) => (
                <div key={f.title} className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
                    <f.icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900">{f.title}</h3>
                  <p className="mt-3 text-slate-600 text-sm leading-relaxed">{f.description}</p>
                  <ul className="mt-4 space-y-2">
                    {f.bullets.map((b) => (
                      <li key={b} className="flex items-center gap-2 text-sm text-slate-700">
                        <CheckCircle className="h-4 w-4 flex-shrink-0 text-green-500" />
                        {b}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="px-6 py-24 bg-white">
          <div className="mx-auto max-w-4xl">
            <div className="text-center mb-16">
              <h2 className="text-3xl font-bold text-slate-900">How it works</h2>
              <p className="mt-4 text-lg text-slate-600">No training needed. Just upload and get results.</p>
            </div>
            <div className="grid gap-10 md:grid-cols-3">
              {steps.map((s) => (
                <div key={s.step} className="text-center">
                  <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-blue-600 text-xl font-bold text-white">
                    {s.step}
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">{s.title}</h3>
                  <p className="mt-2 text-slate-600 text-sm">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="px-6 py-24 bg-slate-50">
          <div className="mx-auto max-w-6xl">
            <div className="text-center mb-16">
              <h2 className="text-3xl font-bold text-slate-900">Simple, transparent pricing</h2>
              <p className="mt-4 text-lg text-slate-600">Cancel anytime. No setup fees. GST-inclusive pricing.</p>
            </div>
            <div className="grid gap-8 md:grid-cols-3">
              {plans.map((p) => (
                <div
                  key={p.name}
                  className={`relative rounded-2xl p-8 ${
                    p.highlight
                      ? "border-2 border-blue-600 bg-blue-600 text-white shadow-xl scale-105"
                      : "border border-slate-200 bg-white text-slate-900"
                  }`}
                >
                  {p.highlight && (
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2 rounded-full bg-amber-400 px-4 py-1 text-xs font-bold text-amber-900">
                      MOST POPULAR
                    </div>
                  )}
                  <div className="mb-2 text-sm font-semibold uppercase tracking-wide opacity-75">{p.name}</div>
                  <div className="flex items-end gap-1">
                    <span className="text-4xl font-extrabold">{p.price}</span>
                    <span className="mb-1 text-lg opacity-75">{p.period}</span>
                  </div>
                  <p className={`mt-2 text-sm ${p.highlight ? "text-blue-100" : "text-slate-500"}`}>{p.description}</p>
                  <ul className="mt-6 space-y-3">
                    {p.features.map((feat) => (
                      <li key={feat} className="flex items-center gap-2 text-sm">
                        <CheckCircle className={`h-4 w-4 flex-shrink-0 ${p.highlight ? "text-blue-200" : "text-green-500"}`} />
                        {feat}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href="/dashboard"
                    className={`mt-8 block rounded-xl py-3 text-center text-sm font-semibold transition-colors ${
                      p.highlight
                        ? "bg-white text-blue-600 hover:bg-blue-50"
                        : "bg-blue-600 text-white hover:bg-blue-700"
                    }`}
                  >
                    {p.cta}
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Banner */}
        <section className="bg-blue-600 px-6 py-20 text-center text-white">
          <div className="mx-auto max-w-3xl">
            <Clock className="mx-auto mb-4 h-10 w-10 text-blue-200" />
            <h2 className="text-3xl font-bold">Stop spending hours on GST paperwork</h2>
            <p className="mt-4 text-lg text-blue-100">
              Join CAs and SMEs who process invoices, reconcile returns, and reply to notices in minutes.
            </p>
            <Link
              href="/dashboard"
              className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-8 py-4 text-base font-semibold text-blue-600 hover:bg-blue-50 transition-colors"
            >
              Try the demo — no signup needed <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white px-6 py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 text-center md:flex-row md:justify-between md:text-left">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-blue-600 text-white">
              <Shield className="h-3.5 w-3.5" />
            </div>
            <span className="font-bold text-slate-900">GST Copilot</span>
          </div>
          <p className="text-sm text-slate-500">
            AI-powered GST compliance for Indian CAs &amp; SMEs. Not a substitute for professional advice.
          </p>
          <p className="text-sm text-slate-400">© 2025 GST Copilot. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
