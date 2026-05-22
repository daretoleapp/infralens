/**
 * GET /api/drift?owner=X&name=Y
 * MiMo Pro: configuration drift analysis + remediation plan.
 * Fallback: tree-based file change patterns + commit recency.
 */
import { NextResponse } from "next/server";
import { fetchRepo, fetchTree } from "@/lib/github";
import { inferDriftSignals } from "@/lib/scoring";
import { callMimo, extractJson, isMimoFallback } from "@/lib/mimo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

interface MimoDriftResp {
  driftRisk: "low" | "medium" | "high";
  reasoning: string;
  remediationSteps: string[];
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const owner = url.searchParams.get("owner") || "";
  const name = url.searchParams.get("name") || "";
  if (!owner || !name) return NextResponse.json({ error: "owner and name required" }, { status: 400 });
  
  try {
    const [repo, tree] = await Promise.all([
      fetchRepo(owner, name),
      fetchTree(owner, name),
    ]);
    const drift = inferDriftSignals(tree);
    
    const lastPush = repo.pushedAt ? new Date(repo.pushedAt) : new Date();
    const daysSincePush = Math.floor((Date.now() - lastPush.getTime()) / 86400_000);
    
    let mimoDrift: MimoDriftResp | null = null;
    let source: "mimo" | "corpus" = "corpus";
    let mimoModel: string | null = null;
    
    try {
      const r = await callMimo({
        tier: "pro",
        responseFormat: "json_object",
        messages: [
          { role: "system", content: "You are a DevOps drift analysis expert. Output strict JSON only." },
          { role: "user", content: `Repo ${owner}/${name}: ${drift.totalIaC} IaC files (TF:${drift.byKind.terraform}, K8s:${drift.byKind.kubernetes}, Docker:${drift.byKind.docker}). Last push: ${daysSincePush}d ago. Return JSON: {"driftRisk":"low|medium|high","reasoning":"<1 sentence>","remediationSteps":["step 1","step 2","step 3"]}` },
        ],
      });
      const parsed = extractJson<MimoDriftResp>(r.content);
      if (parsed) { mimoDrift = parsed; source = "mimo"; mimoModel = r.model; }
    } catch (e) {
      console.error("[drift] mimo error:", isMimoFallback(e) ? (e as Error).name : (e as Error).message);
    }
    
    if (!mimoDrift) {
      const risk: "low" | "medium" | "high" = daysSincePush > 90 ? "high" : daysSincePush > 30 ? "medium" : "low";
      mimoDrift = {
        driftRisk: risk,
        reasoning: `Last push ${daysSincePush}d ago. ${risk === "high" ? "Stale infrastructure code is a leading indicator of state drift." : risk === "medium" ? "Moderate update cadence — likely some manual changes outside Terraform state." : "Active development reduces drift likelihood."}`,
        remediationSteps: [
          "Run `terraform plan` against the live state and review proposed changes",
          "Enable AWS Config or equivalent drift detection on managed resources",
          "Add a scheduled drift check workflow (e.g., GitHub Action weekly)",
        ],
      };
    }
    
    return NextResponse.json({
      drift,
      lastPush: repo.pushedAt,
      daysSincePush,
      summary: mimoDrift,
      source, model: mimoModel,
    }, { headers: { "x-infralens-source": source, ...(mimoModel ? { "x-infralens-model": mimoModel } : {}) } });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
