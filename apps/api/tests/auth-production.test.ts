import express from "express";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { buildAllowedCorsOrigins } from "../src/app.js";
import { createErrorHandler } from "../src/middleware/errorHandler.js";
import { createLimiter, defaultLimits } from "../src/middleware/rateLimit.js";
import { requestId } from "../src/middleware/requestId.js";
import { AuthService, type GoogleTokenVerifier } from "../src/modules/auth/auth.service.js";
import type { PrismaClient } from "../src/lib/prisma.js";
import { createLogger } from "../src/lib/logger.js";

describe("Production auth, CORS, and rate limiting", () => {
  it("builds allowed CORS origins from comma-separated FRONTEND_URL alongside localhost:3000", () => {
    expect(buildAllowedCorsOrigins(undefined)).toEqual(["http://localhost:3000"]);
    expect(
      buildAllowedCorsOrigins("https://codementor.vercel.app/, https://staging.codementor.dev "),
    ).toEqual([
      "http://localhost:3000",
      "https://codementor.vercel.app",
      "https://staging.codementor.dev",
    ]);
  });

  it("rejects Google auth with 503 when GOOGLE_CLIENT_ID is not configured", async () => {
    const prisma = {} as unknown as PrismaClient;
    const service = new AuthService(prisma, 4);
    await expect(service.authenticateWithGoogle("token-123")).rejects.toMatchObject({
      status: 503,
      code: "GOOGLE_AUTH_NOT_CONFIGURED",
    });
  });

  it("rejects unverified or invalid Google ID tokens with 401", async () => {
    const verifier: GoogleTokenVerifier = {
      verifyIdToken: vi.fn(async () => ({
        sub: "google-sub-1",
        email: "user@example.com",
        email_verified: false,
      })),
    };
    const service = new AuthService({} as unknown as PrismaClient, 4, {
      googleClientId: "test-client-id",
      googleVerifier: verifier,
    });

    await expect(service.authenticateWithGoogle("token-abc")).rejects.toMatchObject({
      status: 401,
      code: "INVALID_GOOGLE_TOKEN",
    });
  });

  it("creates a new STUDENT user for a fresh verified Google login", async () => {
    const createMock = vi.fn(async ({ data }) => ({
      id: "00000000-0000-0000-0000-000000000001",
      email: data.email,
      name: data.name,
      role: "STUDENT",
      avatarUrl: data.avatarUrl,
    }));
    const prisma = {
      user: {
        findFirst: vi.fn(async () => null),
        create: createMock,
      },
    } as unknown as PrismaClient;

    const verifier: GoogleTokenVerifier = {
      verifyIdToken: vi.fn(async () => ({
        sub: "google-sub-999",
        email: "Ada@Example.com",
        email_verified: true,
        name: "Ada Lovelace",
        picture: "https://lh3.googleusercontent.com/a/photo",
      })),
    };

    const service = new AuthService(prisma, 4, {
      googleClientId: "test-client-id",
      googleVerifier: verifier,
    });

    const user = await service.authenticateWithGoogle("valid-id-token");
    expect(verifier.verifyIdToken).toHaveBeenCalledWith("valid-id-token", "test-client-id");
    expect(createMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          email: "ada@example.com",
          name: "Ada Lovelace",
          googleId: "google-sub-999",
          avatarUrl: "https://lh3.googleusercontent.com/a/photo",
          passwordHash: null,
          role: "STUDENT",
        }),
      }),
    );
    expect(user).toMatchObject({
      email: "ada@example.com",
      name: "Ada Lovelace",
      role: "STUDENT",
    });
  });

  it("links googleId and avatarUrl when a verified Google email already exists", async () => {
    const updateMock = vi.fn(async () => ({
      id: "00000000-0000-0000-0000-000000000002",
      email: "existing@example.com",
      name: "Existing User",
      role: "STUDENT",
      avatarUrl: "https://lh3.googleusercontent.com/a/new-photo",
    }));
    const prisma = {
      user: {
        findFirst: vi.fn(async () => ({
          id: "00000000-0000-0000-0000-000000000002",
          email: "existing@example.com",
          name: "Existing User",
          role: "STUDENT",
          avatarUrl: null,
          googleId: null,
          status: "ACTIVE",
        })),
        update: updateMock,
      },
    } as unknown as PrismaClient;

    const verifier: GoogleTokenVerifier = {
      verifyIdToken: vi.fn(async () => ({
        sub: "google-sub-222",
        email: "existing@example.com",
        email_verified: true,
        name: "Existing User",
        picture: "https://lh3.googleusercontent.com/a/new-photo",
      })),
    };

    const service = new AuthService(prisma, 4, {
      googleClientId: "test-client-id",
      googleVerifier: verifier,
    });

    const user = await service.authenticateWithGoogle("valid-id-token");
    expect(updateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "00000000-0000-0000-0000-000000000002" },
        data: expect.objectContaining({
          googleId: "google-sub-222",
          avatarUrl: "https://lh3.googleusercontent.com/a/new-photo",
        }),
      }),
    );
    expect(user.avatarUrl).toBe("https://lh3.googleusercontent.com/a/new-photo");
  });

  it("configures aiAndExecutionIp rate limit at 30 requests per 15 minutes and returns clean 429 JSON", async () => {
    expect(defaultLimits.aiAndExecutionIp).toEqual({
      windowMs: 15 * 60 * 1000,
      limit: 30,
    });

    const app = express();
    app.use(requestId);
    app.post(
      "/limited",
      createLimiter({
        windowMs: 60_000,
        limit: 2,
        keyBy: "client",
        message: "Too many AI requests from this IP.",
      }),
      (_req, res) => {
        res.json({ ok: true });
      },
    );
    app.use(createErrorHandler(createLogger("silent")));

    expect((await request(app).post("/limited")).status).toBe(200);
    expect((await request(app).post("/limited")).status).toBe(200);
    const blocked = await request(app).post("/limited");
    expect(blocked.status).toBe(429);
    expect(blocked.body.error).toMatchObject({
      code: "RATE_LIMITED",
      message: "Too many AI requests from this IP.",
    });
  });
});
