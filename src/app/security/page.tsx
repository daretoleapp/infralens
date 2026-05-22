"use client";
import useSWR from "swr";
import { useState } from "react";
import { Card, SectionHeader, Skeleton, Badge, SourceBadge, Empty, KPI } from "@/components/ui";
import { useRepo, parseSlug } from "@/components/repo-context";
import { severityColor } from "@/lib/utils";
import type { Severity } from "@/lib/utils";
import { ShieldAlert, FileCode, ChevronDown } from "lucide-react";

const fetcher = (url: string) => fetch(url).then(r => r.json());

interface Finding {
  id: string;
  severity: Severity;
  rule: string;
  file: string;
  line?: number;
  message: string;
  fix: string;
}

export default function SecurityPage() {
  const { slug, ready } = useRepo();
  const { owner, name } = parseSlug(slug);
  const { data } = useSWR(ready ? `/api/security?owner=${owner}&name=${name}` : null, fetcher);
  const [filter, setFilter] = useState<Severity | "all">("all");
  const [expanded, setExpanded] = useState<string | null>(null);
  
  const findings: Finding[] = data?.findings ?? [];
  const filtered = filter === "all" ? findings : findings.filter(f => f.severity === filter);
  
  const sev: Record<Severity, number> = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
  for (const f of findings) sev[f.severity]++;
  
  return (
    <div className="space-y-6">
      <SectionHeader
        title="Security Findings"
        subtitle="IaC misconfigs detected via static rules + MiMo Pro reasoning."
        action={<SourceBadge source={data?.source} model={data?.model} />}
      />
      
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <KPI label="Risk Score" value={data ? `${data.summary?.riskScore ?? 0}` : <Skeleton className="h-8 w-12" />} hint="out of 100" />
        {(["critical", "high", "medium", "low"] as Severity[]).map(s => (
          <KPI key={s} label={s} value={sev[s]} hint={sev[s] === 1 ? "finding" : "findings"} />
        ))}
      </div>
      
      {data?.summary?.summary && (
        <Card className="border-[var(--accent)]/20 bg-gradient-to-br from-[var(--bg-card)] to-[var(--accent)]/5">
          <div className="flex items-start gap-3">
            <ShieldAlert className="size-5 text-[var(--accent)] mt-0.5 shrink-0" />
            <div>
              <p className="text-sm font-medium text-[var(--text)]">{data.summary.summary}</p>
              {data.summary.topConcerns && (
                <ul className="mt-2 space-y-1 text-xs text-[var(--text-muted)]">
                  {data.summary.topConcerns.map((c: string, i: number) => <li key={i}>· {c}</li>)}
                </ul>
              )}
            </div>
          </div>
        </Card>
      )}
      
      <div className="flex items-center gap-2">
        {(["all", "critical", "high", "medium", "low", "info"] as const).map(f => {
          const active = filter === f;
          const count = f === "all" ? findings.length : sev[f];
          return (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors capitalize ${active ? "bg-[var(--accent)]/15 text-[var(--accent)] border-[var(--accent)]/30" : "bg-[var(--bg-card)] text-[var(--text-muted)] border-[var(--border)] hover:border-[var(--border-hover)]"}`}
            >
              {f} <span className="ml-1 text-[var(--text-dim)]">{count}</span>
            </button>
          );
        })}
      </div>
      
      {!data ? (
        <div className="space-y-2">{[1, 2, 3].map(i => <Skeleton key={i} className="h-20" />)}</div>
      ) : filtered.length === 0 ? (
        <Empty icon={<ShieldAlert className="size-8" />} title="No findings at this severity" hint="Either nothing detected or filter excludes all." />
      ) : (
        <div className="space-y-2">
          {filtered.map(f => {
            const isOpen = expanded === f.id;
            return (
              <Card key={f.id} className={`p-0 hover:border-[var(--border-hover)] cursor-pointer overflow-hidden ${isOpen ? "border-[var(--accent)]/30" : ""}`}>
                <button onClick={() => setExpanded(isOpen ? null : f.id)} className="w-full p-4 text-left">
                  <div className="flex items-start gap-3">
                    <span className={`shrink-0 inline-flex items-center px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded border ${severityColor(f.severity)}`}>{f.severity}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-[var(--text)]">{f.rule}</p>
                        <Badge variant="outline">{f.id.split("-")[0]}</Badge>
                      </div>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5 truncate flex items-center gap-1.5">
                        <FileCode className="size-3" /> {f.file}{f.line ? `:${f.line}` : ""}
                      </p>
                    </div>
                    <ChevronDown className={`size-4 text-[var(--text-dim)] shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                  </div>
                </button>
                {isOpen && (
                  <div className="px-4 pb-4 pt-0 border-t border-[var(--border)] bg-[var(--bg-card-hover)]/30 fade-in">
                    <p className="text-xs uppercase tracking-wider text-[var(--text-dim)] font-semibold mt-3 mb-1">Issue</p>
                    <p className="text-sm text-[var(--text)] mb-3">{f.message}</p>
                    <p className="text-xs uppercase tracking-wider text-[var(--text-dim)] font-semibold mb-1">Suggested Fix</p>
                    <p className="text-sm text-[var(--text-muted)]">{f.fix}</p>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
