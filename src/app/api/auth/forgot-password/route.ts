import { NextResponse } from "next/server";
import { z } from "zod";
import { proxyBackendRequest } from "../../_backend-proxy";

const requestSchema = z.object({ email: z.string().trim().pipe(z.email()) });

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const validation = requestSchema.safeParse(body);
  if (!validation.success) {
    return NextResponse.json(
      { message: "Please enter a valid email address." },
      { status: 400 },
    );
  }

  // Forward only the email; recovery does not require an authenticated session.
  const backendRequest = new Request(request.url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(validation.data),
  });
  return proxyBackendRequest(backendRequest, {
    backendPath: "/user/request-forgot-password",
  });
}
