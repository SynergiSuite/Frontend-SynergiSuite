import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** ReUI input surface adapted to the workspace's neutral theme. */
export function Input({ className, type = "text", ...props }: ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "flex h-12 w-full min-w-0 rounded-xl border border-v2-neutral-300 bg-v2-neutral-100 px-4 py-2 text-sm text-v2-neutral-600 outline-none transition-[border-color,box-shadow] placeholder:text-v2-neutral-300 hover:border-v2-neutral-400 focus-visible:border-v2-neutral-600 focus-visible:ring-[3px] focus-visible:ring-v2-neutral-400/20 aria-invalid:border-destructive aria-invalid:ring-[3px] aria-invalid:ring-destructive/15 disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
