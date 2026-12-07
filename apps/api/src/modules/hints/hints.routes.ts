import { Router, type RequestHandler } from "express";
import { generateHintSchema, regenerateHintSchema, requestHintSchema } from "@codementor/shared";
import { createLimiter, type Limits } from "../../middleware/rateLimit.js";
import { validateBody } from "../../middleware/validate.js";
import type { HintsService } from "./hints.service.js";

export function createHintsRouter(deps: {
  service: HintsService;
  authenticate: RequestHandler;
  limits: Limits;
}) {
  const router = Router();
  router.use(deps.authenticate);

  const ipLimiter = createLimiter({
    ...deps.limits.aiAndExecutionIp,
    keyBy: "client",
    message: "Too many AI hint requests from this IP. Please try again in a few minutes.",
  });
  const hintLimiter = createLimiter({ ...deps.limits.hintGenerate, keyBy: "user" });

  router.get("/:problemId/hints", async (req, res) => {
    const state = await deps.service.listHints(req.user!.id, String(req.params["problemId"]));
    res.json(state);
  });

  router.post(
    "/:problemId/hint",
    ipLimiter,
    hintLimiter,
    validateBody(requestHintSchema),
    async (req, res) => {
      const result = await deps.service.requestHint(
        req.user!.id,
        String(req.params["problemId"]),
        req.body,
      );
      res.status(200).json(result);
    },
  );

  router.post(
    "/:problemId/hints/generate",
    ipLimiter,
    hintLimiter,
    validateBody(generateHintSchema),
    async (req, res) => {
      const result = await deps.service.generateNextHint(
        req.user!.id,
        String(req.params["problemId"]),
        req.body,
      );
      res.status(201).json(result);
    },
  );

  router.post(
    "/:problemId/hints/regenerate",
    ipLimiter,
    hintLimiter,
    validateBody(regenerateHintSchema),
    async (req, res) => {
      const result = await deps.service.regenerateHint(
        req.user!.id,
        String(req.params["problemId"]),
        req.body,
      );
      res.json(result);
    },
  );

  router.post("/:problemId/edge-cases", ipLimiter, hintLimiter, async (req, res) => {
    const result = await deps.service.suggestEdgeCases(
      req.user!.id,
      String(req.params["problemId"]),
    );
    res.json(result);
  });

  return router;
}
