/** Read displayable auth messages without coercing events or objects to strings. */
export function getAuthErrorMessage(error: unknown, fallback: string): string {
  if (typeof Event !== "undefined" && error instanceof Event) return fallback;

  const message = typeof error === "string"
    ? error
    : typeof error === "object" && error !== null && "message" in error
      ? error.message
      : undefined;

  if (Array.isArray(message)) {
    const messages = message
      .filter((item): item is string => typeof item === "string")
      .map((item) => getAuthErrorMessage(item, ""))
      .filter(Boolean);
    return messages.join(" ") || fallback;
  }

  if (typeof message !== "string") return fallback;
  const text = message.trim();
  if (!text || /\[object\s+[^\]]+\]/i.test(text)) return fallback;
  return text;
}

/** Inspect the status even when a proxy returns an empty or non-JSON error. */
export async function readAuthResponse<T>(
  response: Response,
  fallback: string,
  kind: "signin" | "signup",
): Promise<T> {
  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401 && kind === "signin") {
      throw new Error("The email or password is incorrect. Please try again.");
    }
    if (response.status === 429) {
      throw new Error("Too many attempts. Please wait before trying again.");
    }
    if (response.status >= 500) {
      throw new Error("We could not reach the sign-in service. Please try again shortly.");
    }
    throw new Error(getAuthErrorMessage(payload, fallback));
  }

  if (typeof payload !== "object" || payload === null) {
    throw new Error(fallback);
  }
  return payload as T;
}
