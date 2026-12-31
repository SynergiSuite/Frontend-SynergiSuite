"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { toast } from "@/components/reui/sonner";
import {
  dismissRateLimit,
  getRateLimitNotice,
  getServerRateLimitNotice,
  subscribeToRateLimit,
} from "@/lib/rate-limit";

const RATE_LIMIT_TOAST_ID = "app-rate-limit";

function RetryCountdown({ retryAt }: { retryAt: number | null }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (retryAt === null) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [retryAt]);

  const seconds = retryAt === null ? null : Math.max(0, Math.ceil((retryAt - now) / 1000));

  return (
    <span>
      Please wait before trying your action again.
      {seconds !== null && (
        <span className="mt-1 block font-medium" aria-live="off">
          {seconds > 0 ? `Try again in ${seconds} ${seconds === 1 ? "second" : "seconds"}.` : "You can try your action again now."}
        </span>
      )}
    </span>
  );
}

/** Rate limits use the shared notification stack and update one persistent toast. */
export function RateLimitNotice() {
  const notice = useSyncExternalStore(subscribeToRateLimit, getRateLimitNotice, getServerRateLimitNotice);

  useEffect(() => {
    if (!notice) {
      toast.dismiss(RATE_LIMIT_TOAST_ID);
      return;
    }

    toast.warning("Too many requests", {
      id: RATE_LIMIT_TOAST_ID,
      description: <RetryCountdown key={notice.retryAt ?? "unknown"} retryAt={notice.retryAt} />,
      duration: Infinity,
      onDismiss: dismissRateLimit,
    });
  }, [notice]);

  useEffect(() => () => { toast.dismiss(RATE_LIMIT_TOAST_ID); }, []);

  return null;
}
