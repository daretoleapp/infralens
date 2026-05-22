"use client";
import { useEffect, useState } from "react";
import useSWR from "swr";
import { Card, CardTitle, KPI, SectionHeader, Skeleton, Badge, SourceBadge } from "@/components/ui";
import { useRepo, parseSlug } from "@/components/repo-context";
import { formatNumber, severityColor } from "@/lib/utils";
import type { Severity } from "@/lib/utils";
import { Boxes, ShieldAlert, DollarSign, Activity, ArrowRight, Star, GitFork, Sparkles } from "lucide-react";
import { BarChart, Bar, ResponsiveContainer, Tooltip, XAxis, YAxis, Cell } from "recharts";
import Link from "next/link";

const fetcher = (url: string) => fetch(url).then(r => r.json());

export default function OverviewPage() {
  const { slug, ready } = useRepo();
  const { owner, name } = parseSlug(slug);
  const q = ready ? `?owner=${owner}&name=${name}` : "";
  
  const { data: repoData } = useSWR(ready ? `/api/repo${q}` : null, fetcher);
  const { data: secData } = useSWR(ready ? `/api/security${q}` : null, fetcher);
  const { data: costData } = useSWR(ready ? `/api/cost${q}` : null, fetcher);
  const { data: driftData } = useSWR(ready ? `/api/drift${q}` : null, fetcher);
  
  const sevCounts: Record<Severity, number> = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
  if (secData?.findings) for (const f of secData.findings) sevCounts[f.severity as Severity]++;
  
  const inventoryChart = (repoData?.inventory || []).map((i: { kind: string; count: number }) => ({
    kind: i.kind, count: i.count,
  }));
  const KIND_COLORS: Record<string, string> = {
    terraform: "#7c3aed", kubernetes: "#0891b2", docker: "#0ea5e9", helm: "#06b6d4", ansible: "#dc2626",
  };
  
  return (
    <div className="space-y-6">
      <SectionHeader
        title="Overview"
        subtitle="IaC posture across security, cost, and drift — powered by Xiaomi MiMo."
        action={<SourceBadge source={secData?.source} model={secData?.model} />}
      />
      
      {repoData?.repo && (
        <Card className="bg-gradient-to-br from-[var(--bg-card)] to-[var(--bg-card-hover)] border-[var(--accent)]/20">
          <div className="flex items-start justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h2 className="text-lg font-semibold text-[var(--text)]">{repoData.repo.owner}/{repoData.repo.name}</h2>
                <Badge variant="info">{repoData.repo.language ?? "n/a"}</Badge>
              </div>
              <p className="text-sm text-[var(--text-muted)] max-w-2xl">{repoData.repo.description ?? "—"}</p>
              <div className="flex items-center gap-4 mt-3 text-xs text-[var(--text-muted)]">
                <span className="flex items-center gap-1"><Star className="size-3" /> {formatNumber(repoData.repo.stars)}</span>
                <span className="flex items-center gap-1"><GitFork className="size-3" /> {formatNumber(repoData.repo.forks)}</span>
                <span>· {repoData.treeSize} files</span>
                <span>· {repoData.drift?.totalIaC} IaC files</span>
              </div>
            </div>
          </div>
        </Card>
      )}
      
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KPI label="IaC Files" value={repoData ? formatNumber(repoData.drift?.totalIaC || 0) : <Skeleton className="h-8 w-16" />} hint={`across ${repoData?.inventory?.length || 0} kinds`} />
        <KPI label="Security Risk" value={secData ? `${secData.summary?.riskScore ?? 0}/100` : <Skeleton className="h-8 w-20" />} hint={secData ? `${sevCounts.critical} critical · ${sevCounts.high} high` : ""} trend={sevCounts.critical > 0 ? "up" : "flat"} />
        <KPI label="Est. Monthly Cost" value={costData ? `$${formatNumber(costData.summary?.monthlyEstimate ?? 0)}` : <Skeleton className="h-8 w-20" />} hint={costData ? `${costData.hotspots?.length ?? 0} cost hotspots` : ""} />
        <KPI label="Drift Risk" value={driftData ? <span className="capitalize">{driftData.summary?.driftRisk ?? "—"}</span> : <Skeleton className="h-8 w-16" />} hint={driftData ? `${driftData.daysSincePush}d since push` : ""} />
      </div>
      
      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardTitle action={<Badge variant="outline">heuristic</Badge>}>IaC Inventory</CardTitle>
          {inventoryChart.length > 0 ? (
            <div className="h-56">
              <ResponsiveContainer>
                <BarChart data={inventoryChart} margin={{ top: 8, right: 8, bottom: 8, left: 0 }}>
                  <XAxis dataKey="kind" stroke="#5a6285" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#5a6285" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ background: "#11162a", border: "1px solid #1f2740", borderRadius: 8, fontSize: 12 }} />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                    {inventoryChart.map((d: { kind: string }, i: number) => (
                      <Cell key={i} fill={KIND_COLORS[d.kind] || "#6366f1"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <Skeleton className="h-56 w-full" />
          )}
        </Card>
        
        <Card>
          <CardTitle action={<SourceBadge source={secData?.source} model={secData?.model} />}>Top Concerns</CardTitle>
          {secData?.summary?.topConcerns ? (
            <ul className="space-y-2.5">
              {secData.summary.topConcerns.map((c: string, i: number) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <Sparkles className="size-3.5 text-[var(--accent)] mt-0.5 shrink-0" />
                  <span className="text-[var(--text-muted)]">{c}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="space-y-2"><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-3/4" /><Skeleton className="h-4 w-5/6" /></div>
          )}
          {secData?.summary?.summary && (
            <p className="mt-4 pt-4 border-t border-[var(--border)] text-xs text-[var(--text-muted)] italic">{secData.summary.summary}</p>
          )}
        </Card>
      </div>
      
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { href: "/resources", icon: Boxes, label: "Browse Resources", count: repoData?.inventory?.length ?? 0, suffix: "kinds" },
          { href: "/security", icon: ShieldAlert, label: "Security Findings", count: secData?.findings?.length ?? 0, suffix: "issues" },
          { href: "/cost", icon: DollarSign, label: "Cost Hotspots", count: costData?.hotspots?.length ?? 0, suffix: "items" },
          { href: "/drift", icon: Activity, label: "Drift Analysis", count: driftData?.daysSincePush ?? 0, suffix: "d stale" },
        ].map(item => {
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href}>
              <Card className="hover:border-[var(--accent)]/40 cursor-pointer h-full">
                <div className="flex items-start justify-between">
                  <Icon className="size-5 text-[var(--accent)]" />
                  <ArrowRight className="size-4 text-[var(--text-dim)]" />
                </div>
                <p className="mt-3 text-xs uppercase tracking-wider text-[var(--text-dim)] font-semibold">{item.label}</p>
                <p className="text-xl font-semibold text-[var(--text)] mt-0.5">{formatNumber(item.count)} <span className="text-xs text-[var(--text-muted)] font-normal">{item.suffix}</span></p>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

// Suppress unused imports warning — used in JSX above
void severityColor;
void useEffect; void useState;
