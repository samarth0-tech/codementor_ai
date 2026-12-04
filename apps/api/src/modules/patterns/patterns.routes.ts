import { Router, type Request, type RequestHandler } from "express";
import { patternProblemsQuerySchema } from "@codementor/shared";
import type { PatternsService } from "./patterns.service.js";

export function createPatternsRouter(
  service: PatternsService,
  authenticate: RequestHandler,
): Router {
  const router = Router();
  router.use(authenticate);

  const me = (req: Request) => (req.user as NonNullable<Request["user"]>).id;

  router.get("/", async (req, res) => {
    const patterns = await service.listPatterns(me(req));
    res.json({ patterns });
  });

  router.get("/:slug", async (req, res) => {
    const query = patternProblemsQuerySchema.parse(req.query);
    const pattern = await service.getPattern(me(req), String(req.params["slug"]), query);
    res.json({ pattern });
  });

  router.get("/:slug/problems", async (req, res) => {
    const query = patternProblemsQuerySchema.parse(req.query);
    const problems = await service.getPatternProblems(me(req), String(req.params["slug"]), query);
    res.json({ problems });
  });

  router.get("/:slug/progress", async (req, res) => {
    const progress = await service.getPatternProgress(me(req), String(req.params["slug"]));
    res.json({ progress });
  });

  return router;
}
