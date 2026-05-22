"use client";
import { useState, useRef, type ChangeEvent, type DragEvent } from "react";
import { Card, CardTitle, SectionHeader, Skeleton, Badge, Button, SourceBadge, Empty, Textarea } from "@/components/ui";
import { Network, Upload, ImageIcon, Loader2, CheckCircle2, AlertTriangle, Lightbulb } from "lucide-react";

interface CritiqueResp {
  critique: {
    overallScore: number;
    strengths: string[];
    gaps: string[];
    suggestions: string[];
  };
  source: "mimo" | "corpus";
  model: string | null;
}

export default function ArchitecturePage() {
  const [, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [context, setContext] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CritiqueResp | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  
  function handleFile(f: File) {
    if (!f.type.startsWith("image/")) { setError("Please upload an image file (PNG, JPG, SVG)."); return; }
    if (f.size > 1_500_000) { setError("Image too large (max 1.5MB)."); return; }
    setError(null);
    setFile(f);
    const reader = new FileReader();
    reader.onload = e => setPreview(e.target?.result as string);
    reader.readAsDataURL(f);
  }
  
  function onChange(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) handleFile(f);
  }
  
  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDrag(false);
    const f = e.dataTransfer.files?.[0];
    if (f) handleFile(f);
  }
  
  async function critique() {
    if (!preview) return;
    setLoading(true); setError(null); setResult(null);
    try {
      const res = await fetch("/api/arch-critique", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dataUrl: preview, context: context.trim() || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Critique failed");
      setResult(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }
  
  return (
    <div className="space-y-6">
      <SectionHeader
        title="Architecture Critique"
        subtitle="Upload a diagram and get a multimodal review from MiMo VL."
        action={result ? <SourceBadge source={result.source} model={result.model} /> : <Badge variant="purple">MiMo VL</Badge>}
      />
      
      <div className="grid lg:grid-cols-2 gap-4">
        <Card>
          <CardTitle>Upload Diagram</CardTitle>
          
          <div
            onDragOver={e => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={onDrop}
            onClick={() => inputRef.current?.click()}
            className={`relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${drag ? "border-[var(--accent)] bg-[var(--accent)]/5" : "border-[var(--border)] hover:border-[var(--border-hover)]"}`}
          >
            {preview ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={preview} alt="Diagram preview" className="max-h-72 mx-auto rounded-lg" />
                <p className="text-xs text-[var(--text-muted)] mt-3">Click or drag a different file to replace.</p>
              </>
            ) : (
              <>
                <Upload className="size-10 text-[var(--text-dim)] mx-auto" />
                <p className="text-sm text-[var(--text)] mt-3 font-medium">Drop diagram here</p>
                <p className="text-xs text-[var(--text-muted)] mt-1">PNG, JPG, or SVG · max 1.5MB</p>
              </>
            )}
            <input ref={inputRef} type="file" accept="image/*" onChange={onChange} className="hidden" />
          </div>
          
          {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
          
          <div className="mt-4">
            <label className="block text-xs uppercase tracking-wider text-[var(--text-dim)] font-semibold mb-1.5">Optional Context</label>
            <Textarea
              value={context}
              onChange={e => setContext(e.target.value)}
              placeholder="e.g. AWS production VPC with private subnets, RDS, EKS cluster…"
              rows={3}
            />
          </div>
          
          <Button onClick={critique} disabled={!preview || loading} className="mt-4 w-full">
            {loading ? <><Loader2 className="size-4 animate-spin" /> Analyzing with MiMo VL…</> : <>Critique Diagram</>}
          </Button>
        </Card>
        
        <Card>
          <CardTitle action={result && <SourceBadge source={result.source} model={result.model} />}>Critique</CardTitle>
          {loading ? (
            <div className="space-y-3"><Skeleton className="h-20" /><Skeleton className="h-20" /><Skeleton className="h-20" /></div>
          ) : !result ? (
            <Empty icon={<Network className="size-8" />} title="No critique yet" hint="Upload a diagram and click Critique to get MiMo VL analysis." />
          ) : (
            <div className="space-y-4">
              <div className="text-center py-3">
                <div className="text-4xl font-bold text-[var(--accent)]">{result.critique.overallScore}<span className="text-lg text-[var(--text-muted)] font-normal">/100</span></div>
                <p className="text-xs uppercase tracking-wider text-[var(--text-dim)] mt-1 font-semibold">Overall Score</p>
              </div>
              
              <Section title="Strengths" icon={<CheckCircle2 className="size-4 text-emerald-400" />} items={result.critique.strengths} accent="emerald" />
              <Section title="Gaps" icon={<AlertTriangle className="size-4 text-amber-400" />} items={result.critique.gaps} accent="amber" />
              <Section title="Suggestions" icon={<Lightbulb className="size-4 text-[var(--accent)]" />} items={result.critique.suggestions} accent="indigo" />
            </div>
          )}
        </Card>
      </div>
      
      {!preview && (
        <Card className="bg-gradient-to-br from-[var(--bg-card)] to-[var(--accent)]/5">
          <div className="flex items-start gap-3">
            <ImageIcon className="size-5 text-[var(--accent)] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-[var(--text)]">How it works</p>
              <p className="text-xs text-[var(--text-muted)] mt-1 max-w-3xl">InfraLens sends your diagram to Xiaomi MiMo VL — the same vision model that powers MiMo&apos;s multimodal reasoning. The model returns structured JSON with strengths, gaps, and concrete suggestions. No image is stored.</p>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}

function Section({ title, icon, items, accent }: { title: string; icon: React.ReactNode; items: string[]; accent: "emerald" | "amber" | "indigo" }) {
  const colors = {
    emerald: "border-emerald-500/20 bg-emerald-500/5",
    amber: "border-amber-500/20 bg-amber-500/5",
    indigo: "border-indigo-500/20 bg-indigo-500/5",
  };
  return (
    <div className={`border rounded-lg p-3 ${colors[accent]}`}>
      <div className="flex items-center gap-1.5 mb-2">
        {icon}
        <p className="text-xs uppercase tracking-wider font-semibold text-[var(--text)]">{title}</p>
      </div>
      <ul className="space-y-1.5">
        {items.map((item, i) => (
          <li key={i} className="text-sm text-[var(--text-muted)]">· {item}</li>
        ))}
      </ul>
    </div>
  );
}
