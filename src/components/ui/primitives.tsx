import React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger" | "success";
  size?: "sm" | "md" | "lg";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", type = "button", ...props }, ref) => {
    const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
      primary:
        "bg-[#0c0c0e] text-white hover:bg-[#232329] shadow-2xs focus-visible:ring-neutral-900",
      secondary:
        "bg-[#6b39f4] text-white hover:bg-[#5a2be0] shadow-2xs focus-visible:ring-[#6b39f4]",
      outline:
        "bg-white text-neutral-900 border border-neutral-200 hover:bg-neutral-50 hover:border-neutral-400 focus-visible:ring-neutral-900",
      ghost:
        "bg-transparent text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950 focus-visible:ring-neutral-900",
      danger:
        "bg-rose-600 text-white hover:bg-rose-700 shadow-2xs focus-visible:ring-rose-500",
      success:
        "bg-emerald-600 text-white hover:bg-emerald-700 shadow-2xs focus-visible:ring-emerald-500",
    };

    const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
      sm: "h-8 px-3.5 text-xs rounded-full gap-1.5",
      md: "h-9.5 px-4.5 text-xs sm:text-sm rounded-full gap-2",
      lg: "h-11 px-6 text-sm rounded-full gap-2",
    };

    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          "inline-flex items-center justify-center font-semibold tracking-tight transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none cursor-pointer",
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export function Card({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "bg-white border border-neutral-200/90 rounded-2xl shadow-[0_1px_2px_rgba(12,12,14,0.03)]",
        className
      )}
    >
      {children}
    </div>
  );
}

export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "w-full h-9.5 rounded-xl border border-neutral-200 bg-neutral-50/50 px-3.5 text-sm text-neutral-950 placeholder:text-neutral-400 transition focus:bg-white focus:outline-none focus:ring-2 focus:ring-neutral-900/10 focus:border-neutral-900 disabled:bg-neutral-100 disabled:text-neutral-500",
        className
      )}
      {...props}
    />
  );
}

export function Textarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "w-full rounded-xl border border-neutral-200 bg-neutral-50/50 px-3.5 py-2.5 text-sm text-neutral-950 placeholder:text-neutral-400 transition focus:bg-white focus:outline-none focus:ring-2 focus:ring-neutral-900/10 focus:border-neutral-900 disabled:bg-neutral-100",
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
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  const hasExplicitWidth = /(?:^|\s)(?:sm:|md:|lg:|xl:)?w-\S+/.test(
    className ?? ""
  );

  return (
    <div className={cn("relative", hasExplicitWidth ? "inline-block" : "w-full")}>
      <select
        className={cn(
          "h-9.5 appearance-none rounded-xl border border-neutral-200 bg-white pl-3 pr-8 text-sm text-neutral-950 transition focus:outline-none focus:ring-2 focus:ring-neutral-900/10 focus:border-neutral-900 disabled:bg-neutral-100 cursor-pointer",
          !hasExplicitWidth && "w-full",
          className
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown className="w-3.5 h-3.5 text-neutral-400 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
    </div>
  );
}

export function StatusBadge({
  status,
  color = "#6b39f4",
}: {
  status: string;
  color?: string;
}) {
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border whitespace-nowrap"
      style={{
        backgroundColor: `${color}12`,
        color,
        borderColor: `${color}35`,
      }}
    >
      <span
        className="w-1.5 h-1.5 rounded-full shrink-0"
        style={{ backgroundColor: color }}
      />
      {status}
    </span>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6">
      <div className="w-12 h-12 rounded-2xl bg-neutral-100 text-neutral-900 flex items-center justify-center mb-3 border border-neutral-200">
        {icon}
      </div>
      <h3 className="text-sm font-bold tracking-tight text-neutral-950">{title}</h3>
      <p className="text-sm text-neutral-500 mt-1 max-w-sm">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div className={cn("animate-pulse rounded-xl bg-neutral-200/80", className)} />
  );
}
