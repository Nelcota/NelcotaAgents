import { Slot } from "radix-ui";
import * as React from "react";

function Badge({
  className,

  asChild = false,
  ...props
}: React.ComponentProps<"span"> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span";

  return (
    <Comp
      data-slot="badge"

      className={className}
      {...props}
    />
  );
}

export { Badge };
