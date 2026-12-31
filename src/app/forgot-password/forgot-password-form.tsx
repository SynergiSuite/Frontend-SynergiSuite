"use client";

import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, Check, LoaderCircle, RotateCcw } from "lucide-react";
import { gsap } from "gsap";
import { z } from "zod";
import { RecoveryShell } from "./recovery-shell";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { FormError } from "@/components/reui/form-error";
import { Input } from "@/components/reui/input";
import { InputOTP } from "@/components/reui/input-otp";
import { getAuthErrorMessage } from "@/lib/auth-errors";

const emailSchema = z.email("Please enter a valid email address.");
const emptyCode = () => Array<string>(6).fill("");

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const [code, setCode] = useState(emptyCode);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [resendAt, setResendAt] = useState(0);
  const [now, setNow] = useState(0);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const pendingRef = useRef(false);
  const codeRegionRef = useRef<HTMLDivElement>(null);
  const busy = isSubmitting || isVerifying;

  useLayoutEffect(() => {
    const region = codeRegionRef.current;
    if (!region) return;
    const context = gsap.context(() => {
      const media = gsap.matchMedia();
      media.add({ reduce: "(prefers-reduced-motion: reduce)", normal: "(prefers-reduced-motion: no-preference)" }, (scope) => {
        const reduce = Boolean(scope.conditions?.reduce);
        gsap.to(region, {
          height: submittedEmail ? "auto" : 0,
          autoAlpha: submittedEmail ? 1 : 0,
          duration: reduce ? 0 : 0.34,
          ease: "power2.out",
          overwrite: "auto",
          onComplete: () => {
            if (submittedEmail && !pendingRef.current) {
              codeRef.current?.focus({ preventScroll: true });
              codeRef.current?.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
            }
          },
        });
      });
    }, region);
    return () => context.revert();
  }, [submittedEmail]);
  const resendSeconds = Math.max(0, Math.ceil((resendAt - now) / 1000));

  useEffect(() => { titleRef.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => { if (formError) errorRef.current?.focus({ preventScroll: true }); }, [formError]);
  useEffect(() => {
    if (!resendAt) return;
    const timer = window.setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (time >= resendAt) window.clearInterval(timer);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendAt]);

  async function requestCode(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (pendingRef.current) return;
    setFormError(null);
    const validation = emailSchema.safeParse(email.trim());
    if (!validation.success) {
      setEmailError(email.trim() ? validation.error.issues[0].message : "Please enter your email address.");
      emailRef.current?.focus();
      return;
    }

    pendingRef.current = true;
    setIsSubmitting(true);
    setEmailError(null);
    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: validation.data }),
      });
      if (!response.ok) {
        const payload: unknown = await response.json().catch(() => null);
        const fallback = "We couldn’t send a reset code. Please try again.";
        throw new Error(response.status === 429
          ? "Too many attempts. Please wait before trying again."
          : response.status >= 500 ? fallback : getAuthErrorMessage(payload, fallback));
      }
      setSubmittedEmail(validation.data);
      setCode(emptyCode());
      setCodeError(null);
      setIsVerified(false);
      const sentAt = Date.now();
      setNow(sentAt);
      setResendAt(sentAt + 60_000);
    } catch (error) {
      setFormError(getAuthErrorMessage(error, "We couldn’t send a reset code. Check your connection and try again."));
    } finally {
      pendingRef.current = false;
      setIsSubmitting(false);
    }
  }

  async function verifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!submittedEmail || pendingRef.current || isVerified) return;
    const otp = code.join("");
    if (!/^\d{6}$/.test(otp)) {
      setCodeError("Please enter all six digits from your email.");
      codeRef.current?.focus({ preventScroll: true });
      return;
    }
    pendingRef.current = true;
    setIsVerifying(true);
    setFormError(null);
    setCodeError(null);
    try {
      const response = await fetch("/api/auth/forgot-password/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: submittedEmail, otp }),
      });
      if (!response.ok) {
        const payload: unknown = await response.json().catch(() => null);
        const fallback = "We couldn’t verify your code. Please try again.";
        setCodeError(response.status === 429
          ? "Too many attempts. Please wait before trying again."
          : response.status >= 500 ? fallback : getAuthErrorMessage(payload, "This code is invalid or has expired. Please try again or request a new one."));
        return;
      }
      setIsVerified(true);
    } catch (error) {
      setCodeError(getAuthErrorMessage(error, "We couldn’t verify your code. Check your connection and try again."));
    } finally {
      pendingRef.current = false;
      setIsVerifying(false);
    }
  }

  function changeEmail() {
    setSubmittedEmail(null);
    setCode(emptyCode());
    setCodeError(null);
    setIsVerified(false);
    setFormError(null);
    setEmailError(null);
    setResendAt(0);
    window.requestAnimationFrame(() => emailRef.current?.focus({ preventScroll: true }));
  }

  return (
    <RecoveryShell codeSent={Boolean(submittedEmail)}>
      <p className="mb-2 text-xs font-medium uppercase tracking-[0.12em] text-v2-neutral-400">Account recovery</p>
      <h1 ref={titleRef} tabIndex={-1} id="recovery-title" className="text-3xl font-semibold tracking-[-0.04em] outline-none">Forgot password?</h1>
      <p className="mt-3 text-sm leading-6 text-v2-neutral-400">No worries. Enter your account email and we’ll help you get back in.</p>

      <form onSubmit={(event) => { if (submittedEmail) event.preventDefault(); else void requestCode(event); }} noValidate className="mt-7" aria-busy={isSubmitting}>
        <FormError ref={errorRef} title="Unable to send a code" className="mb-5">{formError}</FormError>
        <Field data-invalid={Boolean(emailError)}>
          <div className="flex items-center justify-between gap-3">
            <FieldLabel htmlFor="recovery-email">Email address</FieldLabel>
            {submittedEmail && <Button type="button" variant="link" disabled={busy} className="text-xs text-v2-neutral-400" onClick={changeEmail}>Change email</Button>}
          </div>
          <Input
            ref={emailRef}
            id="recovery-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="you@company.com"
            value={email}
            required
            readOnly={Boolean(submittedEmail)}
            disabled={busy}
            aria-invalid={Boolean(emailError)}
            aria-describedby={emailError ? "recovery-email-error" : "recovery-email-hint"}
            onChange={(event) => { setEmail(event.target.value); setEmailError(null); setFormError(null); }}
          />
          <FieldDescription id="recovery-email-hint" className="text-xs">Use the email address you signed up with.</FieldDescription>
          <FieldError id="recovery-email-error">{emailError}</FieldError>
        </Field>
        <Button type="submit" size="lg" disabled={busy || Boolean(submittedEmail)} className="mt-6 w-full text-sm">
          {isSubmitting ? <><LoaderCircle className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> Sending code…</> : submittedEmail ? <><Check aria-hidden="true" /> Reset code requested</> : <>Send reset instructions <ArrowRight aria-hidden="true" /></>}
        </Button>
      </form>

      <div
        ref={codeRegionRef}
        aria-hidden={!submittedEmail}
        inert={!submittedEmail}
        style={{ height: 0, opacity: 0, visibility: "hidden" }}
        className="overflow-hidden"
      >
            <div className="mt-7 border-t border-v2-neutral-200 pt-6">
              <h2 id="recovery-code-label" className="text-base font-semibold tracking-tight">Enter your verification code</h2>
              <p id="recovery-code-hint" role="status" className="mt-2 mb-5 text-xs leading-5 text-v2-neutral-400">If an account exists for this email, you’ll receive a six-digit code. Enter it below.</p>
              <form onSubmit={verifyCode} noValidate aria-busy={isVerifying}>
                <InputOTP
                  value={code}
                  onValueChange={(digits) => { setCode(digits); setCodeError(null); }}
                  firstInputRef={codeRef}
                  disabled={busy || isVerified || !submittedEmail}
                  invalid={Boolean(codeError)}
                  labelledBy="recovery-code-label"
                  describedBy={codeError ? "recovery-code-error" : "recovery-code-hint"}
                />
                <FieldError id="recovery-code-error" className="mt-3">{codeError}</FieldError>
                <Button type="submit" size="lg" disabled={busy || isVerified || !submittedEmail} className="mt-5 w-full text-sm">
                  {isVerifying ? <><LoaderCircle className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> Verifying code…</> : isVerified ? <><Check aria-hidden="true" /> Code verified</> : <>Verify code <ArrowRight aria-hidden="true" /></>}
                </Button>
                {isVerified && <p role="status" className="mt-3 text-sm font-medium text-v2-neutral-500">Your verification code was accepted.</p>}
              </form>
              <p className="mt-4 text-xs leading-5 text-v2-neutral-400">Check your spam or junk folder if you don’t see the email.</p>
              <div className="mt-5 flex items-center justify-between gap-3 text-xs text-v2-neutral-400">
                <span>Didn’t receive a code?</span>
                <Button type="button" variant="link" className="text-xs" disabled={busy || isVerified || resendSeconds > 0} onClick={() => void requestCode()}>
                  <RotateCcw className="size-3.5" aria-hidden="true" />{resendSeconds > 0 ? `Resend in ${resendSeconds}s` : "Resend code"}
                </Button>
              </div>
            </div>
      </div>
    </RecoveryShell>
  );
}
