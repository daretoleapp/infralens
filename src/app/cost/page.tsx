"use client";
import useSWR from "swr";
import { Card, CardTitle, SectionHeader, Skeleton, Badge, KPI, SourceBadge, Empty } from "@/components/ui";
import { useRepo, parseSlug } from "@/components/repo-context";
import { formatNumber } from "@/lib/utils";
import { DollarSign, TrendingDown, Zap } from "lucide-react";
import { Treemap, ResponsiveContainer, Tooltip } from "recharts";

const fetcher = (url: string) => fetch(url).then(r => r.json());

const CAT_COLORS: Record<string, string> = {
  compute: "#7c3aed",
  storage: "#0ea5e9",
  network: "#06b6d4",
  database: "#dc2626",
  other: "#6366f1",
};

export default function CostPage() {
  const { slug, ready } = useRepo();
  const { owner, name } = parseSlug(slug);
  const { data } = useSWR(ready ? `/api/cost?owner=${owner}&name=${name}` : null, fetcher);
  
  const treemapData = (data?.hotspots || []).map((h: { resource: string; estimatedMonthly: number; category: string }) => ({
    name: h.resource,
    size: h.estimatedMonthly,
    fill: CAT_COLORS[h.category] || "#6366f1",
  }));
  
  return (
    <div className="space-y-6">
      <SectionHeader
        title="Cost Analysis"
        subtitle="Estimated monthly spend + MiMo Pro optimization recommendations."
        action={<SourceBadge source={data?.source} model={data?.model} />}
      />
      
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KPI label="Monthly Estimate" value={data ? `$${formatNumber(data.summary?.monthlyEstimate ?? 0)}` : <Skeleton className="h-8 w-20" />} hint="rough order-of-magnitude" />
        <KPI label="Cost Hotspots" value={data ? data.hotspots?.length ?? 0 : <Skeleton className="h-8 w-12" />} hint="resource categories" />
        <KPI label="Files Scanned" value={data ? data.filesScanned ?? 0 : <Skeleton className="h-8 w-12" />} />
        <KPI label="Optimizations" value={data ? data.summary?.optimizations?.length ?? 0 : <Skeleton className="h-8 w-12" />} hint="suggestions" />
      </div>
      
      {data?.summary?.topRisk && (
        <Card className="border-amber-500/20 bg-gradient-to-br from-[var(--bg-card)] to-amber-500/5">
          <div className="flex items-start gap-3">
            <Zap className="size-5 text-amber-400 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs uppercase tracking-wider text-amber-400 font-semibold">Top Risk</p>
              <p className="text-sm text-[var(--text)] mt-1">{data.summary.topRisk}</p>
            </div>
          </div>
        </Card>
      )}
      
      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardTitle>Cost Distribution</CardTitle>
          {treemapData.length > 0 ? (
            <div className="h-72">
              <ResponsiveContainer>
                <Treemap data={treemapData} dataKey="size" stroke="#0a0e1a" fill="#6366f1" content={<CustomTreemapCell />}>
                  <Tooltip
                    contentStyle={{ background: "#11162a", border: "1px solid #1f2740", borderRadius: 8, fontSize: 12 }}
                    formatter={(v: unknown, _name: unknown, ctx: unknown) => {
                      const p = (ctx as { payload?: { name?: string } })?.payload;
                      return [`$${v}/mo`, p?.name ?? ""];
                    }}
                  />
                </Treemap>
              </ResponsiveContainer>
            </div>
          ) : data ? (
            <Empty icon={<DollarSign className="size-8" />} title="No cost-bearing resources detected" hint="This repo doesn't appear to define billable cloud resources." />
          ) : <Skeleton className="h-72" />}
        </Card>
        
        <Card>
          <CardTitle action={<SourceBadge source={data?.source} model={data?.model} />}>Optimizations</CardTitle>
          {data?.summary?.optimizations ? (
            <div className="space-y-3">
              {data.summary.optimizations.map((o: { title: string; savings: number; effort: string }, i: number) => (
                <div key={i} className="border border-[var(--border)] rounded-lg p-3 hover:border-[var(--border-hover)]">
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <p className="text-sm font-medium text-[var(--text)] flex-1">{o.title}</p>
                    <Badge variant={o.effort === "low" ? "success" : o.effort === "medium" ? "warn" : "danger"}>{o.effort}</Badge>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs">
                    <TrendingDown className="size-3 text-emerald-400" />
                    <span className="text-emerald-400 font-medium">${formatNumber(o.savings)}/mo savings</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-2">{[1, 2, 3].map(i => <Skeleton key={i} className="h-16" />)}</div>
          )}
        </Card>
      </div>
      
      <Card>
        <CardTitle>Cost Hotspots</CardTitle>
        {data?.hotspots ? (
          data.hotspots.length === 0 ? (
            <Empty icon={<DollarSign className="size-8" />} title="No hotspots identified" />
          ) : (
            <div className="space-y-2">
              {data.hotspots.map((h: { resource: string; category: string; estimatedMonthly: number; reasoning: string; paths: string[] }) => (
                <div key={h.resource} className="border border-[var(--border)] rounded-lg p-3">
                  <div className="flex items-center justify-between mb-1.5">
                    <p className="text-sm font-medium text-[var(--text)]">{h.resource}</p>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="capitalize">{h.category}</Badge>
                      <span className="text-sm font-mono text-[var(--text)] font-semibold">${h.estimatedMonthly}/mo</span>
                    </div>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] mb-1.5">{h.reasoning}</p>
                  <div className="flex flex-wrap gap-1">
                    {h.paths.slice(0, 3).map(p => (
                      <code key={p} className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-card-hover)] text-[var(--text-muted)] font-mono">{p}</code>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          <div className="space-y-2">{[1, 2, 3].map(i => <Skeleton key={i} className="h-20" />)}</div>
        )}
      </Card>
    </div>
  );
}

interface TMProps {
  x?: number; y?: number; width?: number; height?: number;
  payload?: { name?: string; size?: number; fill?: string };
  name?: string; size?: number; fill?: string;
}
function CustomTreemapCell(props: TMProps) {
  const { x = 0, y = 0, width = 0, height = 0 } = props;
  const fill = props.fill || props.payload?.fill || "#6366f1";
  const name = props.name || props.payload?.name || "";
  return (
    <g>
      <rect x={x} y={y} width={width} height={height} fill={fill} stroke="#0a0e1a" strokeWidth={2} rx={4} />
      {width > 60 && height > 30 && (
        <text x={x + 8} y={y + 18} fill="#fff" fontSize={11} fontWeight={500}>
          {name.length > 18 ? name.slice(0, 18) + "…" : name}
        </text>
      )}
    </g>
  );
}
