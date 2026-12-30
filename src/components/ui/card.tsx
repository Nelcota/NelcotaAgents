import * as React from "react";

function Card({
  className,
  size = "default",
  ...props
}: React.ComponentProps<"section"> & { size?: "default" | "sm" }) {
  return <section data-slot="card" data-size={size} className={className} {...props} />;
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-content" className={className} {...props} />;
}

function CardTitle({ className, children, ...props }: React.ComponentProps<"h2">) {
  return (
    <h2 data-slot="card-title" className={className} {...props}>
      {children}
    </h2>
  );
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-header" className={className} {...props} />;
}

function CardDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="card-description" className={className} {...props} />;
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-footer" className={className} {...props} />;
}

export { Card, CardContent, CardTitle, CardHeader, CardDescription, CardFooter };
