"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Boxes, ShieldAlert, DollarSign, Activity, Network, Settings as SettingsIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/resources", label: "Resources", icon: Boxes },
  { href: "/security", label: "Security", icon: ShieldAlert },
  { href: "/cost", label: "Cost", icon: DollarSign },
  { href: "/drift", label: "Drift", icon: Activity },
  { href: "/architecture", label: "Architecture", icon: Network },
  { href: "/settings", label: "Settings", icon: SettingsIcon },
];

export function Sidebar() {
  const path = usePathname();
  return (
    <aside className="w-60 h-screen sticky top-0 border-r border-[var(--border)] bg-[var(--bg-card)] flex flex-col">
      <div className="px-5 py-5 border-b border-[var(--border)]">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="size-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-base shadow-lg shadow-indigo-500/30">
            I
          </div>
          <div>
            <div className="text-sm font-semibold text-[var(--text)] tracking-tight">InfraLens</div>
            <div className="text-[10px] text-[var(--text-dim)] uppercase tracking-wider">IaC Intelligence</div>
          </div>
        </Link>
      </div>
      <nav className="flex-1 px-3 py-3 space-y-1">
        {NAV.map(item => {
          const active = item.href === "/" ? path === "/" : path.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                active
                  ? "bg-[var(--accent)]/15 text-[var(--accent)] border border-[var(--accent)]/20"
                  : "text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--bg-card-hover)] border border-transparent"
              )}
            >
              <Icon className="size-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="px-4 py-3 border-t border-[var(--border)] text-[10px] text-[var(--text-dim)]">
        Powered by Xiaomi MiMo
      </div>
    </aside>
  );
}
