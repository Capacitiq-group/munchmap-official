import { ButtonHTMLAttributes, HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export const Button = ({
  className,
  variant = "primary",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "outline" | "destructive" | "ghost";
}) => (
  <button
    className={cn(
      "inline-flex items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none",
      variant === "primary" && "bg-munchmap-carrot text-white hover:bg-munchmap-carrot/90",
      variant === "outline" && "border border-input bg-white hover:bg-muted",
      variant === "destructive" && "bg-munchmap-tomato text-white hover:bg-munchmap-tomato/90",
      variant === "ghost" && "hover:bg-muted",
      className
    )}
    {...props}
  />
);

export const Card = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("rounded-lg border bg-white shadow-sm", className)} {...props} />
);

export const Badge = ({
  className,
  tone = "neutral",
  ...props
}: HTMLAttributes<HTMLSpanElement> & {
  tone?: "neutral" | "success" | "warning" | "destructive";
}) => (
  <span
    className={cn(
      "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
      tone === "neutral" && "bg-gray-100 text-gray-800",
      tone === "success" && "bg-green-100 text-green-800",
      tone === "warning" && "bg-yellow-100 text-yellow-800",
      tone === "destructive" && "bg-red-100 text-red-800",
      className
    )}
    {...props}
  />
);

export const statusTone = (status: string): "neutral" | "success" | "warning" | "destructive" => {
  if (["approved", "captured", "authorized", "Approved"].includes(status)) return "success";
  if (["rejected", "failed", "released", "Declined"].includes(status)) return "destructive";
  if (["pending_review", "pending", "in_progress", "In Review"].includes(status)) return "warning";
  return "neutral";
};
