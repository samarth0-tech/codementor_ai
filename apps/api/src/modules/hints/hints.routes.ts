import { Router, type Request, type RequestHandler } from "express";
import { personalizedHintRequestSchema, type PersonalizedHintRequest } from "@codementor/shared";
import { createLimiter, type Limits } from "../../middleware/rateLimit.js";
import { validateBody } from "../../middleware/validate.js";
import type { HintsService } from "./hints.service.js";

interface Deps {
  service: HintsService;
  authenticate: RequestHandler;
  limits: Limits;
}

export function createHintsRouter({ service, authenticate, limits }: Deps): Router {
  const router = Router();
  router.use(authenticate);
  const hintLimit = createLimiter({ ...limits.personalizedHint, keyBy: "user" });
  const me = (req: Request) => (req.user as NonNullable<Request["user"]>).id;

  router.get("/:id/hints", async (req, res) => {
    const state = await service.getHintsState(me(req), String(req.params["id"]));
    res.json({ hints: state });
  });

  router.post("/:id/hints/reveal", async (req, res) => {
    const state = await service.revealNextHint(me(req), String(req.params["id"]));
    res.json({ hints: state });
  });

  router.post(
    "/:id/hints/personalized",
    hintLimit,
    validateBody(personalizedHintRequestSchema),
    async (req, res) => {
      const hint = await service.requestPersonalizedHint(
        me(req),
        String(req.params["id"]),
        req.body as PersonalizedHintRequest,
      );
      res.status(201).json({ hint });
    },
  );

  router.get("/:id/hints/history", async (req, res) => {
    const history = await service.getHintHistory(me(req), String(req.params["id"]));
    res.json({ history });
  });

  return router;
}
