import { Router, type RequestHandler } from "express";
import {
  adminCreateProblemSchema,
  adminProblemListQuerySchema,
  adminTestCaseSchema,
  adminUpdateProblemSchema,
  aiGenerateProblemsInputSchema,
  regenerateComponentSchema,
  type AdminCreateProblemInput,
  type AdminTestCaseInput,
  type AdminUpdateProblemInput,
  type AiGenerateProblemsInput,
  type RegenerateComponentInput,
} from "@codementor/shared";
import { createLimiter, defaultLimits, type Limits } from "../../middleware/rateLimit.js";
import { requireRole } from "../../middleware/requireRole.js";
import { validateBody } from "../../middleware/validate.js";
import type { AdminProblemService } from "./admin-problems.service.js";
import type { ProblemGenerationService } from "./problem-generation.service.js";

interface AdminProblemsRouterDeps {
  service: AdminProblemService;
  generationService?: ProblemGenerationService;
  authenticate: RequestHandler;
  limits?: Limits;
}

export function createAdminProblemsRouter({
  service,
  generationService,
  authenticate,
  limits = defaultLimits,
}: AdminProblemsRouterDeps): Router {
  const router = Router();
  const generateLimit = createLimiter({ ...limits.problemGenerate, keyBy: "user" });

  // All endpoints require signed-in authentication + ADMIN role
  router.use(authenticate, requireRole("ADMIN"));

  // ── Topics ───────────────────────────────────────────────────────────────
  router.get("/topics", async (_req, res, next) => {
    try {
      const topics = await service.listTopics();
      res.json({ topics });
    } catch (err) {
      next(err);
    }
  });

  // ── AI Problem Generation & Validation ────────────────────────────────────
  if (generationService) {
    router.post(
      "/generate",
      generateLimit,
      validateBody(aiGenerateProblemsInputSchema),
      async (req, res, next) => {
        try {
          const job = await generationService.startGenerationJob(
            req.user!.id,
            req.body as AiGenerateProblemsInput,
          );
          res.status(201).json({ job });
        } catch (err) {
          next(err);
        }
      },
    );

    router.get("/generation-jobs/:id", async (req, res, next) => {
      try {
        const job = await generationService.getJob(String(req.params["id"]));
        res.json({ job });
      } catch (err) {
        next(err);
      }
    });

    router.post("/:id/validate", async (req, res, next) => {
      try {
        const report = await generationService.validateProblem(String(req.params["id"]));
        res.json({ report });
      } catch (err) {
        next(err);
      }
    });

    router.post("/:id/approve", async (req, res, next) => {
      try {
        const result = await generationService.approveProblem(
          String(req.params["id"]),
          req.user!.id,
        );
        res.json(result);
      } catch (err) {
        next(err);
      }
    });

    router.post("/:id/publish", async (req, res, next) => {
      try {
        const result = await generationService.publishProblem(String(req.params["id"]));
        res.json(result);
      } catch (err) {
        next(err);
      }
    });

    router.post(
      "/:id/regenerate",
      validateBody(regenerateComponentSchema),
      async (req, res, next) => {
        try {
          const result = await generationService.regenerateComponent(
            String(req.params["id"]),
            req.user!.id,
            req.body as RegenerateComponentInput,
          );
          res.json(result);
        } catch (err) {
          next(err);
        }
      },
    );
  }

  // ── Problem CRUD ──────────────────────────────────────────────────────────
  router.get("/", async (req, res, next) => {
    try {
      const query = adminProblemListQuerySchema.parse(req.query);
      const result = await service.listProblems(query);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post("/", validateBody(adminCreateProblemSchema), async (req, res, next) => {
    try {
      const problem = await service.createProblem(
        req.body as AdminCreateProblemInput,
        req.user!.id,
      );
      res.status(201).json({ problem });
    } catch (err) {
      next(err);
    }
  });

  router.get("/:id", async (req, res, next) => {
    try {
      const problem = await service.getProblem(String(req.params["id"]));
      res.json({ problem });
    } catch (err) {
      next(err);
    }
  });

  router.put("/:id", validateBody(adminUpdateProblemSchema), async (req, res, next) => {
    try {
      const problem = await service.updateProblem(
        String(req.params["id"]),
        req.body as AdminUpdateProblemInput,
      );
      res.json({ problem });
    } catch (err) {
      next(err);
    }
  });

  router.delete("/:id", async (req, res, next) => {
    try {
      const result = await service.deleteProblem(String(req.params["id"]));
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  // ── Test Cases ────────────────────────────────────────────────────────────
  router.post("/:id/test-cases", validateBody(adminTestCaseSchema), async (req, res, next) => {
    try {
      const testCase = await service.addTestCase(
        String(req.params["id"]),
        req.body as AdminTestCaseInput,
      );
      res.status(201).json({ testCase });
    } catch (err) {
      next(err);
    }
  });

  router.delete("/:id/test-cases/:testCaseId", async (req, res, next) => {
    try {
      const result = await service.deleteTestCase(
        String(req.params["id"]),
        String(req.params["testCaseId"]),
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
