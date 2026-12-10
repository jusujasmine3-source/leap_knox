import { Loader2 } from "lucide-react";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-primary text-white hover:bg-primary-600 disabled:bg-primary/40 disabled:text-white/60",
  secondary:
    "bg-secondary text-white hover:bg-secondary/90 disabled:bg-secondary/40 disabled:text-white/60",
  outline:
    "border border-border bg-surface text-text hover:bg-background disabled:border-border/50 disabled:text-text-muted",
  ghost:
    "bg-transparent text-text hover:bg-background disabled:text-text-muted",
  danger:
    "bg-danger text-white hover:bg-danger/90 disabled:bg-danger/40 disabled:text-white/60",
};

const SIZES: Record<Size, string> = {
  sm: "h-8 px-3 text-xs gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-12 px-6 text-base gap-2.5",
};

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  type?: "button" | "submit" | "reset";
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  type = "button",
  children,
  className = "",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      {...props}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center whitespace-nowrap rounded-md border border-transparent font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-60 ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
    >
      {loading && (
        <Loader2 size={16} className="animate-spin shrink-0" aria-hidden />
      )}
      {!loading && children}
    </button>
  );
}