import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import * as React from "react";

import { cn } from "@/lib/utils";

// Keep the existing screen styles while sharing the variant API with registry components.
const buttonVariants = cva("", {
  variants: {
    variant: {
      default: "",
      primary: "panel-primary",
      secondary: "panel-secondary",
      access: "main-button",
      destructive: "ag-delete",
    },
    size: { default: "", icon: "icon-action", agent: "ag-btn" },
  },
  defaultVariants: { variant: "default", size: "default" },
});

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : "button";

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
