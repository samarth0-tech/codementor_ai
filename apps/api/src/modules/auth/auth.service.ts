import bcrypt from "bcryptjs";
import { OAuth2Client } from "google-auth-library";
import type { PublicUser, RegisterInput, LoginInput } from "@codementor/shared";
import { AppError } from "../../lib/errors.js";
import type { PrismaClient } from "../../lib/prisma.js";
import { ensureDemoAccount } from "../../seed/demo.js";

const publicUserSelect = {
  id: true,
  email: true,
  name: true,
  role: true,
  avatarUrl: true,
} as const;

export interface GoogleTokenPayload {
  sub: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
}

export interface GoogleTokenVerifier {
  verifyIdToken(credential: string, audience: string): Promise<GoogleTokenPayload | null>;
}

function defaultGoogleVerifier(): GoogleTokenVerifier {
  const client = new OAuth2Client();
  return {
    async verifyIdToken(credential: string, audience: string): Promise<GoogleTokenPayload | null> {
      const ticket = await client.verifyIdToken({ idToken: credential, audience });
      const payload = ticket.getPayload();
      if (!payload) return null;
      return {
        sub: payload.sub,
        email: payload.email,
        email_verified: payload.email_verified,
        name: payload.name,
        picture: payload.picture,
      };
    },
  };
}

export interface AuthServiceOptions {
  googleClientId?: string | undefined;
  googleVerifier?: GoogleTokenVerifier;
}

export class AuthService {
  // Used to burn the same CPU time when the email does not exist, so response timing
  // does not reveal which emails are registered.
  private readonly timingEqualizer: Promise<string>;
  private readonly googleClientId?: string | undefined;
  private readonly googleVerifier: GoogleTokenVerifier;

  constructor(
    private readonly prisma: PrismaClient,
    private readonly bcryptCost: number,
    options: AuthServiceOptions = {},
  ) {
    this.timingEqualizer = bcrypt.hash("timing-equalizer-not-a-real-password", bcryptCost);
    this.googleClientId = options.googleClientId;
    this.googleVerifier = options.googleVerifier ?? defaultGoogleVerifier();
  }

  async register(input: RegisterInput): Promise<PublicUser> {
    const passwordHash = await bcrypt.hash(input.password, this.bcryptCost);
    try {
      // Role is NOT taken from input: everyone who registers is a STUDENT.
      return await this.prisma.user.create({
        data: { email: input.email, name: input.name, passwordHash },
        select: publicUserSelect,
      });
    } catch (err) {
      if ((err as { code?: string }).code === "P2002") {
        throw AppError.conflict("An account with this email already exists", "EMAIL_TAKEN");
      }
      throw err;
    }
  }

  /** Returns the user if the credentials are right, or null. Never says WHICH part was wrong. */
  async verifyCredentials(input: LoginInput): Promise<PublicUser | null> {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email },
      select: { ...publicUserSelect, passwordHash: true, status: true },
    });

    const hash = user?.passwordHash ?? (await this.timingEqualizer);
    const passwordOk = await bcrypt.compare(input.password, hash);
    if (!user || !user.passwordHash || !passwordOk) return null;

    // Only someone who knows the right password can learn the account is suspended.
    if (user.status !== "ACTIVE") {
      throw AppError.forbidden("This account is suspended", "ACCOUNT_SUSPENDED");
    }

    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      avatarUrl: user.avatarUrl,
    };
  }

  /** Verifies a Google Identity Services ID token and finds/links/creates the user account. */
  async authenticateWithGoogle(credential: string): Promise<PublicUser> {
    if (!this.googleClientId) {
      throw AppError.unavailable(
        "Google Sign-In is not configured on this server",
        "GOOGLE_AUTH_NOT_CONFIGURED",
      );
    }

    let payload: GoogleTokenPayload | null = null;
    try {
      payload = await this.googleVerifier.verifyIdToken(credential, this.googleClientId);
    } catch {
      payload = null;
    }

    if (!payload || !payload.sub || !payload.email || payload.email_verified === false) {
      throw AppError.unauthenticated("Invalid Google credential", "INVALID_GOOGLE_TOKEN");
    }

    const googleId = payload.sub;
    const email = payload.email.trim().toLowerCase();
    const fallbackName = email.split("@")[0] || "Learner";
    const name = (payload.name?.trim() || fallbackName).slice(0, 80);
    const avatarUrl = payload.picture?.trim() || null;

    const existing = await this.prisma.user.findFirst({
      where: { OR: [{ googleId }, { email }] },
      select: { ...publicUserSelect, googleId: true, status: true },
    });

    if (existing) {
      if (existing.status !== "ACTIVE") {
        throw AppError.forbidden("This account is suspended", "ACCOUNT_SUSPENDED");
      }
      return this.prisma.user.update({
        where: { id: existing.id },
        data: {
          lastLoginAt: new Date(),
          ...(!existing.googleId ? { googleId } : {}),
          ...(avatarUrl ? { avatarUrl } : {}),
        },
        select: publicUserSelect,
      });
    }

    return this.prisma.user.create({
      data: {
        email,
        name,
        googleId,
        avatarUrl,
        passwordHash: null,
        role: "STUDENT",
        lastLoginAt: new Date(),
      },
      select: publicUserSelect,
    });
  }

  /** Authenticates the pre-populated demo account (auto-creating and seeding it if missing). */
  async authenticateDemo(): Promise<PublicUser> {
    const user = await ensureDemoAccount(this.prisma, this.bcryptCost);
    if (user.status !== "ACTIVE") {
      throw AppError.forbidden("This account is suspended", "ACCOUNT_SUSPENDED");
    }
    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      avatarUrl: user.avatarUrl,
    };
  }
}
