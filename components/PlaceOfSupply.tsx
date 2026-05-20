"use client";

import { useState } from "react";
import { MapPin, CheckCircle } from "lucide-react";

const STATES = [
  "Andaman & Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar",
  "Chandigarh", "Chhattisgarh", "Dadra & Nagar Haveli and Daman & Diu", "Delhi", "Goa",
  "Gujarat", "Haryana", "Himachal Pradesh", "Jammu & Kashmir", "Jharkhand", "Karnataka",
  "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya",
  "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim",
  "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
];

const SERVICE_TYPES = [
  { id: "general_b2b", label: "General (B2B — registered recipient)", pos: "recipient" },
  { id: "general_b2c", label: "General (B2C — unregistered recipient)", pos: "supplier" },
  { id: "immovable", label: "Immovable property / construction", pos: "property" },
  { id: "restaurant", label: "Restaurant / catering / accommodation", pos: "supplier" },
  { id: "transport_goods", label: "Transportation of goods", pos: "recipient_or_dest" },
  { id: "transport_passenger", label: "Passenger transportation", pos: "origin" },
  { id: "event", label: "Event / conference / exhibition", pos: "event" },
  { id: "banking", label: "Banking / financial / insurance", pos: "recipient_or_supplier" },
  { id: "telecom", label: "Telecom / broadcasting", pos: "subscriber" },
];

type Result = {
  pos: string;
  taxType: "IGST" | "CGST+SGST";
  section: string;
  note: string;
};

function determinePos(
  supplyType: "goods" | "services",
  serviceTypeId: string,
  supplierState: string,
  recipientState: string,
  propertyState: string,
): Result {
  if (supplyType === "goods") {
    const same = supplierState === recipientState;
    return {
      pos: recipientState || supplierState,
      taxType: same ? "CGST+SGST" : "IGST",
      section: "Section 10(1)(a) IGST Act",
      note: same
        ? "Intra-state supply — levy CGST + SGST"
        : "Inter-state supply — levy IGST",
    };
  }

  const st = SERVICE_TYPES.find((s) => s.id === serviceTypeId);
  let pos = supplierState;
  let section = "Section 12(2) IGST Act";
  let note = "";

  switch (serviceTypeId) {
    case "general_b2b":
      pos = recipientState;
      section = "Section 12(2)(b) IGST Act";
      note = "For B2B services, POS is location of registered recipient.";
      break;
    case "general_b2c":
      pos = supplierState;
      section = "Section 12(2)(a) IGST Act";
      note = "For B2C services, POS is location of supplier.";
      break;
    case "immovable":
      pos = propertyState || recipientState;
      section = "Section 12(3) IGST Act";
      note = "POS is where the immovable property is located, regardless of where parties are located.";
      break;
    case "restaurant":
      pos = supplierState;
      section = "Section 12(4) IGST Act";
      note = "For restaurant/catering services, POS is where service is actually performed.";
      break;
    case "transport_goods":
      pos = recipientState || supplierState;
      section = "Section 12(8) IGST Act";
      note = "For GTA, POS is location of registered recipient (if registered) or origin of goods.";
      break;
    case "transport_passenger":
      pos = supplierState;
      section = "Section 12(9) IGST Act";
      note = "POS is where the passenger embarks for continuous journey.";
      break;
    case "event":
      pos = propertyState || supplierState;
      section = "Section 12(7) IGST Act";
      note = "POS is where the event is actually held.";
      break;
    case "banking":
      pos = recipientState || supplierState;
      section = "Section 12(12) IGST Act";
      note = "POS is location of recipient. If not determinable, location of supplier.";
      break;
    case "telecom":
      pos = recipientState;
      section = "Section 12(11) IGST Act";
      note = "POS is location of subscriber/billing address.";
      break;
  }

  const same = pos === supplierState;
  return {
    pos,
    taxType: same ? "CGST+SGST" : "IGST",
    section,
    note: note || `POS: ${st?.label}`,
  };
}

export default function PlaceOfSupply() {
  const [supplyType, setSupplyType] = useState<"goods" | "services">("services");
  const [serviceType, setServiceType] = useState("general_b2b");
  const [supplierState, setSupplierState] = useState("Maharashtra");
  const [recipientState, setRecipientState] = useState("Delhi");
  const [propertyState, setPropertyState] = useState("Goa");
  const [result, setResult] = useState<Result | null>(null);

  function determine() {
    setResult(determinePos(supplyType, serviceType, supplierState, recipientState, propertyState));
  }

  const needsPropertyState = ["immovable", "event"].includes(serviceType);

  return (
    <div className="p-8">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-slate-900">Place of Supply Determiner</h2>
        <p className="text-sm text-slate-500 mt-1">
          Determine whether IGST or CGST/SGST applies based on IGST Act rules.
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">Type of Supply</label>
          <div className="flex gap-3">
            {(["goods", "services"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setSupplyType(t)}
                className={`rounded-lg px-4 py-2 text-sm font-medium capitalize transition-colors ${
                  supplyType === t ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {supplyType === "services" && (
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Service Category</label>
            <select
              value={serviceType}
              onChange={(e) => setServiceType(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              {SERVICE_TYPES.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Supplier State</label>
            <select
              value={supplierState}
              onChange={(e) => setSupplierState(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              {STATES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Recipient State</label>
            <select
              value={recipientState}
              onChange={(e) => setRecipientState(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              {STATES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          {needsPropertyState && (
            <div className="md:col-span-2">
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                {serviceType === "immovable" ? "Property Location (State)" : "Event Location (State)"}
              </label>
              <select
                value={propertyState}
                onChange={(e) => setPropertyState(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
              >
                {STATES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
          )}
        </div>

        <button
          onClick={determine}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
        >
          <MapPin className="h-4 w-4" />
          Determine place of supply
        </button>
      </div>

      {result && (
        <div className="mt-8 space-y-4">
          <div className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-green-600" />
            <span className="font-semibold text-slate-700">Result</span>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="text-xs text-slate-500">Place of Supply</div>
              <div className="mt-1 text-lg font-bold text-slate-900">{result.pos}</div>
            </div>
            <div className={`rounded-xl border p-4 ${result.taxType === "IGST" ? "border-violet-200 bg-violet-50" : "border-blue-200 bg-blue-50"}`}>
              <div className="text-xs text-slate-500">Tax to Levy</div>
              <div className={`mt-1 text-xl font-bold ${result.taxType === "IGST" ? "text-violet-700" : "text-blue-700"}`}>
                {result.taxType}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="text-xs text-slate-500">Legal Reference</div>
              <div className="mt-1 text-sm font-semibold text-slate-900">{result.section}</div>
            </div>
          </div>

          <div className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-800">
            {result.note}
          </div>
        </div>
      )}
    </div>
  );
}
