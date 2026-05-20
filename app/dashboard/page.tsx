"use client";

import { useState } from "react";
import {
  FileText, BarChart3, Mail, ClipboardList, Search,
  CheckSquare, RefreshCcw, AlertTriangle, MapPin, Calendar,
} from "lucide-react";
import InvoiceParser from "@/components/InvoiceParser";
import Reconciliation from "@/components/Reconciliation";
import NoticeDrafter from "@/components/NoticeDrafter";
import GSTRFilingPrep from "@/components/GSTRFilingPrep";
import HSNFinder from "@/components/HSNFinder";
import ITCEligibility from "@/components/ITCEligibility";
import ITCReversal from "@/components/ITCReversal";
import PenaltyCalculator from "@/components/PenaltyCalculator";
import PlaceOfSupply from "@/components/PlaceOfSupply";
import ComplianceCalendar from "@/components/ComplianceCalendar";
import UpgradeModal from "@/components/UpgradeModal";
import HistoryPanel from "@/components/HistoryPanel";
import UsageBadge from "@/components/UsageBadge";
import { AUTH_ENABLED } from "@/lib/auth-config";
import type { PlanId } from "@/lib/plans";

type ToolId =
  | "invoice" | "gstr_prep" | "notice" | "hsn"
  | "reconcile" | "itc_eligibility" | "itc_reversal"
  | "penalty" | "pos"
  | "calendar";

type Tool = {
  id: ToolId;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  ai?: boolean;
};

const CATEGORIES: { label: string; tools: Tool[] }[] = [
  {
    label: "AI-Powered Tools",
    tools: [
      { id: "invoice", icon: FileText, label: "Invoice Parser", desc: "Extract all GST fields from any invoice", ai: true },
      { id: "gstr_prep", icon: ClipboardList, label: "GSTR Filing Prep", desc: "Prepare GSTR-1 & 3B from your invoices", ai: true },
      { id: "notice", icon: Mail, label: "Notice Reply Drafter", desc: "Draft legally compliant GST notice replies", ai: true },
      { id: "hsn", icon: Search, label: "HSN / SAC Finder", desc: "Find HSN codes & GST rates by description", ai: true },
    ],
  },
  {
    label: "ITC Management",
    tools: [
      { id: "reconcile", icon: BarChart3, label: "GSTR-2B Reconciliation", desc: "Detect ITC mismatches against GSTR-2B", ai: true },
      { id: "itc_eligibility", icon: CheckSquare, label: "ITC Eligibility Checker", desc: "Check Section 17(5) blocked credits" },
      { id: "itc_reversal", icon: RefreshCcw, label: "Rule 42/43 Reversal", desc: "Calculate ITC reversal for mixed supply" },
    ],
  },
  {
    label: "Calculators",
    tools: [
      { id: "penalty", icon: AlertTriangle, label: "Penalty & Interest", desc: "Late fee + 18% interest calculator" },
      { id: "pos", icon: MapPin, label: "Place of Supply", desc: "Determine IGST vs CGST/SGST (IGST Act)" },
    ],
  },
  {
    label: "Planning",
    tools: [
      { id: "calendar", icon: Calendar, label: "Compliance Calendar", desc: "GSTR-1/3B/9 due dates + filing tracker" },
    ],
  },
];

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState<ToolId>("invoice");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [upgradePlan, setUpgradePlan] = useState<PlanId>("free");
  const [upgradeFeature, setUpgradeFeature] = useState("");
  const [usageKey, setUsageKey] = useState(0);
  const [historyKey, setHistoryKey] = useState(0);

  function handleLimitReached(plan: PlanId, feature: string) {
    setUpgradePlan(plan);
    setUpgradeFeature(feature);
    setUpgradeOpen(true);
  }

  function handleResultSaved() {
    setUsageKey((k) => k + 1);
    setHistoryKey((k) => k + 1);
  }

  return (
    <>
      {AUTH_ENABLED && (
        <div className="mb-4 flex items-center justify-between">
          <UsageBadge onUpgradeClick={() => setUpgradeOpen(true)} refreshKey={usageKey} />
          <button
            onClick={() => setHistoryOpen(true)}
            className="text-xs font-medium text-slate-500 hover:text-slate-700 underline underline-offset-2"
          >
            View history
          </button>
        </div>
      )}

      {/* Tool grid — categorised */}
      <div className="mb-6 space-y-5">
        {CATEGORIES.map((cat) => (
          <div key={cat.label}>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-widest text-slate-400">{cat.label}</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {cat.tools.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition-all ${
                    activeTab === t.id
                      ? "border-blue-500 bg-blue-50 shadow-sm"
                      : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm"
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg ${
                      activeTab === t.id ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    <t.icon className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1 flex-wrap">
                      <span
                        className={`text-xs font-semibold leading-tight ${
                          activeTab === t.id ? "text-blue-700" : "text-slate-900"
                        }`}
                      >
                        {t.label}
                      </span>
                      {t.ai && (
                        <span className="rounded bg-violet-100 px-1 py-px text-[9px] font-bold leading-none text-violet-600">
                          AI
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-[10px] leading-tight text-slate-500">{t.desc}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Active tool panel */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        {activeTab === "invoice" && (
          <InvoiceParser onLimitReached={handleLimitReached} onResultSaved={handleResultSaved} />
        )}
        {activeTab === "gstr_prep" && (
          <GSTRFilingPrep />
        )}
        {activeTab === "notice" && (
          <NoticeDrafter onLimitReached={handleLimitReached} onResultSaved={handleResultSaved} />
        )}
        {activeTab === "hsn" && <HSNFinder />}
        {activeTab === "reconcile" && (
          <Reconciliation onLimitReached={handleLimitReached} onResultSaved={handleResultSaved} />
        )}
        {activeTab === "itc_eligibility" && <ITCEligibility />}
        {activeTab === "itc_reversal" && <ITCReversal />}
        {activeTab === "penalty" && <PenaltyCalculator />}
        {activeTab === "pos" && <PlaceOfSupply />}
        {activeTab === "calendar" && <ComplianceCalendar />}
      </div>

      <HistoryPanel open={historyOpen} onClose={() => setHistoryOpen(false)} refreshKey={historyKey} />

      {upgradeOpen && (
        <UpgradeModal
          currentPlan={upgradePlan}
          featureBlocked={upgradeFeature}
          onClose={() => setUpgradeOpen(false)}
        />
      )}
    </>
  );
}
