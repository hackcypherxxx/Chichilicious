import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cn } from "@/lib/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "ink" | "outline" | "subtle" | "danger" | "ghost" | "ivory";
  size?: "sm" | "md" | "lg";
  asChild?: boolean;
  loading?: boolean;
}

const variantClasses: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary:
    "bg-burnt-orange text-ink font-semibold hover:bg-burnt-orange-hover hover:shadow-[0_14px_30px_-14px_rgba(217,84,30,0.72)] active:bg-burnt-orange-active active:scale-[0.985] border border-burnt-orange hover:border-burnt-orange-hover focus-visible:outline-ink",
  ink: "bg-ink text-cream font-medium hover:bg-burnt-orange hover:text-ink hover:border-burnt-orange active:scale-[0.985] border border-ink",
  outline:
    "bg-white/70 text-ink border border-ink/22 hover:border-ink hover:bg-ink hover:text-cream active:scale-[0.985]",
  subtle:
    "bg-cream-subtle text-ink border border-ink/16 hover:border-ink/35 hover:bg-ink/8 active:scale-[0.985]",
  ivory: "bg-cream text-ink border border-cream hover:bg-cream-subtle active:scale-[0.985]",
  danger: "bg-danger text-cream border border-danger hover:opacity-92 active:scale-[0.985]",
  ghost: "bg-transparent text-ink hover:bg-cream-subtle/80 active:scale-[0.985]",
};

const sizeClasses: Record<NonNullable<ButtonProps["size"]>, string> = {
  sm: "min-h-10 px-4.5 py-2 text-[13px]",
  md: "min-h-11 px-6 py-2.5 text-sm",
  lg: "min-h-12 px-7 py-3 text-[15px]",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      asChild = false,
      loading = false,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        disabled={asChild ? undefined : disabled || loading}
        aria-busy={loading || undefined}
        className={cn(
          "group inline-flex items-center justify-center gap-2 rounded-full font-medium transition-[background-color,border-color,color,transform,box-shadow] duration-220 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-burnt-orange disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none motion-reduce:active:scale-100 [&_svg]:transition-transform [&_svg]:duration-220 [&_svg]:ease-out hover:[&_svg]:translate-x-0.5 motion-reduce:hover:[&_svg]:translate-x-0",
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      >
        {asChild ? (
          children
        ) : (
          <>
            {loading ? (
              <span
                aria-hidden="true"
                className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
              />
            ) : null}
            {children}
          </>
        )}
      </Comp>
    );
  }
);
Button.displayName = "Button";
