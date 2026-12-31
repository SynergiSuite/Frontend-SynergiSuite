import { NextResponse } from "next/server";
import { z } from "zod";
import { proxyBackendRequest } from "../../../_backend-proxy";

const schema = z.object({
  email: z.string().trim().pipe(z.email()),
  otp: z.string().regex(/^\d{6}$/),
});

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const validation = schema.safeParse(body);
  if (!validation.success) {
    return NextResponse.json(
      { message: "Enter a valid email address and a six-digit code." },
      { status: 400 },
    );
  }
  return proxyBackendRequest(new Request(request.url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(validation.data),
  }), { backendPath: "/auth/forgot-password" });
}
