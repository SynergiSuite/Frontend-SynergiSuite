"use client";

import { useRef, type Ref } from "react";
import { cn } from "@/lib/utils";

type InputOTPProps = {
  value: string[];
  onValueChange: (value: string[]) => void;
  disabled?: boolean;
  invalid?: boolean;
  labelledBy: string;
  describedBy?: string;
  firstInputRef?: Ref<HTMLInputElement>;
};

/** Six-digit ReUI-style code entry with paste, autofill, and keyboard navigation. */
export function InputOTP({ value, onValueChange, disabled, invalid, labelledBy, describedBy, firstInputRef }: InputOTPProps) {
  const inputs = useRef<Array<HTMLInputElement | null>>([]);

  function fillDigits(text: string, index: number) {
    const digits = text.replace(/\D/g, "").slice(0, 6);
    if (!digits) return;
    const start = digits.length === 6 ? 0 : index;
    const next = [...value];
    for (let offset = 0; offset < digits.length && start + offset < 6; offset++) {
      next[start + offset] = digits[offset];
    }
    onValueChange(next);
    inputs.current[Math.min(start + digits.length, 5)]?.focus({ preventScroll: true });
  }

  return (
    <div role="group" aria-labelledby={labelledBy} aria-describedby={describedBy} className="grid grid-cols-6 gap-2 sm:gap-2.5">
      {Array.from({ length: 6 }, (_, index) => (
        <input
          key={index}
          ref={(input) => {
            inputs.current[index] = input;
            if (index === 0) {
              if (typeof firstInputRef === "function") firstInputRef(input);
              else if (firstInputRef) firstInputRef.current = input;
            }
          }}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          maxLength={6}
          aria-label={`Digit ${index + 1} of 6`}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          value={value[index] ?? ""}
          disabled={disabled}
          onFocus={(event) => event.currentTarget.select()}
          onChange={(event) => {
            if (!event.target.value) {
              const next = [...value];
              next[index] = "";
              onValueChange(next);
            } else fillDigits(event.target.value, index);
          }}
          onPaste={(event) => {
            event.preventDefault();
            fillDigits(event.clipboardData.getData("text"), index);
          }}
          onKeyDown={(event) => {
            if (event.key === "Backspace") {
              event.preventDefault();
              const target = value[index] ? index : Math.max(0, index - 1);
              const next = [...value];
              next[target] = "";
              onValueChange(next);
              inputs.current[target]?.focus({ preventScroll: true });
            } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
              event.preventDefault();
              const target = Math.max(0, Math.min(5, index + (event.key === "ArrowLeft" ? -1 : 1)));
              inputs.current[target]?.focus({ preventScroll: true });
            }
          }}
          className={cn(
            "h-12 min-w-0 w-full rounded-xl border border-v2-neutral-300 bg-v2-neutral-100 text-center text-xl font-semibold tabular-nums text-v2-neutral-600 outline-none transition-[border-color,box-shadow] focus-visible:border-v2-neutral-600 focus-visible:ring-[3px] focus-visible:ring-v2-neutral-400/20 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/15 sm:h-14",
          )}
        />
      ))}
    </div>
  );
}
