"use client";
import useSWR from "swr";
import { Card, CardTitle, SectionHeader, Skeleton, Badge, KPI, SourceBadge } from "@/components/ui";
import { useRepo, parseSlug } from "@/components/repo-context";
import { Activity, Clock, AlertTriangle, CheckCircle2 } from "lucide-react";

const fetcher = (url: string) => fetch(url).then(r => r.json());

export default function DriftPage() {
  const { slug, ready } = useRepo();
  const { owner, name } = parseSlug(slug);
  const { data } = useSWR(ready ? `/api/drift?owner=${owner}&name=${name}` : null, fetcher);
  
  const risk: "low" | "medium" | "high" | "—" = data?.summary?.driftRisk ?? "—";
  const riskBadge: "success" | "warn" | "danger" | "default" =
    risk === "low" ? "success" : risk === "medium" ? "warn" : risk === "high" ? "danger" : "default";
  
  return (
    <div className="space-y-6">
      <SectionHeader
        title="Drift Analysis"
        subtitle="Configuration drift assessment + remediation plan via MiMo Pro reasoning."
        action={<SourceBadge source={data?.source} model={data?.model} />}
      />
      
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KPI label="Drift Risk" value={data ? <span className="capitalize">{risk}</span> : <Skeleton className="h-8 w-16" />} />
        <KPI label="Days Since Push" value={data ? data.daysSincePush ?? 0 : <Skeleton className="h-8 w-12" />} hint="lower = active" />
        <KPI label="IaC Files" value={data ? data.drift?.totalIaC ?? 0 : <Skeleton className="h-8 w-12" />} />
        <KPI label="Remediation Steps" value={data ? data.summary?.remediationSteps?.length ?? 0 : <Skeleton className="h-8 w-12" />} />
      </div>
      
      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardTitle action={<SourceBadge source={data?.source} model={data?.model} />}>Drift Reasoning</CardTitle>
          {data?.summary ? (
            <>
              <div className="flex items-start gap-3 mb-4">
                <div className={`size-10 rounded-lg flex items-center justify-center shrink-0 ${
                  risk === "high" ? "bg-red-500/10 text-red-400" :
                  risk === "medium" ? "bg-amber-500/10 text-amber-400" :
                  "bg-emerald-500/10 text-emerald-400"
                }`}>
                  {risk === "high" ? <AlertTriangle className="size-5" /> : risk === "medium" ? <Activity className="size-5" /> : <CheckCircle2 className="size-5" />}
                </div>
                <div className="flex-1">
                  <Badge variant={riskBadge}>{risk} risk</Badge>
                  <p className="text-sm text-[var(--text)] mt-2">{data.summary.reasoning}</p>
                </div>
              </div>
              
              <div className="border-t border-[var(--border)] pt-4">
                <p className="text-xs uppercase tracking-wider text-[var(--text-dim)] font-semibold mb-3">Remediation Plan</p>
                <ol className="space-y-2">
                  {data.summary.remediationSteps?.map((s: string, i: number) => (
                    <li key={i} className="flex items-start gap-3">
                      <span className="size-5 rounded bg-[var(--accent)]/15 text-[var(--accent)] text-xs font-semibold flex items-center justify-center shrink-0">{i + 1}</span>
                      <p className="text-sm text-[var(--text-muted)]">{s}</p>
                    </li>
                  ))}
                </ol>
              </div>
            </>
          ) : (
            <div className="space-y-3"><Skeleton className="h-20" /><Skeleton className="h-32" /></div>
          )}
        </Card>
        
        <Card>
          <CardTitle>IaC Mix</CardTitle>
          {data?.drift?.byKind ? (
            <div className="space-y-2.5">
              {Object.entries(data.drift.byKind).filter(([, n]) => (n as number) > 0).map(([kind, n]) => (
                <div key={kind} className="flex items-center justify-between">
                  <span className="text-sm capitalize text-[var(--text)]">{kind}</span>
                  <span className="text-sm font-mono text-[var(--text-muted)]">{n as number}</span>
                </div>
              ))}
            </div>
          ) : (
            <Skeleton className="h-32" />
          )}
        </Card>
      </div>
      
      <Card>
        <CardTitle>Repository Activity</CardTitle>
        <div className="grid md:grid-cols-3 gap-4">
          <div className="flex items-start gap-3 p-3 border border-[var(--border)] rounded-lg">
            <Clock className="size-5 text-[var(--text-muted)] mt-0.5 shrink-0" />
            <div>
              <p className="text-xs uppercase tracking-wider text-[var(--text-dim)] font-semibold">Last Push</p>
              <p className="text-sm text-[var(--text)] mt-0.5">{data?.lastPush ? new Date(data.lastPush).toLocaleString() : "—"}</p>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">{data?.daysSincePush ?? "—"} days ago</p>
            </div>
          </div>
          <div className="flex items-start gap-3 p-3 border border-[var(--border)] rounded-lg">
            <Activity className="size-5 text-[var(--text-muted)] mt-0.5 shrink-0" />
            <div>
              <p className="text-xs uppercase tracking-wider text-[var(--text-dim)] font-semibold">Cadence</p>
              <p className="text-sm text-[var(--text)] mt-0.5 capitalize">
                {data?.daysSincePush == null ? "—" :
                  data.daysSincePush <= 7 ? "Active" :
                  data.daysSincePush <= 30 ? "Steady" :
                  data.daysSincePush <= 90 ? "Slowing" : "Stale"}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 p-3 border border-[var(--border)] rounded-lg">
            <AlertTriangle className="size-5 text-[var(--text-muted)] mt-0.5 shrink-0" />
            <div>
              <p className="text-xs uppercase tracking-wider text-[var(--text-dim)] font-semibold">Verdict</p>
              <p className="text-sm text-[var(--text)] mt-0.5 capitalize">{risk}</p>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
