# API Reference (Phases 19–23 Extensions)

All `/api/v1/*` endpoints require a valid signed Auth.js assertion (`Authorization: Bearer <token>`).

## Patterns

| Method | Endpoint                          | Description                                                                |
| ------ | --------------------------------- | -------------------------------------------------------------------------- |
| `GET`  | `/api/v1/patterns`                | List all 25 DSA patterns with user progress and difficulty counts          |
| `GET`  | `/api/v1/patterns/:slug`          | Get pattern explanation, templates, prerequisites, and filterable problems |
| `GET`  | `/api/v1/patterns/:slug/problems` | Filter problems within a pattern (`difficulty`, `status`, `q`)             |
| `GET`  | `/api/v1/patterns/:slug/progress` | Get user progress and `nextRecommendedSlug` for a pattern                  |

## Problems & Editorial

| Method | Endpoint                           | Description                                                                                 |
| ------ | ---------------------------------- | ------------------------------------------------------------------------------------------- |
| `GET`  | `/api/v1/problems`                 | Extended with `pattern`, `status` (`solved`/`attempted`/`unsolved`), `bookmarked`, `sortBy` |
| `GET`  | `/api/v1/problems/recommended`     | Get recommended next unsolved problem                                                       |
| `GET`  | `/api/v1/problems/:slug/editorial` | Get problem editorial and complexity analysis (never exposes `referenceSolution`)           |

## Progressive & Code-Aware AI Hints

| Method | Endpoint                                  | Description                                                                              |
| ------ | ----------------------------------------- | ---------------------------------------------------------------------------------------- |
| `GET`  | `/api/v1/problems/:id/hints`              | Get 5 standard hints (locked ones have `content: null`), personalized history, and quota |
| `POST` | `/api/v1/problems/:id/hints/reveal`       | Sequentially unlock the next standard hint (`1 -> 2 -> 3 -> 4 -> 5`)                     |
| `POST` | `/api/v1/problems/:id/hints/personalized` | Request code-aware AI mentor hint (rate-limited, 10m `codeHash` cache)                   |
| `GET`  | `/api/v1/problems/:id/hints/history`      | List personalized AI hint history for this problem                                       |

## Custom Code Execution & Practice

| Method   | Endpoint                         | Description                                                                |
| -------- | -------------------------------- | -------------------------------------------------------------------------- |
| `POST`   | `/api/v1/submissions/custom`     | Run up to 5 custom test cases without creating an official `Submission`    |
| `GET`    | `/api/v1/practice/bookmarks`     | List bookmarked problems                                                   |
| `POST`   | `/api/v1/practice/bookmarks/:id` | Bookmark a problem                                                         |
| `DELETE` | `/api/v1/practice/bookmarks/:id` | Remove a bookmark                                                          |
| `GET`    | `/api/v1/practice/notes/:id`     | Get personal notes for a problem                                           |
| `PUT`    | `/api/v1/practice/notes/:id`     | Save/update personal notes                                                 |
| `GET`    | `/api/v1/practice/revisions`     | List spaced-repetition revision queue (`pattern`, `difficulty`, `dueOnly`) |
| `POST`   | `/api/v1/practice/revisions/:id` | Mark for revision or record SM-2 review quality (`0..5`)                   |

## Admin Problem Generation & Validation (`ADMIN` role required)

| Method | Endpoint                                     | Description                                                                              |
| ------ | -------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `POST` | `/api/v1/admin/problems/generate`            | Start AI problem generation job (`1`, `5`, or `10` problems)                             |
| `GET`  | `/api/v1/admin/problems/generation-jobs/:id` | Poll generation job status                                                               |
| `POST` | `/api/v1/admin/problems/:id/validate`        | Run automated validation pipeline (duplicates, similarity, formats, reference execution) |
| `POST` | `/api/v1/admin/problems/:id/approve`         | Approve a `REVIEW_REQUIRED` problem                                                      |
| `POST` | `/api/v1/admin/problems/:id/publish`         | Publish an `APPROVED` problem                                                            |
| `POST` | `/api/v1/admin/problems/:id/regenerate`      | Regenerate `hints` or `editorial` component                                              |
