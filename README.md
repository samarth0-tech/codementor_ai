# CodeMentor AI

An AI-powered coding interview preparation and Online Assessment (OA) simulation platform featuring multi-language code execution, 3-level progressive hints, hint-aware AI code reviews, and shareable Mock OA scorecards.

**Live App:** [https://codementor-web-urws.onrender.com](https://codementor-web-urws.onrender.com)

> **Quick Demo for Recruiters & Reviewers:** Click **"Try Live Demo Account"** on the login page to explore the full platform immediately with pre-seeded progress—no registration required. _(Note: Hosted on Render's free tier; initial wake-up may take ~50 seconds if the server was idle.)_

---

## Key Features

- **Multi-Language Coding Workspace:** Solve **37 curated DSA problems** across **11 topics** in **5 languages** (Python, JavaScript, TypeScript, Java, C++) with a custom input test sandbox and hidden test-case grading via **OnlineCompiler.io**.
- **3-Level Progressive Hint System:** Request nudges, algorithmic approaches, or structural guidance without spoiling the full solution immediately.
- **Hint-Aware AI Code Reviews (Groq AI):** Generates time/space complexity analysis, edge-case feedback, and refactoring suggestions calibrated to how many hints you used.
- **Timed Mock OA Simulator & Shareable Scorecards:** Practice under realistic interview time constraints, complete scenario-based system/debugging MCQs, and generate read-only shareable performance reports (`/report/share/:token`).
- **Guided Learning Path & AI Pair-Programming Track:** Step through structured topic tracks with dark/light theme support and Google OAuth authentication.

---

## Tech Stack & Architecture

| Layer              | Technology                                           |
| :----------------- | :--------------------------------------------------- |
| **Frontend**       | Next.js, React, TypeScript, Tailwind CSS             |
| **Backend API**    | Node.js, Express, TypeScript                         |
| **Database & ORM** | PostgreSQL (Neon), Prisma ORM                        |
| **Code Execution** | OnlineCompiler.io REST Execution Adapter             |
| **AI Engine**      | Groq API (LLM Hints, Code Review & Pair Programming) |
| **Authentication** | Google OAuth 2.0 & JWT Session Auth                  |
| **Deployment**     | Render Web Services + Neon Serverless Postgres       |

---

## Local Development Setup

### 1. Clone & Install Dependencies

```bash
git clone [https://github.com/samarth0-tech/codementor_ai.git](https://github.com/samarth0-tech/codementor_ai.git)
cd codementor_ai
npm install
```
