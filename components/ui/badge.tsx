import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "success" | "warning" | "danger" | "info" | "new";
}

export function Badge({
  className,
  variant = "new",
  ...props
}: BadgeProps) {
  const variantClass =
    variant === "success"
      ? "sk-badge--success"
      : variant === "warning"
        ? "sk-badge--warning"
        : variant === "danger"
          ? "sk-badge--danger"
          : variant === "info"
            ? "sk-badge--info"
            : "sk-badge--new";

  return <span className={cn("sk-badge", variantClass, className)} {...props} />;
}
