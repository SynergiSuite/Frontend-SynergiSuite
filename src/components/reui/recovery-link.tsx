"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import Link, { useLinkStatus } from "next/link";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

function RecoveryLinkLabel() {
  const { pending } = useLinkStatus();
  return (
    <span className="relative inline-flex items-center">
      Forgot password?
      {pending && <span role="status" className="absolute -right-5"><LoaderCircle className="size-3.5 animate-spin motion-reduce:animate-none" aria-hidden="true" /><span className="sr-only">Opening recovery…</span></span>}
    </span>
  );
}

export function RecoveryLink({ className }: { className?: string }) {
  const router = useRouter();
  const finishTransition = useRef<(() => void) | null>(null);

  // Resolve once React commits the destination and unmounts this link.
  useLayoutEffect(() => () => {
    finishTransition.current?.();
    finishTransition.current = null;
  }, []);

  useEffect(() => {
    router.prefetch("/forgot-password");
  }, [router]);

  return (
    <Link
      href="/forgot-password"
      prefetch
      onNavigate={(event) => {
        if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        event.preventDefault();
        if (finishTransition.current) return;

        const transition = document.startViewTransition(() => new Promise<void>((resolve) => {
          finishTransition.current = resolve;
          router.push("/forgot-password");
        }));
        // Cold routes must never freeze input while waiting on compilation/network.
        const timeout = window.setTimeout(() => transition.skipTransition(), 250);
        void transition.ready.catch(() => undefined);
        void transition.finished.catch(() => undefined).finally(() => window.clearTimeout(timeout));
      }}
      className={cn("inline-flex items-center rounded-sm text-xs font-medium text-v2-neutral-400 transition-colors hover:text-v2-neutral-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-v2-neutral-400/30 focus-visible:ring-offset-2", className)}
    >
      <RecoveryLinkLabel />
    </Link>
  );
}
