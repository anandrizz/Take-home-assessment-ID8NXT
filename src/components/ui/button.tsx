import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "outline" | "ghost";
  size?: "default" | "sm" | "icon";
}

export function Button({
  className,
  variant = "default",
  size = "default",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/20 disabled:pointer-events-none disabled:opacity-50",
        variant === "default" &&
          "bg-blue-600 text-white hover:bg-blue-700 shadow-2xs",
        variant === "outline" &&
          "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 shadow-2xs",
        variant === "ghost" &&
          "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
        size === "default" && "h-9 px-3.5 py-2",
        size === "sm" && "h-8 px-3",
        size === "icon" && "h-8 w-8",
        className
      )}
      {...props}
    />
  );
}
