import { forwardRef, type ButtonHTMLAttributes } from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "./cn";

/**
 * shadcn Button (Tailwind v3 source), restyled in Routcore's tokens.
 * White text only sits on `rc-blue-deep` or darker (AA contrast); the logo
 * blue `rc-blue` is never a button fill. Use `asChild` to render a link.
 */
export const buttonVariants = cva(
  "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-xl font-medium tracking-[-0.01em] transition-[background-color,box-shadow,color,transform] duration-200 ease-[cubic-bezier(.16,1,.3,1)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rc-blue-deep focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary:
          "bg-rc-blue-deep text-white shadow-[0_8px_24px_-10px_rgba(14,111,208,0.6)] hover:bg-rc-blue-ink",
        secondary:
          "bg-white/75 text-rc-ink shadow-[inset_0_0_0_1px_rgba(11,31,59,0.16)] backdrop-blur-sm hover:bg-white hover:shadow-[inset_0_0_0_1px_rgba(11,31,59,0.28)]",
        ink: "bg-rc-ink text-white hover:bg-rc-ink-2",
        ghost: "text-rc-ink hover:bg-rc-blue-soft",
      },
      size: {
        md: "h-12 px-6 text-[15px]",
        sm: "h-10 px-4 text-[14px]",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
  },
);
Button.displayName = "Button";
