"use client";

import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";

export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

export function Card({
  children,
  className,
  glass = false,
}: {
  children: ReactNode;
  className?: string;
  glass?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl p-5 shadow-sm",
        glass
          ? "glass-panel"
          : "border border-slate-200/80 bg-white text-slate-900 dark:border-slate-700/70 dark:bg-slate-900/90 dark:text-slate-100",
        className
      )}
    >
      {children}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  accent = "teal",
  icon,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  accent?: "teal" | "orange" | "slate";
  icon?: ReactNode;
}) {
  const accents = {
    teal: "from-teal-500/12 via-white/40 to-transparent dark:from-teal-400/15 dark:via-slate-900/40",
    orange:
      "from-orange-500/12 via-white/40 to-transparent dark:from-orange-400/15 dark:via-slate-900/40",
    slate: "from-slate-500/10 via-white/40 to-transparent dark:from-slate-400/10 dark:via-slate-900/40",
  };
  const valueColor = {
    teal: "text-teal-800 dark:text-teal-200",
    orange: "text-orange-800 dark:text-orange-200",
    slate: "text-slate-900 dark:text-slate-100",
  };

  return (
    <Card className={cn("bg-gradient-to-br", accents[accent])} glass>
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-slate-600 dark:text-slate-300">{label}</p>
        {icon ? (
          <span className="text-slate-500 dark:text-slate-400">{icon}</span>
        ) : null}
      </div>
      <div
        className={cn(
          "mt-2 text-3xl font-semibold tracking-tight font-mono-nums",
          valueColor[accent]
        )}
      >
        {value}
      </div>
      {hint ? (
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{hint}</p>
      ) : null}
    </Card>
  );
}

export function Button({
  children,
  variant = "primary",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "orange";
}) {
  const variants = {
    primary:
      "bg-teal-600 text-white hover:bg-teal-700 disabled:bg-teal-600/50 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400",
    orange:
      "bg-orange-600 text-white hover:bg-orange-700 disabled:bg-orange-600/50 dark:bg-orange-500 dark:text-slate-950 dark:hover:bg-orange-400",
    secondary:
      "border border-slate-200/80 bg-white/80 text-slate-800 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800/80 dark:text-slate-100 dark:hover:bg-slate-700",
    ghost:
      "bg-transparent text-slate-700 hover:bg-slate-100/80 dark:text-slate-200 dark:hover:bg-slate-800/80",
    danger: "bg-red-600 text-white hover:bg-red-700 disabled:bg-red-600/50",
  };

  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition disabled:cursor-not-allowed",
        variants[variant],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function Input({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none ring-teal-500/25 placeholder:text-slate-400 focus:ring-2 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500",
        className
      )}
      {...props}
    />
  );
}

export function Textarea({
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none ring-teal-500/25 placeholder:text-slate-400 focus:ring-2 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500",
        className
      )}
      {...props}
    />
  );
}

export function Select({
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none ring-teal-500/25 focus:ring-2 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100",
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export function Badge({
  children,
  tone = "teal",
}: {
  children: ReactNode;
  tone?: "teal" | "orange" | "slate" | "red" | "green";
}) {
  const tones = {
    teal: "bg-teal-500/15 text-teal-800 dark:bg-teal-400/15 dark:text-teal-200",
    orange: "bg-orange-500/15 text-orange-800 dark:bg-orange-400/15 dark:text-orange-200",
    slate: "bg-slate-500/15 text-slate-800 dark:bg-slate-400/15 dark:text-slate-200",
    red: "bg-red-500/15 text-red-800 dark:bg-red-400/15 dark:text-red-200",
    green: "bg-emerald-500/15 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200",
  };
  return (
    <span className={cn("inline-flex rounded-lg px-2 py-0.5 text-xs font-semibold", tones[tone])}>
      {children}
    </span>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 px-6 py-12 text-center dark:border-slate-600">
      <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{title}</p>
      {hint ? (
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</p>
      ) : null}
    </div>
  );
}

export function SectionHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
          {title}
        </h2>
        {description ? (
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

/** Crisp inline icons for the financial control room */
export const Icons = {
  pulse: (props: { className?: string }) => (
    <svg viewBox="0 0 24 24" fill="none" className={cn("h-4 w-4", props.className)} aria-hidden>
      <path
        d="M3 12h3l2.5-6 3 12 2.5-6H21"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  chart: (props: { className?: string }) => (
    <svg viewBox="0 0 24 24" fill="none" className={cn("h-4 w-4", props.className)} aria-hidden>
      <path d="M4 19V5M4 19h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path
        d="M8 15l3-4 3 2 4-6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  notes: (props: { className?: string }) => (
    <svg viewBox="0 0 24 24" fill="none" className={cn("h-4 w-4", props.className)} aria-hidden>
      <path
        d="M7 3h7l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path d="M14 3v5h5M8 13h8M8 17h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  ),
  news: (props: { className?: string }) => (
    <svg viewBox="0 0 24 24" fill="none" className={cn("h-4 w-4", props.className)} aria-hidden>
      <path
        d="M4 5h12a2 2 0 0 1 2 2v12H6a2 2 0 0 1-2-2V5z"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path d="M18 9h2a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-2M8 9h6M8 13h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  ),
  settings: (props: { className?: string }) => (
    <svg viewBox="0 0 24 24" fill="none" className={cn("h-4 w-4", props.className)} aria-hidden>
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M12 3v2M12 19v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M3 12h2M19 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  ),
  refresh: (props: { className?: string }) => (
    <svg viewBox="0 0 24 24" fill="none" className={cn("h-4 w-4", props.className)} aria-hidden>
      <path
        d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  sun: (props: { className?: string }) => (
    <svg viewBox="0 0 24 24" fill="none" className={cn("h-4 w-4", props.className)} aria-hidden>
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M12 2v2M12 20v2M4 12H2M22 12h-2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M5 19l1.5-1.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  ),
  moon: (props: { className?: string }) => (
    <svg viewBox="0 0 24 24" fill="none" className={cn("h-4 w-4", props.className)} aria-hidden>
      <path
        d="M20 14.5A7.5 7.5 0 1 1 9.5 4 6 6 0 0 0 20 14.5z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  rate: (props: { className?: string }) => (
    <svg viewBox="0 0 24 24" fill="none" className={cn("h-4 w-4", props.className)} aria-hidden>
      <path
        d="M4 17h16M7 17V9m5 8V7m5 10v-4"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  ),
};
