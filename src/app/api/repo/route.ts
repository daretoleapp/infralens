/**
 * GET /api/repo?owner=X&name=Y
 * Returns repo metadata + IaC inventory (no AI — fast first call).
 */
import { NextResponse } from "next/server";
import { fetchRepo, fetchTree } from "@/lib/github";
import { buildInventory, inferDriftSignals } from "@/lib/scoring";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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
    const inventory = buildInventory(tree);
    const drift = inferDriftSignals(tree);
    return NextResponse.json({
      repo, inventory, drift,
      treeSize: tree.length,
    }, { headers: { "x-infralens-source": "github" } });
  } catch (e) {
    const msg = (e as Error).message || "fetch failed";
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
