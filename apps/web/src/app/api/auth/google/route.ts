import { NextResponse, type NextRequest } from "next/server";
import { AuthError } from "next-auth";
import { z } from "zod";
import { signIn } from "@/auth";
import { safeRedirectPath } from "@/lib/redirect";
import { getServerEnv } from "@/lib/server/env";
import { isSameOrigin } from "@/lib/server/forward";

const bodySchema = z.object({
  credential: z.string().min(1, "Google credential is required").max(8192),
  callbackUrl: z.string().optional(),
});

function authErrorResponse(error: AuthError) {
  const code = (error as { code?: string }).code;
  if (code === "suspended") {
    return NextResponse.json(
      { error: { code: "ACCOUNT_SUSPENDED", message: "This account is suspended." } },
      { status: 403 },
    );
  }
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
  if (code === "google_not_configured") {
    return NextResponse.json(
      {
        error: {
          code: "GOOGLE_AUTH_NOT_CONFIGURED",
          message: "Google Sign-In is not configured on the backend server.",
        },
      },
      { status: 503 },
    );
  }
  if (code === "backend_unavailable") {
    return NextResponse.json(
      {
        error: {
          code: "BACKEND_UNAVAILABLE",
          message: "The server is waking up or temporarily unreachable. Please try again.",
        },
      },
      { status: 503 },
    );
  }
  return NextResponse.json(
    {
      error: {
        code: "INVALID_GOOGLE_TOKEN",
        message: "Google sign-in could not be verified. Please try again.",
      },
    },
    { status: 401 },
  );
}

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

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_JSON", message: "Request body must be valid JSON" } },
      { status: 400 },
    );
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_FAILED", message: "Missing Google credential" } },
      { status: 400 },
    );
  }

  try {
    await signIn("google-token", {
      credential: parsed.data.credential,
      redirect: false,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return authErrorResponse(error);
    }
    return NextResponse.json(
      { error: { code: "AUTH_ERROR", message: "Google sign-in failed. Please try again." } },
      { status: 500 },
    );
  }

  return NextResponse.json({
    ok: true,
    redirectTo: safeRedirectPath(parsed.data.callbackUrl ?? null),
  });
}
