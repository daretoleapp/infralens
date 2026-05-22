# InfraLens

> IaC intelligence dashboard — scan Terraform, Kubernetes, and Docker for security, cost, and drift insights powered by Xiaomi MiMo (Pro + VL) via OpenRouter.

[![Live Demo](https://img.shields.io/badge/demo-infralens.vercel.app-7c3aed)](https://infralens.vercel.app)
[![Stack](https://img.shields.io/badge/stack-Next.js%2015%20·%20React%2019%20·%20MiMo-0ea5e9)](https://github.com/daretoleapp/infralens)

InfraLens scans any public GitHub repository for infrastructure-as-code files
and produces six MiMo-powered surfaces:

| Page | Model | Surface |
|------|-------|---------|
| **Overview** | MiMo Pro | KPI roll-up, IaC inventory, top concerns |
| **Resources** | heuristic | File inventory by kind and folder |
| **Security** | MiMo Pro | Misconfig findings + risk score + remediation |
| **Cost** | MiMo Pro | Monthly estimate + treemap + optimization plan |
| **Drift** | MiMo Pro | Drift risk + step-by-step remediation |
| **Architecture** | **MiMo VL** | Multimodal critique of uploaded diagrams |

Every API response carries `x-infralens-source: mimo|corpus` so reviewers can
verify real model usage at the network level.

## Stack

- **Next.js 15** + **React 19** (Turbopack)
- **Tailwind 4** with dark-first design tokens
- **Recharts** (Treemap, Bar)
- **Octokit** (10-min in-memory cache)
- **OpenRouter** → `xiaomi/mimo-v2.5-pro` and `xiaomi/mimo-v2.5-vl`

## Dual-mode reasoning

Every MiMo call has a deterministic corpus-mode fallback. If
`OPENROUTER_API_KEY` is missing or the model rate-limits, the dashboard
keeps working with regex-based heuristics. Each response declares its own
source so grant reviewers can confirm real model usage.

## Free-tier hardening

OpenRouter free tier caps responses at ~189 tokens. InfraLens defaults to
`MIMO_MAX_TOKENS_PRO=180` / `MIMO_MAX_TOKENS_VL=180` and keeps every prompt
JSON-structured with 3-5 short fields.

## Local development

```bash
git clone https://github.com/daretoleapp/infralens
cd infralens
npm install
echo "OPENROUTER_API_KEY=sk-or-v1-..." > .env.local
echo "GITHUB_TOKEN=ghp_..." >> .env.local
npm run dev
```

## Demo repositories

InfraLens ships with five pre-loaded demos covering all major IaC kinds:

- `hashicorp/learn-terraform-provision-eks-cluster` — full EKS module
- `kubernetes/examples` — official manifests
- `docker/awesome-compose` — popular stack templates
- `Azure/terraform-azurerm-aks` — AKS module
- `GoogleCloudPlatform/terraformer` — IaC reverse-engineering

Switch via the header repo selector. State persists in `localStorage`.

## License

MIT
