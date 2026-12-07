import { Router, type Request, type RequestHandler } from "express";
import {
  createSubmissionSchema,
  runCodeSchema,
  runCustomCodeSchema,
  submissionListQuerySchema,
  type CreateSubmissionInput,
  type RunCodeInput,
  type RunCustomCodeInput,
} from "@codementor/shared";
import { createLimiter, type Limits } from "../../middleware/rateLimit.js";
import { validateBody } from "../../middleware/validate.js";
import type { SubmissionService } from "./submissions.service.js";

interface Deps {
  service: SubmissionService;
  authenticate: RequestHandler;
  limits: Limits;
}

export function createSubmissionsRouter({ service, authenticate, limits }: Deps): Router {
  const router = Router();
  router.use(authenticate);
  const ipLimit = createLimiter({
    ...limits.aiAndExecutionIp,
    keyBy: "client",
    message: "Too many code execution requests from this IP. Please try again in a few minutes.",
  });
  const createLimit = createLimiter({ ...limits.submissionCreate, keyBy: "user" });
  // The userId ALWAYS comes from the verified identity, never from the request body.
  const me = (req: Request) => (req.user as NonNullable<Request["user"]>).id;

  // Ephemeral sample run: returns results immediately without writing a Submission record.
  router.post("/run", ipLimit, createLimit, validateBody(runCodeSchema), async (req, res) => {
    const result = await service.runSample(req.body as RunCodeInput);
    res.json({ result });
  });

  // Ephemeral custom-input sandbox run: returns stdout, return value, and runtime without saving a submission.
  router.post(
    "/run-custom",
    ipLimit,
    createLimit,
    validateBody(runCustomCodeSchema),
    async (req, res) => {
      const result = await service.runCustom(req.body as RunCustomCodeInput);
      res.json({ result });
    },
  );

  // 202 Accepted: the submission is queued; the client polls GET /submissions/:id for the result.
  router.post("/", ipLimit, createLimit, validateBody(createSubmissionSchema), async (req, res) => {
    const submission = await service.create(me(req), req.body as CreateSubmissionInput);
    res.status(202).json({ submission });
  });

  router.get("/", async (req, res) => {
    res.json(await service.list(me(req), submissionListQuerySchema.parse(req.query)));
  });

  router.get("/:id", async (req, res) => {
    res.json({ submission: await service.get(me(req), String(req.params["id"])) });
  });

  return router;
}
