import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { googleLoginSchema, loginSchema, type PublicUser } from "@codementor/shared";
import { backendRequest } from "@/lib/server/backend";
import { clientIpFrom } from "@/lib/server/ip";

export const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60; // 7 days (approved in ADR 0001)

export class SuspendedAccountError extends CredentialsSignin {
  code = "suspended";
}
export class RateLimitedError extends CredentialsSignin {
  code = "rate_limited";
}
export class GoogleNotConfiguredError extends CredentialsSignin {
  code = "google_not_configured";
}
export class BackendUnavailableError extends CredentialsSignin {
  code = "backend_unavailable";
}

async function resolveAuthResponse(res: Response, invalidIsNull: boolean) {
  if (res.status === 401 && invalidIsNull) return null;
  if (res.status === 401) throw new CredentialsSignin();
  if (res.status === 403) throw new SuspendedAccountError();
  if (res.status === 429) throw new RateLimitedError();
  if (res.status === 503) throw new GoogleNotConfiguredError();
  if (!res.ok) throw new BackendUnavailableError();

  const { user } = (await res.json()) as { user: PublicUser };
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    image: user.avatarUrl ?? null,
  };
}

/**
 * Auth.js owns the login SESSION (an encrypted, httpOnly cookie). It does not own users or
 * passwords: authorize() asks Express to check credentials/tokens/demo and gets back only
 * { id, email, name, role, avatarUrl }. No tokens are issued by Express.
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt", maxAge: SESSION_MAX_AGE_SECONDS },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      id: "credentials",
      credentials: { email: {}, password: {} },
      async authorize(raw, request) {
        const parsed = loginSchema.safeParse(raw);
        if (!parsed.success) return null;

        let res: Response;
        try {
          res = await backendRequest("/auth/verify-credentials", {
            method: "POST",
            json: parsed.data,
            identity: { ip: clientIpFrom(request.headers) },
          });
        } catch {
          throw new BackendUnavailableError();
        }
        return resolveAuthResponse(res, true);
      },
    }),
    Credentials({
      id: "google-token",
      credentials: { credential: {} },
      async authorize(raw, request) {
        const parsed = googleLoginSchema.safeParse(raw);
        if (!parsed.success) return null;

        let res: Response;
        try {
          res = await backendRequest("/auth/google", {
            method: "POST",
            json: parsed.data,
            identity: { ip: clientIpFrom(request.headers) },
          });
        } catch {
          throw new BackendUnavailableError();
        }
        return resolveAuthResponse(res, false);
      },
    }),
    Credentials({
      id: "demo",
      credentials: {},
      async authorize(_raw, request) {
        let res: Response;
        try {
          res = await backendRequest("/auth/demo", {
            method: "POST",
            identity: { ip: clientIpFrom(request.headers) },
          });
        } catch {
          throw new BackendUnavailableError();
        }
        return resolveAuthResponse(res, false);
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id as string;
        token.role = user.role;
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.id;
      session.user.role = token.role;
      return session;
    },
  },
});
