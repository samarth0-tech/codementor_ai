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
        return JSON.stringify({
          summary: `You completed an interview on ${str(m["topic"])} and scored ${String(m["overall"])}/100 (${str(m["band"])}).`,
          strengths: ["Clear effort on every question"],
          weaknesses: ["Some answers lacked depth"],
          recommendations: ["Review the weakest sub-topics and practise explaining them aloud"],
        });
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
      case "PROBLEM_GENERATION": {
        const idx = Number(m["sequenceIndex"] ?? 0) + 1;
        const pattern = str(m["primaryPattern"]) || "arrays-and-hashing";
        const difficulty = str(m["difficulty"]) || "MEDIUM";
        const slug = `${pattern}-challenge-${idx}-${Date.now().toString(36).slice(-4)}`;
        const langs = Array.isArray(m["languages"])
          ? (m["languages"] as string[])
          : ["C", "CPP", "JAVA", "PYTHON", "JAVASCRIPT"];
        const starterCode = Object.fromEntries(
          langs.map((l) => [
            l,
            l === "PYTHON"
              ? "import sys\n\ndef solve():\n    pass\n\nif __name__ == '__main__':\n    solve()\n"
              : l === "JAVASCRIPT"
                ? "const fs = require('fs');\nfunction solve() {\n  // TODO\n}\nsolve();\n"
                : l === "JAVA"
                  ? "import java.util.*;\npublic class Main {\n  public static void main(String[] args) {}\n}\n"
                  : "#include <stdio.h>\nint main() { return 0; }\n",
          ]),
        );
        return JSON.stringify({
          title: `${pattern.replace(/-/g, " ")} Challenge ${idx}`,
          slug,
          description: `Given an array of n integers, compute the maximum balanced score using the ${pattern} technique under the given constraints.`,
          difficulty,
          primaryPattern: pattern,
          secondaryPatterns: Array.isArray(m["secondaryPatterns"]) ? m["secondaryPatterns"] : [],
          inputFormat: "Line 1: integer n. Line 2: n space-separated integers.",
          outputFormat: "A single integer representing the answer.",
          constraints: "1 <= n <= 100000; -10^9 <= a[i] <= 10^9",
          expectedTimeComplexity: str(m["targetTimeComplexity"]) || "O(n)",
          expectedSpaceComplexity: str(m["targetSpaceComplexity"]) || "O(n)",
          referenceLanguage: "PYTHON",
          referenceSolution:
            "import sys\ndata = sys.stdin.read().split()\nn = int(data[0])\narr = list(map(int, data[1:1+n]))\nprint(sum(arr))\n",
          solutionExplanation: `Scan the array once applying ${pattern} invariants to maintain the optimal result in linear time.`,
          editorial: `### Approach\nUse the ${pattern} pattern to process each element once.\n\n### Complexity\n- Time: ${str(m["targetTimeComplexity"]) || "O(n)"}\n- Space: ${str(m["targetSpaceComplexity"]) || "O(n)"}`,
          starterCode,
          testCases: [
            {
              input: "3\n1 2 3\n",
              expectedOutput: "6",
              isSample: true,
              explanation: "1 + 2 + 3 = 6",
            },
            {
              input: "1\n-5\n",
              expectedOutput: "-5",
              isSample: true,
              explanation: "Single negative element",
            },
            {
              input: "4\n0 0 0 0\n",
              expectedOutput: "0",
              isSample: false,
              edgeCaseTag: "all-zeros",
            },
            {
              input: "5\n5 4 3 2 1\n",
              expectedOutput: "15",
              isSample: false,
              edgeCaseTag: "reverse-sorted",
            },
            {
              input: "2\n1000000000 1000000000\n",
              expectedOutput: "2000000000",
              isSample: false,
              edgeCaseTag: "large-values",
            },
          ],
          hints: [
            {
              level: 1,
              title: "Problem Understanding",
              content: "Focus on what each element contributes independently.",
              guidingQuestion: "What happens for n = 1?",
              suggestedAction: "Trace a small example by hand.",
            },
            {
              level: 2,
              title: "Thinking Direction",
              content: "Avoid checking all pairs; look for a single-pass invariant.",
              guidingQuestion: "Can you maintain a running state?",
              suggestedAction: "Write down the state you need at index i.",
            },
            {
              level: 3,
              title: "Pattern & Data Structure",
              content: `Consider applying ${pattern} with an auxiliary structure if needed.`,
              guidingQuestion: "Which data structure gives O(1) updates?",
              suggestedAction: "Pick a hash map or running accumulator.",
            },
            {
              level: 4,
              title: "Algorithm Guidance",
              content:
                "Initialize your accumulator, iterate left to right, and update on each element.",
              guidingQuestion: "How do negative numbers affect the update?",
              suggestedAction: "Implement the single loop.",
            },
            {
              level: 5,
              title: "Pseudocode & Edge Cases",
              content:
                "acc = 0; for x in arr: acc += x; return acc. Watch out for 64-bit integer overflow and n = 1.",
              complexityNote: "O(n) time, O(1) space",
              suggestedAction: "Test with negative and large inputs.",
            },
          ],
        });
      }
      case "PERSONALIZED_HINT": {
        const lang = str(m["language"]) || "PYTHON";
        const verdict = str(m["recentVerdict"]) || "NONE";
        const nextLevel = Number(m["nextHintLevel"] ?? 1);
        return JSON.stringify({
          hintLevel: Math.min(5, Math.max(1, nextLevel)),
          title: `Mentor Guidance (${lang})`,
          explanation:
            verdict === "WRONG_ANSWER"
              ? "Your current logic handles the basic case, but check how boundary or negative values are handled in your loop."
              : "You have a solid start. Focus on verifying the loop invariant and edge cases before adding more complexity.",
          guidingQuestion:
            "What does your code produce when the input has only one element or negative numbers?",
          lineNumbers: [1],
          suggestedNextAction:
            "Trace your code on a minimal edge case using the Custom Test Cases tab.",
          complexityGuidance: "Aim for the problem's target time complexity without nested loops.",
          confidence: "MEDIUM",
        });
      }
      default:
        return "{}";
    }
  }
}
