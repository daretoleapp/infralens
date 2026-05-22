"use client";
import { useRepo } from "./repo-context";
import { DEMO_REPOS } from "@/lib/demos";
import { ChevronDown, GitBranch } from "lucide-react";
import { useState } from "react";

export function RepoSelector() {
  const { slug, setSlug, ready } = useRepo();
  const [open, setOpen] = useState(false);
  const current = DEMO_REPOS.find(d => d.slug === slug);
  
  if (!ready) return null;
  
  return (
    <div className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-2 px-3 py-1.5 text-sm rounded-lg bg-[var(--bg-card)] border border-[var(--border)] hover:border-[var(--border-hover)] transition-colors min-w-[260px]"
      >
        <GitBranch className="size-4 text-[var(--text-muted)]" />
        <span className="font-medium text-[var(--text)] truncate flex-1 text-left">{current?.label ?? slug}</span>
        <ChevronDown className="size-4 text-[var(--text-muted)]" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute top-full mt-1 right-0 w-[340px] z-20 bg-[var(--bg-card)] border border-[var(--border)] rounded-lg shadow-2xl overflow-hidden">
            <div className="px-3 py-2 text-[10px] uppercase tracking-wider text-[var(--text-dim)] border-b border-[var(--border)] font-semibold">Demo Repositories</div>
            {DEMO_REPOS.map(d => (
              <button
                key={d.slug}
                onClick={() => { setSlug(d.slug); setOpen(false); }}
                className={`w-full px-3 py-2.5 text-left hover:bg-[var(--bg-card-hover)] transition-colors block ${d.slug === slug ? "bg-[var(--bg-card-hover)]" : ""}`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-[var(--text)]">{d.label}</span>
                  <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-[var(--accent)]/10 text-[var(--accent)] border border-[var(--accent)]/20">{d.category}</span>
                </div>
                <div className="text-xs text-[var(--text-muted)] mt-0.5 truncate">{d.description}</div>
                <div className="text-[10px] text-[var(--text-dim)] mt-0.5 font-mono">{d.slug}</div>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
