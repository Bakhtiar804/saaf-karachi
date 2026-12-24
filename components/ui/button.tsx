import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "danger" | "ghost";
  size?: "sm" | "md" | "lg";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", ...props }, ref) => {
    const variantClass =
      variant === "primary"
        ? "sk-btn--primary"
        : variant === "secondary"
          ? "sk-btn--secondary"
          : variant === "outline"
            ? "sk-btn--outline"
            : variant === "danger"
              ? "sk-btn--danger"
              : "bg-transparent text-[var(--sk-text)] hover:bg-[var(--sk-mint-light)]";

    const sizeClass =
      size === "sm"
        ? "min-h-9 px-3 py-1.5 text-xs"
        : size === "lg"
          ? "min-h-12 px-6 py-3 text-base"
          : "text-sm";

    return (
      <button
        ref={ref}
        className={cn("sk-btn", variantClass, sizeClass, className)}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
