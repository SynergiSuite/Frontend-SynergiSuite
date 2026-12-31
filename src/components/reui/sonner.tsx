"use client";

import type { CSSProperties } from "react";
import { CircleCheck, CircleX, Info, LoaderCircle, TriangleAlert, X } from "lucide-react";
import { useTheme } from "next-themes";
import { Toaster as Sonner, type ToasterProps } from "sonner";
import { cn } from "@/lib/utils";

// ReUI Sonner pattern, adapted to the app's theme and notification flow.
// https://reui.io/components/sonner
export { toast } from "sonner";

export function Toaster({ className, toastOptions, icons, style, ...props }: ToasterProps) {
  const { resolvedTheme } = useTheme();

  return (
    <Sonner
      theme={resolvedTheme === "dark" ? "dark" : "system"}
      position="top-right"
      offset={24}
      mobileOffset={16}
      gap={12}
      visibleToasts={3}
      duration={5000}
      closeButton
      expand
      containerAriaLabel="Notifications"
      className={cn("reui-toaster", className)}
      style={{
        "--normal-bg": "var(--popover)",
        "--normal-text": "var(--popover-foreground)",
        "--normal-border": "var(--border)",
        "--width": "380px",
        ...style,
      } as CSSProperties}
      icons={{
        success: <CircleCheck className="size-[18px]" aria-hidden="true" />,
        error: <CircleX className="size-[18px]" aria-hidden="true" />,
        info: <Info className="size-[18px]" aria-hidden="true" />,
        warning: <TriangleAlert className="size-[18px]" aria-hidden="true" />,
        loading: <LoaderCircle className="size-[18px] animate-spin motion-reduce:animate-none" aria-hidden="true" />,
        close: <X className="size-3.5" aria-hidden="true" />,
        ...icons,
      }}
      toastOptions={{
        ...toastOptions,
        closeButtonAriaLabel: "Dismiss notification",
        classNames: {
          ...toastOptions?.classNames,
          toast: cn("reui-toast", toastOptions?.classNames?.toast),
        },
      }}
      {...props}
    />
  );
}
