import { z } from "zod";
import { createLogger } from "../lib/logger.js";
import { createPrisma } from "../lib/prisma.js";
import { DEMO_EMAIL } from "./demo.js";
import { SEED_PROBLEMS } from "./problems.js";
import { seedDatabase } from "./seed.js";

// Usage: npm run db:seed -w @codementor/api
// Pass --skip-if-seeded (or SEED_SKIP_IF_POPULATED=true) at container startup so
// cold boots do not re-run every upsert once the catalog and demo user exist.
// To also create the first admin, set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD (10+ characters)
// in apps/api/.env for this run. Admins are never created through public registration.
const env = z
  .object({
    DATABASE_URL: z.string().min(1),
    SEED_ADMIN_EMAIL: z.email().optional(),
    SEED_ADMIN_PASSWORD: z.string().min(10).max(72).optional(),
    BCRYPT_COST: z.coerce.number().int().min(4).max(15).default(12),
  })
  .parse(process.env);

const skipIfSeeded =
  process.argv.includes("--skip-if-seeded") || process.env.SEED_SKIP_IF_POPULATED === "true";

async function shouldSkipSeed(prisma: ReturnType<typeof createPrisma>): Promise<boolean> {
  if (!skipIfSeeded) return false;
  const [problemCount, demoUser] = await Promise.all([
    prisma.problem.count(),
    prisma.user.findUnique({ where: { email: DEMO_EMAIL }, select: { id: true } }),
  ]);
  return problemCount >= SEED_PROBLEMS.length && demoUser !== null;
}

const logger = createLogger("info");
const prisma = createPrisma(env.DATABASE_URL);
try {
  if (await shouldSkipSeed(prisma)) {
    logger.info({ skipped: true }, "Database already seeded; skipping full seed");
  } else {
    const result = await seedDatabase(prisma, {
      adminEmail: env.SEED_ADMIN_EMAIL,
      adminPassword: env.SEED_ADMIN_PASSWORD,
      bcryptCost: env.BCRYPT_COST,
      seedDemo: true,
    });
    logger.info(result, "Seed complete");
  }
} finally {
  await prisma.$disconnect();
}
