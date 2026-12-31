"use client";

import { useId, type ComponentProps } from "react";
import { CircleAlert } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { cn } from "@/lib/utils";

/** Persistent feedback beside the form; the user's input stays available to fix. */
export function FormError({
  title = "Unable to submit",
  children,
  className,
  ...props
}: Omit<ComponentProps<"div">, "title"> & { title?: string }) {
  const id = useId();
  if (!children) return null;

  return (
    <Alert
      variant="destructive"
      tabIndex={-1}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-description`}
      className={cn(
        "rounded-xl has-[>svg]:grid-cols-[2rem_1fr] [&>svg]:size-8 [&>svg]:translate-y-0 [&>svg]:rounded-lg [&>svg]:bg-destructive/10 [&>svg]:p-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive/30",
        className,
      )}
      {...props}
    >
      <CircleAlert aria-hidden="true" className="row-span-2" />
      <AlertTitle id={`${id}-title`} className="text-sm leading-5">{title}</AlertTitle>
      <AlertDescription id={`${id}-description`} className="min-w-0 break-words text-xs leading-5 opacity-90">
        {children}
      </AlertDescription>
    </Alert>
  );
}

export function FieldErrorMessage({ children, className, ...props }: ComponentProps<"div">) {
  if (!children) return null;

  return (
    <div
      role="alert"
      data-slot="field-error"
      className={cn("flex items-start gap-2 text-xs font-medium leading-5 text-destructive", className)}
      {...props}
    >
      <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 break-words">{children}</div>
    </div>
  );
}
