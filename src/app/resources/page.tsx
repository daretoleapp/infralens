"use client";
import useSWR from "swr";
import { Card, CardTitle, SectionHeader, Skeleton, Badge, Empty } from "@/components/ui";
import { useRepo, parseSlug } from "@/components/repo-context";
import { Folder, FileCode, Boxes } from "lucide-react";

const fetcher = (url: string) => fetch(url).then(r => r.json());

const KIND_COLORS: Record<string, string> = {
  terraform: "purple",
  kubernetes: "info",
  docker: "info",
  helm: "info",
  ansible: "danger",
};

export default function ResourcesPage() {
  const { slug, ready } = useRepo();
  const { owner, name } = parseSlug(slug);
  const { data, isLoading } = useSWR(
    ready ? `/api/resources?owner=${owner}&name=${name}` : null,
    fetcher
  );
  
  return (
    <div className="space-y-6">
      <SectionHeader
        title="Resources"
        subtitle="IaC file inventory grouped by kind and folder. Heuristic scan, no AI."
        action={<Badge variant="outline">heuristic</Badge>}
      />
      
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {(data?.inventory || (isLoading ? [1, 2, 3, 4, 5] : [])).map((item: { kind?: string; count?: number; paths?: string[] } | number, i: number) => {
          if (typeof item === "number") {
            return <Card key={i}><Skeleton className="h-16" /></Card>;
          }
          return (
            <Card key={item.kind} className="hover:border-[var(--accent)]/40">
              <div className="flex items-center justify-between mb-2">
                <Boxes className="size-4 text-[var(--text-muted)]" />
                <Badge variant={(KIND_COLORS[item.kind!] as "purple" | "info" | "danger") || "default"}>{item.kind}</Badge>
              </div>
              <p className="text-2xl font-semibold text-[var(--text)]">{item.count}</p>
              <p className="text-[10px] uppercase tracking-wider text-[var(--text-dim)] mt-1">files</p>
            </Card>
          );
        })}
      </div>
      
      <Card>
        <CardTitle>Folders Breakdown</CardTitle>
        {data?.folders ? (
          data.folders.length === 0 ? (
            <Empty icon={<Folder className="size-8" />} title="No IaC files detected" hint="This repo has no Terraform, Kubernetes, or Docker files we can recognize." />
          ) : (
            <div className="space-y-1.5 max-h-[600px] overflow-y-auto">
              {data.folders.map((f: { folder: string; count: number; kinds: Record<string, number> }) => (
                <div key={f.folder} className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-[var(--bg-card-hover)] transition-colors">
                  <Folder className="size-4 text-[var(--text-dim)] shrink-0" />
                  <span className="font-mono text-xs text-[var(--text)] flex-1 truncate">{f.folder}</span>
                  <div className="flex items-center gap-1.5">
                    {Object.entries(f.kinds).filter(([, n]) => n > 0).map(([kind, n]) => (
                      <Badge key={kind} variant={(KIND_COLORS[kind] as "purple" | "info" | "danger") || "default"}>{kind} · {n}</Badge>
                    ))}
                  </div>
                  <span className="text-xs text-[var(--text-muted)] tabular-nums w-10 text-right">{f.count}</span>
                </div>
              ))}
            </div>
          )
        ) : (
          <div className="space-y-2">
            {[1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-10" />)}
          </div>
        )}
      </Card>
    </div>
  );
}

void FileCode;
