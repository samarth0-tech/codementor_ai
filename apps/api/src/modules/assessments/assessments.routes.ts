import { Router, type Request, type RequestHandler } from "express";
import {
  assessmentListQuerySchema,
  copilotPromptSchema,
  runAssessmentCodeSchema,
  startAssessmentSchema,
  submitAssessmentSchema,
  type CopilotPromptInput,
  type RunAssessmentCodeInput,
  type StartAssessmentInput,
  type SubmitAssessmentInput,
} from "@codementor/shared";
import { createLimiter, type Limits } from "../../middleware/rateLimit.js";
import { validateBody } from "../../middleware/validate.js";
import type { AssessmentService } from "./assessments.service.js";

interface Deps {
  service: AssessmentService;
  authenticate: RequestHandler;
  limits: Limits;
}

export function createAssessmentsRouter({ service, authenticate, limits }: Deps): Router {
  const router = Router();

  const ipLimit = createLimiter({
    ...limits.aiAndExecutionIp,
    keyBy: "client",
    message: "Too many assessment execution requests from this IP. Please try again shortly.",
  });
  const startLimit = createLimiter({ ...limits.assessmentStart, keyBy: "user" });
  const runLimit = createLimiter({ ...limits.assessmentCodeRun, keyBy: "user" });

  // Public read-only shared scorecard endpoint (no user session required).
  router.get("/shared/:token", async (req, res) => {
    const report = await service.getSharedReport(String(req.params["token"]));
    res.json({ report });
  });

  router.use(authenticate);

  const me = (req: Request) => (req.user as NonNullable<Request["user"]>).id;
  const id = (req: Request) => String(req.params["id"]);

  router.get("/", async (req, res) => {
    const { page, limit } = assessmentListQuerySchema.parse(req.query);
    res.json(await service.list(me(req), page, limit));
  });

  router.post(
    "/start",
    ipLimit,
    startLimit,
    validateBody(startAssessmentSchema),
    async (req, res) => {
      const assessment = await service.start(me(req), req.body as StartAssessmentInput);
      res.status(201).json({ assessment });
    },
  );

  router.get("/:id", async (req, res) => {
    res.json({ assessment: await service.get(me(req), id(req)) });
  });

  router.post(
    "/:id/run-code",
    ipLimit,
    runLimit,
    validateBody(runAssessmentCodeSchema),
    async (req, res) => {
      const result = await service.runCode(me(req), id(req), req.body as RunAssessmentCodeInput);
      res.json({ result });
    },
  );

  router.post(
    "/:id/copilot",
    ipLimit,
    runLimit,
    validateBody(copilotPromptSchema),
    async (req, res) => {
      const result = await service.askCopilot(me(req), id(req), req.body as CopilotPromptInput);
      res.json(result);
    },
  );

  router.post("/:id/share", async (req, res) => {
    const result = await service.createShareLink(me(req), id(req));
    res.json(result);
  });

  router.post(
    "/:id/submit",
    ipLimit,
    startLimit,
    validateBody(submitAssessmentSchema),
    async (req, res) => {
      const assessment = await service.submit(me(req), id(req), req.body as SubmitAssessmentInput);
      res.json({ assessment });
    },
  );

  return router;
}
