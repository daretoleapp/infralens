"use client";
import { cn } from "@/lib/utils";
import type { HTMLAttributes, ReactNode, ButtonHTMLAttributes, InputHTMLAttributes, TextareaHTMLAttributes } from "react";

export function Card({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-xl border bg-[var(--bg-card)] border-[var(--border)] p-5 transition-colors",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardTitle({ children, className, action }: { children: ReactNode; className?: string; action?: ReactNode }) {
  return (
    <div className={cn("flex items-center justify-between mb-3", className)}>
      <h3 className="text-sm font-semibold text-[var(--text)] tracking-tight">{children}</h3>
      {action}
    </div>
  );
}

export function Badge({ children, variant = "default", className }: { children: ReactNode; variant?: "default" | "success" | "warn" | "danger" | "info" | "purple" | "outline"; className?: string }) {
  const variants: Record<string, string> = {
    default: "bg-[var(--bg-card-hover)] text-[var(--text-muted)] border-[var(--border)]",
    success: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
    warn: "bg-amber-500/10 text-amber-400 border-amber-500/30",
    danger: "bg-red-500/10 text-red-400 border-red-500/30",
    info: "bg-cyan-500/10 text-cyan-400 border-cyan-500/30",
    purple: "bg-purple-500/10 text-purple-400 border-purple-500/30",
    outline: "bg-transparent text-[var(--text-muted)] border-[var(--border)]",
  };
  return (
    <span className={cn(
      "inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider rounded-md border",
      variants[variant], className
    )}>
      {children}
    </span>
  );
}

export function Button({ children, variant = "primary", size = "md", className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" | "danger"; size?: "sm" | "md" | "lg" }) {
  const variants: Record<string, string> = {
    primary: "bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white border-transparent",
    secondary: "bg-[var(--bg-card-hover)] hover:bg-[var(--border)] text-[var(--text)] border-[var(--border)]",
    ghost: "bg-transparent hover:bg-[var(--bg-card-hover)] text-[var(--text-muted)] hover:text-[var(--text)] border-transparent",
    danger: "bg-red-500/10 hover:bg-red-500/20 text-red-400 border-red-500/30",
  };
  const sizes: Record<string, string> = {
    sm: "px-2.5 py-1 text-xs",
    md: "px-3.5 py-1.5 text-sm",
    lg: "px-4 py-2 text-sm",
  };
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-1.5 font-medium border rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer",
        variants[variant], sizes[size], className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "w-full px-3 py-2 text-sm rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-[var(--text)] placeholder:text-[var(--text-dim)] focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]/30 transition-colors",
        className
      )}
      {...props}
    />
  );
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "w-full px-3 py-2 text-sm rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-[var(--text)] placeholder:text-[var(--text-dim)] focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]/30 transition-colors font-mono resize-y",
        className
      )}
      {...props}
    />
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("rounded-lg shimmer", className)} />;
}

export function Empty({ icon, title, hint }: { icon?: ReactNode; title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      {icon && <div className="mb-3 text-[var(--text-dim)]">{icon}</div>}
      <p className="text-sm font-medium text-[var(--text)]">{title}</p>
      {hint && <p className="mt-1 text-xs text-[var(--text-muted)] max-w-md">{hint}</p>}
    </div>
  );
}

export function KPI({ label, value, hint, trend }: { label: string; value: ReactNode; hint?: string; trend?: "up" | "down" | "flat" }) {
  return (
    <Card className="hover:border-[var(--border-hover)]">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-dim)]">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-[var(--text)]">{value}</p>
      {hint && (
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          {trend === "up" && <span className="text-emerald-400">↑ </span>}
          {trend === "down" && <span className="text-red-400">↓ </span>}
          {hint}
        </p>
      )}
    </Card>
  );
}

export function SourceBadge({ source, model }: { source?: "mimo" | "corpus"; model?: string | null }) {
  if (source === "mimo") {
    return <Badge variant="purple">MiMo · {model?.replace("xiaomi/mimo-v2.5-", "") ?? "live"}</Badge>;
  }
  return <Badge variant="outline">corpus</Badge>;
}

export function SectionHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex items-end justify-between mb-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-[var(--text)]">{title}</h2>
        {subtitle && <p className="mt-0.5 text-sm text-[var(--text-muted)]">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
