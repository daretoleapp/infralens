/**
 * GET /api/cost?owner=X&name=Y
 * MiMo Pro: cost optimization recommendations + reasoning.
 * Fallback: pattern-based hotspot detection with rough estimates.
 */
import { NextResponse } from "next/server";
import { fetchTree, fetchFile } from "@/lib/github";
import { classifyFile, scanCosts } from "@/lib/scoring";
import { callMimo, extractJson, isMimoFallback } from "@/lib/mimo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_FILES = 12;
const MAX_FILE_BYTES = 8000;

interface MimoCostResp {
  monthlyEstimate: number;
  optimizations: Array<{ title: string; savings: number; effort: "low" | "medium" | "high" }>;
  topRisk: string;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const owner = url.searchParams.get("owner") || "";
  const name = url.searchParams.get("name") || "";
  if (!owner || !name) return NextResponse.json({ error: "owner and name required" }, { status: 400 });
  
  try {
    const tree = await fetchTree(owner, name);
    const iacFiles = tree
      .filter(e => e.type === "blob" && classifyFile(e.path) !== "other")
      .slice(0, MAX_FILES);
    
    const files = new Map<string, string>();
    await Promise.all(iacFiles.map(async f => {
      const content = await fetchFile(owner, name, f.path);
      if (content) files.set(f.path, content.slice(0, MAX_FILE_BYTES));
    }));
    
    const hotspots = scanCosts(files);
    const baseEstimate = hotspots.reduce((sum, h) => sum + h.estimatedMonthly, 0);
    
    let mimoCost: MimoCostResp | null = null;
    let source: "mimo" | "corpus" = "corpus";
    let mimoModel: string | null = null;
    
    try {
      const inventory = hotspots.slice(0, 6).map(h => `${h.resource}: $${h.estimatedMonthly}/mo`).join("\n");
      const r = await callMimo({
        tier: "pro",
        responseFormat: "json_object",
        messages: [
          { role: "system", content: "You are a cloud cost optimization expert. Output strict JSON only." },
          { role: "user", content: `Repo ${owner}/${name} infra inventory:\n${inventory || "(no resources)"}\n\nReturn JSON: {"monthlyEstimate": <num>, "optimizations": [{"title":"...","savings":<num>,"effort":"low|medium|high"}, x3], "topRisk": "<1 sentence>"}` },
        ],
      });
      const parsed = extractJson<MimoCostResp>(r.content);
      if (parsed) { mimoCost = parsed; source = "mimo"; mimoModel = r.model; }
    } catch (e) {
      console.error("[cost] mimo error:", isMimoFallback(e) ? (e as Error).name : (e as Error).message);
    }
    
    if (!mimoCost) {
      mimoCost = {
        monthlyEstimate: baseEstimate,
        optimizations: [
          { title: "Switch to Reserved Instances or Savings Plans", savings: Math.round(baseEstimate * 0.30), effort: "low" },
          { title: "Right-size over-provisioned instances", savings: Math.round(baseEstimate * 0.18), effort: "medium" },
          { title: "Move idle NAT Gateways to VPC Endpoints", savings: 30, effort: "low" },
        ],
        topRisk: hotspots[0] ? `${hotspots[0].resource} dominates with $${hotspots[0].estimatedMonthly}/mo.` : "No high-cost resources detected.",
      };
    }
    
    return NextResponse.json({
      hotspots,
      summary: mimoCost,
      filesScanned: files.size,
      source, model: mimoModel,
    }, { headers: { "x-infralens-source": source, ...(mimoModel ? { "x-infralens-model": mimoModel } : {}) } });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
