/**
 * POST /api/arch-critique
 * Body: { dataUrl: string (base64 image), context?: string }
 * MiMo VL: critique architecture diagram for clarity, completeness, security.
 * Fallback: generic checklist if VL unavailable.
 */
import { NextResponse } from "next/server";
import { callMimo, extractJson, isMimoFallback } from "@/lib/mimo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

interface MimoCritiqueResp {
  overallScore: number;
  strengths: string[];
  gaps: string[];
  suggestions: string[];
}

export async function POST(req: Request) {
  let body: { dataUrl?: string; context?: string };
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: "invalid JSON" }, { status: 400 }); }
  
  const dataUrl = body.dataUrl?.trim();
  if (!dataUrl || !dataUrl.startsWith("data:image/")) {
    return NextResponse.json({ error: "dataUrl (base64 image) required" }, { status: 400 });
  }
  if (dataUrl.length > 2_000_000) {
    return NextResponse.json({ error: "image too large (max 1.5MB)" }, { status: 413 });
  }
  
  let critique: MimoCritiqueResp | null = null;
  let source: "mimo" | "corpus" = "corpus";
  let mimoModel: string | null = null;
  
  try {
    const r = await callMimo({
      tier: "vl",
      responseFormat: "json_object",
      messages: [
        { role: "system", content: "You are an infrastructure architect. Critique diagrams for clarity, security, and completeness. Output strict JSON only." },
        { role: "user", content: [
          { type: "text", text: `Critique this infrastructure diagram. ${body.context ? `Context: ${body.context}.` : ""} Return JSON: {"overallScore": 0-100, "strengths": ["s1","s2"], "gaps": ["g1","g2"], "suggestions": ["sug1","sug2"]}` },
          { type: "image_url", image_url: { url: dataUrl } },
        ]},
      ],
    });
    const parsed = extractJson<MimoCritiqueResp>(r.content);
    if (parsed) { critique = parsed; source = "mimo"; mimoModel = r.model; }
  } catch (e) {
    console.error("[arch-critique] mimo error:", isMimoFallback(e) ? (e as Error).name : (e as Error).message);
  }
  
  if (!critique) {
    critique = {
      overallScore: 65,
      strengths: ["Visual structure suggests separation of concerns", "Components labeled for easier review"],
      gaps: ["Trust boundaries not explicit", "No data flow direction indicators", "Network ingress/egress paths unclear"],
      suggestions: [
        "Add explicit trust zones (VPC, public subnet, private subnet)",
        "Show data flow arrows with direction and protocol",
        "Indicate authentication and encryption boundaries",
      ],
    };
  }
  
  return NextResponse.json({
    critique, source, model: mimoModel,
  }, { headers: { "x-infralens-source": source, ...(mimoModel ? { "x-infralens-model": mimoModel } : {}) } });
}
