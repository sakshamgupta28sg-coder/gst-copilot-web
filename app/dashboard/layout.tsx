"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Shield, Wrench, Users, Key } from "lucide-react";
import { ClientProvider } from "@/lib/client-context";
import ClientSwitcher from "@/components/ClientSwitcher";
import { AUTH_ENABLED } from "@/lib/auth-config";

const NAV = [
  { href: "/dashboard", label: "Tools", icon: Wrench, exact: true },
  { href: "/dashboard/clients", label: "Clients", icon: Users, exact: false },
  { href: "/dashboard/api-keys", label: "API Keys", icon: Key, exact: false },
];

function DashboardNav() {
  const pathname = usePathname();

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-6">
        {/* Top bar */}
        <div className="flex items-center justify-between py-3">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-blue-600 text-white">
              <Shield className="h-3.5 w-3.5" />
            </div>
            <span className="font-bold text-slate-900">GST Copilot</span>
          </Link>

          <div className="flex items-center gap-3">
            <ClientSwitcher />
            {!AUTH_ENABLED && (
              <div className="hidden sm:flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">
                Demo mode
              </div>
            )}
            {AUTH_ENABLED && <DashboardAuthButtons />}
          </div>
        </div>

        {/* Sub-nav tabs */}
        <nav className="flex gap-1 -mb-px">
          {NAV.map((item) => {
            const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "border-blue-600 text-blue-600"
                    : "border-transparent text-slate-500 hover:text-slate-700"
                }`}
              >
                <item.icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

function DashboardAuthButtons() {
  const { UserButton } = require("@clerk/nextjs");
  return <UserButton />;
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClientProvider>
      <div className="flex flex-col min-h-screen bg-slate-50">
        <DashboardNav />
        <main className="flex-1 px-6 py-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </ClientProvider>
  );
}
