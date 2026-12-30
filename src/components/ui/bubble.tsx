import { Slot } from "radix-ui";
import * as React from "react";

function Bubble({
  align = "start",
  className,
  ...props
}: React.ComponentProps<"div"> & {
  align?: "start" | "end";
}) {
  return (
    <div
      data-slot="bubble"

      data-align={align}
      className={className}
      {...props}
    />
  );
}

function BubbleContent({
  asChild = false,
  className,
  ...props
}: React.ComponentProps<"div"> & {
  asChild?: boolean;
}) {
  const Comp = asChild ? Slot.Root : "div";

  return <Comp data-slot="bubble-content" className={className} {...props} />;
}

export { Bubble, BubbleContent };
