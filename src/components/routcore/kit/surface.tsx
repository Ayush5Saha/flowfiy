import type { ComponentPropsWithoutRef, ElementType, ReactNode } from "react";
import { cn } from "./cn";

type SurfaceProps<T extends ElementType> = {
  as?: T;
  className?: string;
  children: ReactNode;
} & Omit<ComponentPropsWithoutRef<T>, "as" | "className" | "children">;

/**
 * Frosted panel for dense content that sits over the 3D scene (Systems, FAQ,
 * Contact, a tab panel). Solid white where `backdrop-filter` isn't supported,
 * so text never sits on a busy picture.
 */
export function Panel<T extends ElementType = "div">({ as, className, children, ...rest }: SurfaceProps<T>) {
  const Tag = (as ?? "div") as ElementType;
  return (
    <Tag
      className={cn(
        "rounded-rc-panel border border-rc-line bg-white shadow-rc-panel supports-[backdrop-filter]:bg-white/80 supports-[backdrop-filter]:backdrop-blur-xl",
        className,
      )}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/**
 * Card: white, hairline border, soft shadow. `interactive` adds the 2px hover
 * lift (CSS only), for cards that are links or buttons, or that invite a look.
 */
export function Card<T extends ElementType = "div">({
  as,
  className,
  children,
  interactive = false,
  ...rest
}: SurfaceProps<T> & { interactive?: boolean }) {
  const Tag = (as ?? "div") as ElementType;
  return (
    <Tag
      className={cn(
        "rounded-rc-card border border-rc-line bg-white shadow-rc-card",
        interactive &&
          "transition-[transform,box-shadow] duration-[240ms] ease-rc-out hover:-translate-y-0.5 hover:shadow-rc-card-hover motion-reduce:transition-none motion-reduce:hover:translate-y-0",
        className,
      )}
      {...rest}
    >
      {children}
    </Tag>
  );
}
