import { Router, type Request, type RequestHandler } from "express";
import {
  problemNoteSchema,
  revisionListQuerySchema,
  revisionUpdateSchema,
  type ProblemNoteInput,
  type RevisionUpdateInput,
} from "@codementor/shared";
import { validateBody } from "../../middleware/validate.js";
import type { PracticeService } from "./practice.service.js";

export function createPracticeRouter(
  service: PracticeService,
  authenticate: RequestHandler,
): Router {
  const router = Router();
  router.use(authenticate);

  const me = (req: Request) => (req.user as NonNullable<Request["user"]>).id;

  // Bookmarks
  router.get("/bookmarks", async (req, res) => {
    res.json({ bookmarks: await service.listBookmarks(me(req)) });
  });

  router.post("/bookmarks/:id", async (req, res) => {
    res.json(await service.addBookmark(me(req), String(req.params["id"])));
  });

  router.delete("/bookmarks/:id", async (req, res) => {
    res.json(await service.removeBookmark(me(req), String(req.params["id"])));
  });

  // Personal Notes
  router.get("/notes/:id", async (req, res) => {
    res.json({ note: await service.getNote(me(req), String(req.params["id"])) });
  });

  router.put("/notes/:id", validateBody(problemNoteSchema), async (req, res) => {
    const body = req.body as ProblemNoteInput;
    res.json({ note: await service.upsertNote(me(req), String(req.params["id"]), body.content) });
  });

  // Spaced-Repetition Revisions
  router.get("/revisions", async (req, res) => {
    const query = revisionListQuerySchema.parse(req.query);
    res.json({ revisions: await service.listRevisions(me(req), query) });
  });

  router.post("/revisions/:id", validateBody(revisionUpdateSchema), async (req, res) => {
    const revision = await service.updateRevision(
      me(req),
      String(req.params["id"]),
      req.body as RevisionUpdateInput,
    );
    res.json({ revision });
  });

  return router;
}
