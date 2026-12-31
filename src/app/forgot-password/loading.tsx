import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/reui/input";
import { RecoveryShell } from "./recovery-shell";

export default function Loading() {
  return (
    <RecoveryShell>
      <p className="mb-2 text-xs font-medium uppercase tracking-[0.12em] text-v2-neutral-400">Account recovery</p>
      <h1 id="recovery-title" className="text-3xl font-semibold tracking-[-0.04em]">Forgot password?</h1>
      <p className="mt-3 text-sm leading-6 text-v2-neutral-400">No worries. Enter your account email and we’ll help you get back in.</p>
      <div className="mt-7" aria-busy="true" role="status" aria-label="Opening password recovery">
        <Field>
          <FieldLabel htmlFor="recovery-email">Email address</FieldLabel>
          <Input id="recovery-email" type="email" placeholder="you@company.com" disabled />
          <FieldDescription className="text-xs">Use the email address you signed up with.</FieldDescription>
        </Field>
        <Button size="lg" disabled className="mt-6 w-full text-sm">Send reset instructions <ArrowRight aria-hidden="true" /></Button>
      </div>
    </RecoveryShell>
  );
}
