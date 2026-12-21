import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "secondary" | "success" | "warning" | "destructive";
}

export function Badge({ className, variant = "default", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] leading-4 font-medium whitespace-nowrap shrink-0",
        variant === "default" && "border-blue-200 bg-blue-50 text-blue-700",
        variant === "secondary" && "border-slate-200 bg-slate-100 text-slate-700",
        variant === "success" && "border-emerald-200/80 bg-emerald-50 text-emerald-700",
        variant === "warning" && "border-amber-200/80 bg-amber-50 text-amber-700",
        variant === "destructive" && "border-red-200/80 bg-red-50 text-red-700",
        className
      )}
      {...props}
    />
  );
}
