"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Switch as RadixSwitch } from "radix-ui";
import { cn } from "@/lib/utils";

export { cn };

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-xl text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 min-w-0",
  {
    variants: {
      variant: {
        primary:
          "bg-teal-600 text-white hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400",
        orange:
          "bg-orange-600 text-white hover:bg-orange-700 dark:bg-orange-500 dark:text-slate-950 dark:hover:bg-orange-400",
        secondary:
          "border border-slate-200/80 bg-white/80 text-slate-800 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800/80 dark:text-slate-100 dark:hover:bg-slate-700",
        ghost:
          "bg-transparent text-slate-700 hover:bg-slate-100/80 dark:text-slate-200 dark:hover:bg-slate-800/80",
        danger: "bg-red-600 text-white hover:bg-red-700",
      },
      size: {
        default: "px-3.5 py-2",
        sm: "px-2.5 py-1.5 text-xs",
        lg: "px-4 py-2.5",
      },
    },
    defaultVariants: { variant: "primary", size: "default" },
  }
);

export function Button({
  className,
  variant,
  size,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants>) {
  return (
    <button className={cn(buttonVariants({ variant, size }), className)} {...props} />
  );
}

export const badgeVariants = cva(
  "inline-flex items-center rounded-lg px-2 py-0.5 text-xs font-semibold min-w-0",
  {
    variants: {
      tone: {
        teal: "bg-teal-500/15 text-teal-800 dark:bg-teal-400/15 dark:text-teal-200",
        orange:
          "bg-orange-500/15 text-orange-800 dark:bg-orange-400/15 dark:text-orange-200",
        slate: "bg-slate-500/15 text-slate-800 dark:bg-slate-400/15 dark:text-slate-200",
        red: "bg-red-500/15 text-red-800 dark:bg-red-400/15 dark:text-red-200",
        green:
          "bg-emerald-500/15 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200",
      },
    },
    defaultVariants: { tone: "teal" },
  }
);

export function Badge({
  className,
  tone,
  children,
}: React.PropsWithChildren<{ className?: string }> &
  VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)}>{children}</span>;
}

export function Card({
  children,
  className,
  glass = false,
}: {
  children: React.ReactNode;
  className?: string;
  glass?: boolean;
}) {
  return (
    <div
      className={cn(
        "min-w-0 rounded-2xl p-5 shadow-sm",
        glass
          ? "border border-slate-200/60 bg-white/60 backdrop-blur-md dark:border-slate-700/50 dark:bg-slate-950/50"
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
  value: React.ReactNode;
  hint?: string;
  accent?: "teal" | "orange" | "slate";
  icon?: React.ReactNode;
}) {
  const accents = {
    teal: "from-teal-500/12 via-white/40 to-transparent dark:from-teal-400/15 dark:via-slate-900/40",
    orange:
      "from-orange-500/12 via-white/40 to-transparent dark:from-orange-400/15 dark:via-slate-900/40",
    slate:
      "from-slate-500/10 via-white/40 to-transparent dark:from-slate-400/10 dark:via-slate-900/40",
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
        {icon ? <span className="text-slate-500 dark:text-slate-400">{icon}</span> : null}
      </div>
      <div className={cn("mt-2 text-3xl font-semibold tracking-tight font-mono-nums", valueColor[accent])}>
        {value}
      </div>
      {hint ? <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{hint}</p> : null}
    </Card>
  );
}

const fieldClass =
  "w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none ring-teal-500/25 placeholder:text-slate-400 focus:ring-2 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500";

export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(fieldClass, className)} {...props} />;
}

export function Textarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(fieldClass, className)} {...props} />;
}

export function Select({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(fieldClass, className)} {...props}>
      {children}
    </select>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 px-6 py-12 text-center dark:border-slate-600">
      <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{title}</p>
      {hint ? <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</p> : null}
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
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex min-w-0 flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
          {title}
        </h2>
        {description ? (
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex min-w-0 flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function ActiveSwitch({
  checked,
  onCheckedChange,
  disabled,
  labelOn,
  labelOff,
}: {
  checked: boolean;
  onCheckedChange: (next: boolean) => void;
  disabled?: boolean;
  labelOn: string;
  labelOff: string;
}) {
  return (
    <label
      className={cn(
        "inline-flex min-w-0 max-w-full items-center gap-2 rounded-xl px-2 py-1.5 text-xs font-semibold",
        checked
          ? "bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950"
          : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200",
        disabled && "opacity-60"
      )}
    >
      <RadixSwitch.Root
        checked={checked}
        disabled={disabled}
        onCheckedChange={onCheckedChange}
        className={cn(
          "relative h-5 w-9 shrink-0 rounded-full transition",
          checked ? "bg-white/30" : "bg-slate-400/50 dark:bg-slate-600"
        )}
      >
        <RadixSwitch.Thumb
          className={cn(
            "block h-4 w-4 translate-x-0.5 rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-[18px]"
          )}
        />
      </RadixSwitch.Root>
      <span className="truncate">{checked ? labelOn : labelOff}</span>
    </label>
  );
}
