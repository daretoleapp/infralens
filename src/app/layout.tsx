import type { Metadata } from "next";
import "./globals.css";
import { Sidebar } from "@/components/sidebar";
import { RepoProvider } from "@/components/repo-context";
import { RepoSelector } from "@/components/repo-selector";
import { Toaster } from "sonner";

export const metadata: Metadata = {
  title: "InfraLens — IaC Intelligence Dashboard",
  description: "Scan Terraform, Kubernetes, and Docker for security, cost, and drift insights — powered by Xiaomi MiMo.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="bg-[var(--bg)] text-[var(--text)] antialiased">
        <RepoProvider>
          <div className="flex">
            <Sidebar />
            <div className="flex-1 min-h-screen">
              <header className="sticky top-0 z-30 backdrop-blur bg-[var(--bg)]/85 border-b border-[var(--border)]">
                <div className="flex items-center justify-between px-6 py-3">
                  <div>
                    <h1 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-dim)]">Workspace</h1>
                  </div>
                  <RepoSelector />
                </div>
              </header>
              <main className="px-6 py-6 max-w-[1400px]">{children}</main>
            </div>
          </div>
          <Toaster theme="dark" position="bottom-right" />
        </RepoProvider>
      </body>
    </html>
  );
}
