import { Toaster as Sonner, type ToasterProps } from "sonner";

import { Success } from "@/icons/status";

export function Toaster(props: ToasterProps) {
  return (
    <Sonner
      containerAriaLabel="Notificações"
      theme="dark"
      position="bottom-center"
      duration={3500}
      icons={{ success: <Success /> }}
      toastOptions={{ unstyled: true, className: "panel-dialog panel-feedback" }}
      {...props}
    />
  );
}
