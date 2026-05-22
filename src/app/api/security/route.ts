/**
 * GET /api/security?owner=X&name=Y
 * MiMo Pro: scan IaC files for security misconfigs + classify severity.
 * Fallback: regex-based heuristics.
 */
import { NextResponse } from "next/server";
import { fetchTree, fetchFile } from "@/lib/github";
import { classifyFile, scanSecurity, type SecurityFinding } from "@/lib/scoring";
import { callMimo, extractJson, isMimoFallback } from "@/lib/mimo";
import type { Severity } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_FILES = 12;
const MAX_FILE_BYTES = 8000;

interface MimoSecurityResp {
  summary: string;
  riskScore: number;
  topConcerns: string[];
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
    
    const findings = scanSecurity(files);
    
    let mimoSummary: MimoSecurityResp | null = null;
    let source: "mimo" | "corpus" = "corpus";
    let mimoModel: string | null = null;
    
    try {
      const top = findings.slice(0, 5).map(f => `${f.severity.toUpperCase()}: ${f.rule} in ${f.file}`).join("\n");
      const r = await callMimo({
        tier: "pro",
        responseFormat: "json_object",
        messages: [
          { role: "system", content: "You are an IaC security expert. Output strict JSON only." },
          { role: "user", content: `Repo ${owner}/${name}. Findings:\n${top || "(none detected)"}\n\nReturn JSON: {"summary": "1-line risk overview", "riskScore": 0-100, "topConcerns": ["concern 1", "concern 2", "concern 3"]}` },
        ],
      });
      const parsed = extractJson<MimoSecurityResp>(r.content);
      if (parsed) { mimoSummary = parsed; source = "mimo"; mimoModel = r.model; }
    } catch (e) {
      console.error("[security] mimo error:", isMimoFallback(e) ? (e as Error).name : (e as Error).message);
    }
    
    if (!mimoSummary) {
      const counts = countBySeverity(findings);
      mimoSummary = {
        summary: `${findings.length} findings across ${files.size} IaC files (${counts.critical} critical, ${counts.high} high).`,
        riskScore: Math.min(100, counts.critical * 25 + counts.high * 12 + counts.medium * 5),
        topConcerns: findings.slice(0, 3).map(f => `${f.rule} (${f.severity})`),
      };
    }
    
    return NextResponse.json({
      findings,
      summary: mimoSummary,
      filesScanned: files.size,
      source, model: mimoModel,
    }, { headers: { "x-infralens-source": source, ...(mimoModel ? { "x-infralens-model": mimoModel } : {}) } });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}

function countBySeverity(findings: SecurityFinding[]): Record<Severity, number> {
  const out: Record<Severity, number> = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
  for (const f of findings) out[f.severity]++;
  return out;
}
