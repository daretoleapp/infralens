/**
 * Pre-loaded IaC demo repos for InfraLens.
 * Selected for: clear Terraform/K8s/Docker patterns, accessible via public API,
 * small enough to scan within free-tier rate limits.
 */

export interface DemoRepo {
  slug: string;          // owner/name
  label: string;
  category: "terraform" | "kubernetes" | "docker" | "mixed";
  description: string;
  primaryProviders: string[];
  expectedFindings: number;
}

export const DEMO_REPOS: DemoRepo[] = [
  {
    slug: "hashicorp/learn-terraform-provision-eks-cluster",
    label: "Terraform EKS Cluster",
    category: "terraform",
    description: "Full EKS provisioning module — VPC, IAM, EKS, node groups.",
    primaryProviders: ["aws"],
    expectedFindings: 12,
  },
  {
    slug: "kubernetes/examples",
    label: "Kubernetes Examples",
    category: "kubernetes",
    description: "Official K8s manifest examples spanning Pods, Services, RBAC.",
    primaryProviders: ["kubernetes"],
    expectedFindings: 28,
  },
  {
    slug: "docker/awesome-compose",
    label: "Awesome Compose",
    category: "docker",
    description: "Curated docker-compose templates for popular stacks.",
    primaryProviders: ["docker"],
    expectedFindings: 15,
  },
  {
    slug: "Azure/terraform-azurerm-aks",
    label: "Azure AKS Module",
    category: "terraform",
    description: "Azure AKS cluster module with addons and node pools.",
    primaryProviders: ["azurerm"],
    expectedFindings: 18,
  },
  {
    slug: "GoogleCloudPlatform/terraformer",
    label: "Terraformer (GCP)",
    category: "terraform",
    description: "CLI to generate Terraform from existing infrastructure.",
    primaryProviders: ["google"],
    expectedFindings: 8,
  },
];

export const DEFAULT_DEMO = DEMO_REPOS[0];
