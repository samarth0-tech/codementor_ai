import type { AiProvider, AiRequest, AiResponse } from "../provider.js";

type Scripted = string | Error | ((request: AiRequest) => string);

const str = (v: unknown): string => (typeof v === "string" ? v : "");
const answerLength = (m: Record<string, unknown>) => str(m["answer"]).trim().length;

/**
 * A deterministic stand-in for Claude. Used by automated tests and for demos without an API key
 * (AI_PROVIDER=fake, never allowed in production).
 *
 * Tests can also SCRIPT replies with enqueue(): a string (raw model text, even malformed), an
 * Error (simulates a provider failure) or a function. Scripted items are used first, in order.
 */
export class FakeAiProvider implements AiProvider {
  readonly name = "fake";
  /** Every request received, for assertions. */
  readonly calls: AiRequest[] = [];
  private readonly queue: Scripted[] = [];

  enqueue(...items: Scripted[]): this {
    this.queue.push(...items);
    return this;
  }

  reset(): void {
    this.calls.length = 0;
    this.queue.length = 0;
  }

  async generate(request: AiRequest): Promise<AiResponse> {
    this.calls.push(request);
    const next = this.queue.shift();
    if (next instanceof Error) throw next;
    const text =
      typeof next === "string"
        ? next
        : typeof next === "function"
          ? next(request)
          : this.defaultReply(request);
    const input =
      request.system.length + request.messages.reduce((n, m) => n + m.content.length, 0);
    return {
      text,
      model: `fake-${request.tier}`,
      inputTokens: Math.ceil(input / 4),
      outputTokens: Math.ceil(text.length / 4),
    };
  }

  private defaultReply(request: AiRequest): string {
    const m = request.meta ?? {};
    switch (request.feature) {
      case "INTERVIEW_PLAN": {
        const count = Number(m["questionCount"] ?? 5);
        const parts = [
          "fundamentals",
          "trade-offs",
          "edge cases",
          "performance",
          "best practices",
          "debugging",
          "design",
          "testing",
          "scaling",
          "security",
        ];
        const slots = Array.from({ length: count }, (_, i) => ({
          topic: `${str(m["topic"])}: ${parts[i % parts.length]}`,
          kind: count > 3 && i === count - 1 ? "BEHAVIORAL" : "CONCEPTUAL",
          focus: `Probe understanding of ${parts[i % parts.length]}`,
        }));
        return JSON.stringify({ slots });
      }
      case "QUESTION": {
        if (m["mode"] === "MCQ") {
          const count = Number(m["questionCount"] ?? 5);
          const topic = str(m["topic"]) || "Software Engineering";
          const diffRaw = str(m["difficulty"]) || "MEDIUM";
          const diff = diffRaw === "EASY" ? "Easy" : diffRaw === "HARD" ? "Hard" : "Medium";
          const questions = Array.from({ length: count }, (_, i) => ({
            id: `q${i + 1}`,
            topic: `${topic} #${i + 1}`,
            difficulty: diff,
            question: `Scenario ${i + 1}: Which behavior or trade-off best applies to ${topic} in this situation?`,
            codeSnippet:
              i % 2 === 1
                ? `function check(items) {\n  return items.filter(Boolean).length;\n}`
                : null,
            codeLanguage: i % 2 === 1 ? "javascript" : null,
            options: [
              { key: "A", text: `Option A: Optimal approach for scenario ${i + 1}` },
              { key: "B", text: `Option B: Common misconception for scenario ${i + 1}` },
              { key: "C", text: `Option C: Suboptimal trade-off for scenario ${i + 1}` },
              { key: "D", text: `Option D: Edge-case pitfall for scenario ${i + 1}` },
            ],
            correctOption: "A",
            explanation: `Option A is correct because it handles the core constraint in scenario ${i + 1}. Options B, C, and D overlook edge cases or complexity bounds.`,
          }));
          return JSON.stringify({ questions });
        }
        const slot = (m["slot"] ?? {}) as { topic?: string; focus?: string };
        const n = Number(m["slotIndex"] ?? 0) + 1;
        return JSON.stringify({
          question: `Question ${n} (${str(m["adjustment"])}): Explain ${slot.topic ?? "this concept"} and why it matters in practice.`,
        });
      }
      case "FOLLOW_UP": {
        const asked = Array.isArray(m["askedBefore"]) ? m["askedBefore"].length : 0;
        const lead = m["direction"] === "SIMPLER" ? "Let's simplify" : "Going deeper";
        return JSON.stringify({
          question: `${lead} (follow-up ${asked + 1}): can you give a concrete example that shows your point?`,
        });
      }
      case "EVALUATION": {
        const len = answerLength(m);
        const [correctness, depth, clarity] =
          len < 40 ? [2, 2, 3] : len < 160 ? [6, 5, 6] : [9, 8, 8];
        return JSON.stringify({
          correctness,
          depth,
          clarity,
          strengths: len < 40 ? [] : ["Addresses the question directly"],
          weaknesses: len >= 160 ? [] : ["Needs more detail and concrete examples"],
          feedback:
            len < 40
              ? "Your answer is too short to assess. Explain your reasoning."
              : "Reasonable answer. Keep adding examples and trade-offs.",
        });
      }
      case "CODE_REVIEW": {
        const failed = m["verdict"] !== "ACCEPTED";
        const lines = Number(m["lines"] ?? 1);
        return JSON.stringify({
          summary: `Reviewed ${lines} lines of ${str(m["language"])}. ${failed ? "Some tests failed, so check the bug list." : "All tests passed."}`,
          correctness: {
            rating: 9,
            note: failed
              ? "The approach looks right but a case is mishandled."
              : "The logic matches the problem.",
          },
          readability: { rating: 7, note: "Names are mostly clear." },
          maintainability: {
            rating: 6,
            note: "Consider splitting the logic into small functions.",
          },
          complexity: {
            time: "O(n)",
            space: "O(1)",
            explanation: "One pass over the input with constant extra memory.",
          },
          bugs: failed
            ? [
                {
                  severity: "HIGH",
                  title: "Possible edge-case bug",
                  description: "An edge case may not be handled.",
                  line: Math.min(1, lines),
                  fix: "Test the smallest and largest inputs by hand.",
                },
              ]
            : [],
          suggestions: [
            {
              priority: "MEDIUM",
              title: "Add comments",
              detail: "Explain the key step in one sentence.",
            },
          ],
          strengths: ["Straightforward structure"],
        });
      }
      case "REPORT":
        if (m["mode"] === "MCQ_SUMMARY") {
          return JSON.stringify({
            summary: `You scored ${String(m["correctCount"])}/${String(m["totalCount"])} (${String(m["accuracyPercentage"])}%) on ${str(m["topic"])}.`,
            strengths: ["Solid grasp of fundamental concepts"],
            weaknesses: ["Review the missed scenario trade-offs"],
            recommendations: ["Practice a follow-up MCQ round focused on missed topics"],
          });
        }
        return JSON.stringify({
          summary: `You completed an interview on ${str(m["topic"])} and scored ${String(m["overall"])}/100 (${str(m["band"])}).`,
          strengths: ["Clear effort on every question"],
          weaknesses: ["Some answers lacked depth"],
          recommendations: ["Review the weakest sub-topics and practise explaining them aloud"],
        });
      case "ASSESSMENT_SCORECARD": {
        const overall = Number(m["overallScore"] ?? 75);
        const verdict =
          overall >= 85
            ? "Strong Hire"
            : overall >= 70
              ? "Hire"
              : overall >= 50
                ? "Lean Hire"
                : "No Hire";
        return JSON.stringify({
          verdict,
          overallScore: overall,
          sectionSummary: {
            mcqScore: str(m["mcqScore"]) || "4/5",
            problem1: str(m["p1Summary"]) || "ACCEPTED (5/5 cases)",
            problem2: str(m["p2Summary"]) || "ACCEPTED (5/5 cases)",
            timeTakenMinutes: Number(m["timeTakenMinutes"] ?? 30),
          },
          strengths: [
            "Demonstrated consistent problem-solving structure across timed sections",
            "Handled core test cases cleanly",
          ],
          gapsAndRedFlags:
            Number(m["tabSwitches"] ?? 0) > 2
              ? [`Observed ${String(m["tabSwitches"])} tab switches during the timed session`]
              : ["Watch boundary inputs and edge cases on harder problems"],
          hiringCommitteeNote: `The candidate achieved ${overall}/100 across the MCQ and coding sections in ${String(m["timeTakenMinutes"] ?? 30)} minutes, yielding a ${verdict} recommendation.`,
          actionPlan: [
            "Review missed MCQ conceptual trade-offs and explanations.",
            "Re-implement failed or partial coding solutions focusing on edge cases.",
            "Run another timed 45-minute OA sprint to build speed under pressure.",
          ],
        });
      }
      case "RESUME_PARSE":
        return JSON.stringify({
          skills: ["TypeScript", "Node.js", "React", "PostgreSQL", "System Design"],
          technologies: ["Docker", "Git", "Redis", "AWS", "Prisma"],
          projects: [
            {
              title: "CodeMentor Platform",
              description:
                "AI-assisted coding interview and review platform with real-time feedback",
              technologies: ["TypeScript", "Next.js", "PostgreSQL", "Docker"],
            },
            {
              title: "Distributed Cache Service",
              description: "High-throughput in-memory LRU cache with consistent hashing",
              technologies: ["Go", "Redis", "gRPC"],
            },
          ],
          experience: [
            {
              role: "Senior Software Engineer",
              company: "TechCorp Labs",
              duration: "2023 - Present",
              highlights: [
                "Led architecture of cloud-native microservices",
                "Reduced API latency by 45%",
              ],
            },
            {
              role: "Full Stack Developer",
              company: "Startup Co",
              duration: "2021 - 2023",
              highlights: ["Developed customer-facing dashboard", "Built automated CI/CD pipeline"],
            },
          ],
          education: [
            {
              degree: "B.S. in Computer Science",
              institution: "State University",
              year: "2021",
            },
          ],
        });
      default:
        return "{}";
    }
  }
}
