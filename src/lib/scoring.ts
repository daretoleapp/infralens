/**
 * IaC heuristic scanners — corpus-mode fallback when MiMo is unavailable.
 * Pure pattern matching, no AI. Provides reasonable defaults so the dashboard
 * remains functional even with no OpenRouter credits.
 */
import type { TreeEntry } from "./github";
import type { Severity } from "./utils";

export type IaCKind = "terraform" | "kubernetes" | "docker" | "helm" | "ansible" | "other";

export function classifyFile(path: string): IaCKind {
  const lower = path.toLowerCase();
  if (lower.endsWith(".tf") || lower.endsWith(".tf.json") || lower.endsWith(".tfvars")) return "terraform";
  if (lower.endsWith(".yaml") || lower.endsWith(".yml")) {
    if (/\/(deployment|service|ingress|configmap|secret|pod|statefulset|daemonset|namespace)\.ya?ml/.test(lower) || lower.includes("k8s/") || lower.includes("kubernetes/") || lower.includes("kustomization")) return "kubernetes";
    if (lower.includes("docker-compose") || lower.endsWith("compose.yml") || lower.endsWith("compose.yaml")) return "docker";
    if (lower.includes("helm/") || lower.includes("/charts/") || lower.includes("values.yaml")) return "helm";
    if (lower.includes("ansible") || lower.includes("/playbook") || lower.includes("/roles/")) return "ansible";
  }
  if (lower.endsWith("/dockerfile") || lower.endsWith(".dockerfile") || lower === "dockerfile") return "docker";
  return "other";
}

export interface IaCInventoryItem {
  kind: IaCKind;
  count: number;
  paths: string[];
}

export function buildInventory(tree: TreeEntry[]): IaCInventoryItem[] {
  const groups = new Map<IaCKind, string[]>();
  for (const entry of tree) {
    if (entry.type !== "blob") continue;
    const kind = classifyFile(entry.path);
    if (kind === "other") continue;
    if (!groups.has(kind)) groups.set(kind, []);
    groups.get(kind)!.push(entry.path);
  }
  return Array.from(groups.entries()).map(([kind, paths]) => ({
    kind, count: paths.length, paths: paths.slice(0, 50),
  })).sort((a, b) => b.count - a.count);
}

export interface SecurityFinding {
  id: string;
  severity: Severity;
  rule: string;
  file: string;
  line?: number;
  message: string;
  fix: string;
}

const SECURITY_RULES = [
  { id: "TF001", pattern: /cidr_blocks\s*=\s*\[\s*"0\.0\.0\.0\/0"\s*\]/, severity: "high" as Severity, rule: "Open ingress CIDR", message: "Security group exposes 0.0.0.0/0 — restrict to known IP ranges", fix: "Replace 0.0.0.0/0 with VPC CIDR or specific allowlists." },
  { id: "TF002", pattern: /encrypted\s*=\s*false/, severity: "high" as Severity, rule: "Encryption disabled", message: "Encryption explicitly disabled on resource", fix: "Set encrypted = true and provide a KMS key ARN." },
  { id: "TF003", pattern: /publicly_accessible\s*=\s*true/, severity: "critical" as Severity, rule: "DB publicly accessible", message: "Database resource is publicly accessible", fix: "Set publicly_accessible = false and use VPC peering or PrivateLink." },
  { id: "TF004", pattern: /skip_final_snapshot\s*=\s*true/, severity: "medium" as Severity, rule: "No final snapshot", message: "Database deletion skips final snapshot — data loss risk", fix: "Set skip_final_snapshot = false in production." },
  { id: "K8S001", pattern: /privileged:\s*true/, severity: "critical" as Severity, rule: "Privileged container", message: "Container runs in privileged mode — full node access", fix: "Set privileged: false unless absolutely required." },
  { id: "K8S002", pattern: /runAsUser:\s*0/, severity: "high" as Severity, rule: "Container runs as root", message: "Container explicitly runs as UID 0 (root)", fix: "Set runAsUser to a non-zero UID and runAsNonRoot: true." },
  { id: "K8S003", pattern: /hostNetwork:\s*true/, severity: "high" as Severity, rule: "Host network shared", message: "Pod uses host network namespace", fix: "Remove hostNetwork: true unless required for system pods." },
  { id: "DOCK001", pattern: /^FROM\s+\S+:latest/m, severity: "medium" as Severity, rule: "Image tag :latest", message: "Base image uses :latest tag — non-reproducible builds", fix: "Pin to a specific version like :3.12-slim." },
  { id: "DOCK002", pattern: /^USER\s+root/m, severity: "high" as Severity, rule: "Dockerfile runs as root", message: "Final USER directive is root", fix: "Add a non-root USER directive at the end." },
  { id: "SEC001", pattern: /(?:aws_access_key_id|password|api_key|secret)\s*=\s*"[^"$]/i, severity: "critical" as Severity, rule: "Hardcoded secret", message: "Possible hardcoded credential in source", fix: "Move to environment variable or secret manager." },
];

export function scanSecurity(files: Map<string, string>): SecurityFinding[] {
  const findings: SecurityFinding[] = [];
  let i = 0;
  for (const [path, content] of files.entries()) {
    if (!content) continue;
    for (const rule of SECURITY_RULES) {
      if (rule.pattern.test(content)) {
        const lines = content.split("\n");
        const lineIdx = lines.findIndex(l => rule.pattern.test(l));
        findings.push({
          id: `${rule.id}-${i++}`,
          severity: rule.severity,
          rule: rule.rule,
          file: path,
          line: lineIdx >= 0 ? lineIdx + 1 : undefined,
          message: rule.message,
          fix: rule.fix,
        });
      }
    }
  }
  return findings.sort((a, b) => severityRank(b.severity) - severityRank(a.severity));
}

function severityRank(s: Severity): number {
  return { critical: 5, high: 4, medium: 3, low: 2, info: 1 }[s] || 0;
}

export interface CostHotspot {
  resource: string;
  category: "compute" | "storage" | "network" | "database" | "other";
  estimatedMonthly: number;
  reasoning: string;
  paths: string[];
}

const COST_PATTERNS: Array<{ rx: RegExp; resource: string; category: CostHotspot["category"]; cost: number; reasoning: string }> = [
  { rx: /aws_instance.*?instance_type\s*=\s*"(m5\.\w+|m6i\.\w+|c5\.\w+)"/, resource: "EC2 instance (general purpose)", category: "compute", cost: 70, reasoning: "Mid-range general purpose instance, ~$70/mo on-demand." },
  { rx: /aws_instance.*?instance_type\s*=\s*"(m5\.4xlarge|c5\.4xlarge)"/, resource: "EC2 instance (large)", category: "compute", cost: 280, reasoning: "Large instance, ~$280/mo on-demand. Consider Spot or Savings Plans." },
  { rx: /aws_db_instance/, resource: "RDS database", category: "database", cost: 130, reasoning: "RDS multi-AZ with default sizing, ~$130/mo." },
  { rx: /aws_eks_cluster/, resource: "EKS control plane", category: "compute", cost: 73, reasoning: "EKS control plane is $0.10/hr = ~$73/mo." },
  { rx: /aws_lb\s+/, resource: "Application Load Balancer", category: "network", cost: 22, reasoning: "ALB ~$22/mo + LCU charges based on traffic." },
  { rx: /aws_nat_gateway/, resource: "NAT Gateway", category: "network", cost: 35, reasoning: "NAT GW $0.045/hr + data transfer, ~$35/mo idle." },
  { rx: /aws_s3_bucket\s+/, resource: "S3 bucket", category: "storage", cost: 12, reasoning: "S3 standard ~$0.023/GB + requests, ~$12/mo @ 500GB baseline." },
  { rx: /resources:\s*requests:[\s\S]{0,80}cpu:\s*"?[12](\d+)?"?/, resource: "K8s pod (high CPU)", category: "compute", cost: 25, reasoning: "Pod requesting >1 vCPU implies dedicated node share." },
  { rx: /persistentVolumeClaim/, resource: "K8s persistent volume", category: "storage", cost: 8, reasoning: "PVC backed by gp3 EBS ~$8/mo per 100GB." },
];

export function scanCosts(files: Map<string, string>): CostHotspot[] {
  const hotspots = new Map<string, CostHotspot>();
  for (const [path, content] of files.entries()) {
    if (!content) continue;
    for (const pat of COST_PATTERNS) {
      if (pat.rx.test(content)) {
        const key = pat.resource;
        if (!hotspots.has(key)) {
          hotspots.set(key, { resource: pat.resource, category: pat.category, estimatedMonthly: 0, reasoning: pat.reasoning, paths: [] });
        }
        const item = hotspots.get(key)!;
        item.estimatedMonthly += pat.cost;
        if (!item.paths.includes(path)) item.paths.push(path);
      }
    }
  }
  return Array.from(hotspots.values()).sort((a, b) => b.estimatedMonthly - a.estimatedMonthly);
}

export interface DriftSignal {
  file: string;
  signal: "stale" | "active" | "rapid";
  lastChange: string | null;
  reasoning: string;
}

export function inferDriftSignals(tree: TreeEntry[]): { totalIaC: number; byKind: Record<IaCKind, number> } {
  const byKind: Record<IaCKind, number> = { terraform: 0, kubernetes: 0, docker: 0, helm: 0, ansible: 0, other: 0 };
  let total = 0;
  for (const entry of tree) {
    if (entry.type !== "blob") continue;
    const kind = classifyFile(entry.path);
    if (kind !== "other") { byKind[kind]++; total++; }
  }
  return { totalIaC: total, byKind };
}
