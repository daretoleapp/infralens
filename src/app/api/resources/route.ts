/**
 * GET /api/resources?owner=X&name=Y
 * Returns the IaC resource inventory grouped by kind.
 * No AI — purely heuristic. Fast.
 */
import { NextResponse } from "next/server";
import { fetchTree } from "@/lib/github";
import { buildInventory, classifyFile, type IaCKind } from "@/lib/scoring";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const owner = url.searchParams.get("owner") || "";
  const name = url.searchParams.get("name") || "";
  if (!owner || !name) return NextResponse.json({ error: "owner and name required" }, { status: 400 });
  
  try {
    const tree = await fetchTree(owner, name);
    const inventory = buildInventory(tree);
    
    // Per-folder breakdown for tree view
    const folders = new Map<string, { count: number; kinds: Record<IaCKind, number> }>();
    for (const entry of tree) {
      if (entry.type !== "blob") continue;
      const kind = classifyFile(entry.path);
      if (kind === "other") continue;
      const folder = entry.path.split("/").slice(0, -1).join("/") || "(root)";
      if (!folders.has(folder)) {
        folders.set(folder, { count: 0, kinds: { terraform: 0, kubernetes: 0, docker: 0, helm: 0, ansible: 0, other: 0 } });
      }
      const f = folders.get(folder)!;
      f.count++;
      f.kinds[kind]++;
    }
    
    const folderList = Array.from(folders.entries())
      .map(([folder, data]) => ({ folder, ...data }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 30);
    
    return NextResponse.json({
      inventory,
      folders: folderList,
      totalFiles: inventory.reduce((sum, item) => sum + item.count, 0),
    }, { headers: { "x-infralens-source": "github" } });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
