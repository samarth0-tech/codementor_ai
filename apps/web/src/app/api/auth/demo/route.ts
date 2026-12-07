import { NextResponse, type NextRequest } from "next/server";
import { AuthError } from "next-auth";
import { signIn } from "@/auth";
import { safeRedirectPath } from "@/lib/redirect";
import { getServerEnv } from "@/lib/server/env";
import { isSameOrigin } from "@/lib/server/forward";

export async function POST(request: NextRequest) {
  const env = getServerEnv();
  const expectedOrigin = env.AUTH_URL ? new URL(env.AUTH_URL).origin : request.nextUrl.origin;
  if (
    !isSameOrigin(
      request.method,
      {
        origin: request.headers.get("origin"),
        secFetchSite: request.headers.get("sec-fetch-site"),
      },
      expectedOrigin,
    )
  ) {
    return NextResponse.json(
      { error: { code: "CROSS_ORIGIN_BLOCKED", message: "Cross-site request blocked" } },
      { status: 403 },
    );
  }

  let callbackUrl: string | undefined;
  try {
    const body = (await request.json().catch(() => null)) as { callbackUrl?: unknown } | null;
    if (body && typeof body.callbackUrl === "string") {
      callbackUrl = body.callbackUrl;
    }
  } catch {
    // Empty body is fine for demo login
  }

  try {
    await signIn("demo", { redirect: false });
  } catch (error) {
    if (error instanceof AuthError) {
      const code = (error as { code?: string }).code;
      if (code === "rate_limited") {
        return NextResponse.json(
          {
            error: {
              code: "RATE_LIMITED",
              message: "Too many sign-in attempts. Please wait a few minutes and try again.",
            },
          },
          { status: 429 },
        );
      }
      if (code === "backend_unavailable") {
        return NextResponse.json(
          {
            error: {
              code: "BACKEND_UNAVAILABLE",
              message: "The server is waking up or temporarily unreachable. Please retry shortly.",
            },
          },
          { status: 503 },
        );
      }
    }
    return NextResponse.json(
      { error: { code: "DEMO_LOGIN_FAILED", message: "Demo login is temporarily unavailable." } },
      { status: 500 },
    );
  }

  return NextResponse.json({
    ok: true,
    redirectTo: safeRedirectPath(callbackUrl ?? null),
  });
}
