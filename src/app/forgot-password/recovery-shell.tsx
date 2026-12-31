import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, KeyRound, Mail, ShieldCheck, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Loading and ready states share the exact same geometry to avoid recentering. */
export function RecoveryShell({ children, codeSent = false }: { children: ReactNode; codeSent?: boolean }) {
  return (
    <div className="flex min-h-full flex-col bg-v2-neutral-100 text-v2-neutral-600">
      <header className="flex items-center justify-between gap-4 px-5 py-6 sm:px-10">
        <Link href="/" className="inline-flex items-center gap-2.5" aria-label="SynergiSuite home">
          <span className="grid size-9 place-items-center rounded-xl bg-v2-neutral-600 text-v2-neutral-100"><Zap className="size-4" aria-hidden="true" /></span>
          <span className="text-sm font-semibold tracking-tight">SynergiSuite</span>
        </Link>
        <span className="hidden items-center gap-2 text-xs text-v2-neutral-400 sm:inline-flex">
          <ShieldCheck className="size-4" aria-hidden="true" /> Account recovery
        </span>
      </header>
      <section aria-labelledby="recovery-title" className="flex flex-1 items-center justify-center px-5 py-10 sm:py-16">
        <div className="w-full max-w-md">
          <div data-recovery-card className="rounded-2xl border border-v2-neutral-200 bg-v2-neutral-100 p-6 shadow-[0_8px_40px_-16px_rgba(0,0,0,0.14)] sm:p-8">
            <span className="mb-7 grid size-14 place-items-center rounded-2xl border border-v2-neutral-200 bg-v2-neutral-200/50">
              {codeSent ? <Mail className="size-6" aria-hidden="true" /> : <KeyRound className="size-6" aria-hidden="true" />}
            </span>
            {children}
          </div>
          <Button asChild variant="link" className="mx-auto mt-6 flex text-xs text-v2-neutral-400">
            <Link href="/sessions?form=signin"><ArrowLeft aria-hidden="true" /> Back to sign in</Link>
          </Button>
        </div>
      </section>
      <footer className="px-5 pb-6 text-center text-xs text-v2-neutral-400">A little help getting back to your workspace.</footer>
    </div>
  );
}
