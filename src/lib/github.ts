/**
 * GitHub client with 10-min in-memory cache.
 * Used to fetch repo metadata, contents, and file trees for IaC scanning.
 */
import { Octokit } from "@octokit/rest";
import { env } from "./env";

const TTL_MS = 10 * 60 * 1000;
const cache = new Map<string, { at: number; data: unknown }>();

function getCached<T>(key: string): T | null {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.data as T;
  return null;
}
function setCached(key: string, data: unknown) { cache.set(key, { at: Date.now(), data }); }

let _client: Octokit | null = null;
function client() {
  if (_client) return _client;
  const auth = env.githubToken() || undefined;
  _client = new Octokit({ auth, userAgent: "infralens/1.0" });
  return _client;
}

export interface RepoInfo {
  owner: string;
  name: string;
  description: string | null;
  stars: number;
  forks: number;
  language: string | null;
  defaultBranch: string;
  pushedAt: string | null;
  topics: string[];
  url: string;
  size: number;
}

export async function fetchRepo(owner: string, name: string): Promise<RepoInfo> {
  const key = `repo:${owner}/${name}`;
  const cached = getCached<RepoInfo>(key);
  if (cached) return cached;
  const { data } = await client().repos.get({ owner, repo: name });
  const info: RepoInfo = {
    owner: data.owner.login,
    name: data.name,
    description: data.description,
    stars: data.stargazers_count,
    forks: data.forks_count,
    language: data.language,
    defaultBranch: data.default_branch,
    pushedAt: data.pushed_at,
    topics: data.topics || [],
    url: data.html_url,
    size: data.size,
  };
  setCached(key, info);
  return info;
}

export interface TreeEntry {
  path: string;
  type: "blob" | "tree";
  size?: number;
  sha: string;
}

export async function fetchTree(owner: string, name: string, ref?: string): Promise<TreeEntry[]> {
  const key = `tree:${owner}/${name}:${ref || "default"}`;
  const cached = getCached<TreeEntry[]>(key);
  if (cached) return cached;
  
  const repo = await fetchRepo(owner, name);
  const { data } = await client().git.getTree({
    owner, repo: name, tree_sha: ref || repo.defaultBranch, recursive: "1",
  });
  const entries: TreeEntry[] = (data.tree || []).map(t => ({
    path: t.path || "",
    type: (t.type === "blob" ? "blob" : "tree") as "blob" | "tree",
    size: t.size,
    sha: t.sha || "",
  }));
  setCached(key, entries);
  return entries;
}

export async function fetchFile(owner: string, name: string, path: string, ref?: string): Promise<string | null> {
  const key = `file:${owner}/${name}:${path}:${ref || "default"}`;
  const cached = getCached<string>(key);
  if (cached) return cached;
  
  try {
    const { data } = await client().repos.getContent({ owner, repo: name, path, ref });
    if (Array.isArray(data) || data.type !== "file") return null;
    if (!("content" in data)) return null;
    const content = Buffer.from(data.content, "base64").toString("utf8");
    setCached(key, content);
    return content;
  } catch {
    return null;
  }
}
