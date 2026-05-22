"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { DEMO_REPOS, DEFAULT_DEMO } from "@/lib/demos";

interface RepoCtx {
  slug: string;
  setSlug: (s: string) => void;
  ready: boolean;
}

const Ctx = createContext<RepoCtx>({
  slug: DEFAULT_DEMO.slug,
  setSlug: () => {},
  ready: false,
});

const STORAGE_KEY = "infralens.repo";

export function RepoProvider({ children }: { children: ReactNode }) {
  const [slug, setSlugState] = useState(DEFAULT_DEMO.slug);
  const [ready, setReady] = useState(false);
  
  useEffect(() => {
    Promise.resolve().then(() => {
      try {
        const stored = typeof window !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null;
        if (stored && DEMO_REPOS.some(d => d.slug === stored)) {
          setSlugState(stored);
        }
      } finally {
        setReady(true);
      }
    });
  }, []);
  
  function setSlug(s: string) {
    setSlugState(s);
    try { localStorage.setItem(STORAGE_KEY, s); } catch {}
  }
  
  return <Ctx.Provider value={{ slug, setSlug, ready }}>{children}</Ctx.Provider>;
}

export function useRepo() { return useContext(Ctx); }

export function parseSlug(slug: string): { owner: string; name: string } {
  const [owner, name] = slug.split("/");
  return { owner, name };
}
