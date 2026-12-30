import { ToggleGroup as ToggleGroupPrimitive } from "radix-ui";
import * as React from "react";

function ToggleGroup({
  className,
  orientation = "horizontal",
  children,
  ...props
}: React.ComponentProps<typeof ToggleGroupPrimitive.Root> & {
  orientation?: "horizontal" | "vertical";
}) {
  return (
    <ToggleGroupPrimitive.Root
      data-slot="toggle-group"
      className={className}
      orientation={orientation}
      {...props}
    >
      {children}
    </ToggleGroupPrimitive.Root>
  );
}

function ToggleGroupItem({
  className,
  children,

  ...props
}: React.ComponentProps<typeof ToggleGroupPrimitive.Item>) {
  return (
    <ToggleGroupPrimitive.Item data-slot="toggle-group-item" className={className} {...props}>
      {children}
    </ToggleGroupPrimitive.Item>
  );
}

export { ToggleGroup, ToggleGroupItem };
