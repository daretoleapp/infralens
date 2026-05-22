"use client";
import { useState, useEffect } from "react";
import { Card, CardTitle, SectionHeader, Badge, Button, Input } from "@/components/ui";
import { Settings as SettingsIcon, Key, Code2 as GithubIcon, Sparkles, ExternalLink } from "lucide-react";

const STORAGE_OR = "infralens.openrouter_key";
const STORAGE_GH = "infralens.github_token";

export default function SettingsPage() {
  const [openrouter, setOpenrouter] = useState("");
  const [githubTok, setGithubTok] = useState("");
  const [saved, setSaved] = useState(false);
  
  useEffect(() => {
    Promise.resolve().then(() => {
      try {
        setOpenrouter(localStorage.getItem(STORAGE_OR) || "");
        setGithubTok(localStorage.getItem(STORAGE_GH) || "");
      } catch {}
    });
  }, []);
  
  function save() {
    try {
      localStorage.setItem(STORAGE_OR, openrouter);
      localStorage.setItem(STORAGE_GH, githubTok);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {}
  }
  
  return (
    <div className="space-y-6 max-w-3xl">
      <SectionHeader
        title="Settings"
        subtitle="Configure API access and review what InfraLens does with your data."
      />
      
      <Card>
        <CardTitle>API Keys (Optional)</CardTitle>
        <p className="text-sm text-[var(--text-muted)] mb-4">InfraLens runs by default with the server&apos;s shared keys. Add your own here to use higher-rate access. Stored locally in this browser only.</p>
        
        <div className="space-y-4">
          <div>
            <label className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-[var(--text-dim)] font-semibold mb-1.5">
              <Key className="size-3" /> OpenRouter API Key
            </label>
            <Input
              type="password"
              value={openrouter}
              onChange={e => setOpenrouter(e.target.value)}
              placeholder="sk-or-v1-…"
              className="font-mono text-xs"
            />
            <p className="text-[10px] text-[var(--text-dim)] mt-1">Used for MiMo Pro/Flash/VL calls. Get one at openrouter.ai/keys.</p>
          </div>
          
          <div>
            <label className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-[var(--text-dim)] font-semibold mb-1.5">
              <GithubIcon className="size-3" /> GitHub Token
            </label>
            <Input
              type="password"
              value={githubTok}
              onChange={e => setGithubTok(e.target.value)}
              placeholder="ghp_…"
              className="font-mono text-xs"
            />
            <p className="text-[10px] text-[var(--text-dim)] mt-1">Increases GitHub rate limits. Read-only public_repo scope is enough.</p>
          </div>
        </div>
        
        <div className="flex items-center gap-3 mt-5">
          <Button onClick={save}>Save Locally</Button>
          {saved && <span className="text-xs text-emerald-400">Saved.</span>}
        </div>
      </Card>
      
      <Card>
        <CardTitle action={<Badge variant="purple">MiMo</Badge>}>Why MiMo</CardTitle>
        <div className="space-y-3 text-sm text-[var(--text-muted)]">
          <p>
            InfraLens uses three Xiaomi MiMo tiers via OpenRouter:
          </p>
          <ul className="space-y-2 ml-2">
            <li className="flex items-start gap-2">
              <Sparkles className="size-3.5 text-[var(--accent)] mt-1 shrink-0" />
              <div>
                <strong className="text-[var(--text)]">MiMo v2.5 Pro</strong> — JSON-structured reasoning for security findings, cost optimizations, and drift remediation plans.
              </div>
            </li>
            <li className="flex items-start gap-2">
              <Sparkles className="size-3.5 text-[var(--accent)] mt-1 shrink-0" />
              <div>
                <strong className="text-[var(--text)]">MiMo v2.5 VL</strong> — multimodal critique of architecture diagrams (alignment, completeness, security gaps).
              </div>
            </li>
            <li className="flex items-start gap-2">
              <Sparkles className="size-3.5 text-[var(--accent)] mt-1 shrink-0" />
              <div>
                <strong className="text-[var(--text)]">Corpus fallback</strong> — every API route has a heuristic mode so the dashboard works even with no MiMo credits.
              </div>
            </li>
          </ul>
          <p className="pt-2 border-t border-[var(--border)] mt-3">
            Every API response includes an <code className="text-xs px-1.5 py-0.5 rounded bg-[var(--bg-card-hover)] text-[var(--text)] font-mono">x-infralens-source</code> header so you can verify real model usage at the network level.
          </p>
        </div>
      </Card>
      
      <Card>
        <CardTitle>About</CardTitle>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-xs uppercase tracking-wider text-[var(--text-dim)] font-semibold mb-1">Stack</p>
            <p className="text-[var(--text-muted)]">Next.js 15 · React 19 · Tailwind 4 · Recharts · Octokit</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-[var(--text-dim)] font-semibold mb-1">Models</p>
            <p className="text-[var(--text-muted)]">xiaomi/mimo-v2.5-pro · xiaomi/mimo-v2.5-vl</p>
          </div>
        </div>
        <div className="mt-4 pt-4 border-t border-[var(--border)] flex items-center gap-3">
          <SettingsIcon className="size-4 text-[var(--text-dim)]" />
          <a href="https://github.com/daretoleapp/infralens" target="_blank" rel="noopener" className="text-sm text-[var(--text-muted)] hover:text-[var(--accent)] flex items-center gap-1">
            View source on GitHub <ExternalLink className="size-3" />
          </a>
        </div>
      </Card>
    </div>
  );
}
