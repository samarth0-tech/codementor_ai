import bcrypt from "bcryptjs";
import {
  REVIEW_PROMPT_VERSION,
  computeOverallQuality,
  type AssessmentHiringScorecard,
  type Language,
} from "@codementor/shared";
import type { Prisma } from "../generated/prisma/client.js";
import type { PrismaClient } from "../lib/prisma.js";

export const DEMO_EMAIL = "demo@codementor.ai";
export const DEMO_NAME = "Alex Rivera";
const DEMO_PASSWORD = "demo-codementor-preview-2026";

interface DemoSolvedProblemSpec {
  slug: string;
  language: Language;
  sourceCode: string;
  runtimeMs: number;
  maxMemoryKb: number;
  timeComplexity: string;
  spaceComplexity: string;
  summary: string;
  complexityNote: string;
  strengths: string[];
  suggestionTitle: string;
  suggestionDetail: string;
}

const DEMO_SOLVED_PROBLEMS: DemoSolvedProblemSpec[] = [
  {
    slug: "two-sum",
    language: "PYTHON",
    sourceCode: `class Solution:
    def twoSum(self, nums: list[int], target: int) -> list[int]:
        seen: dict[int, int] = {}
        for index, value in enumerate(nums):
            complement = target - value
            if complement in seen:
                return [seen[complement], index]
            seen[value] = index
        return []
`,
    runtimeMs: 42,
    maxMemoryKb: 18400,
    timeComplexity: "O(n)",
    spaceComplexity: "O(n)",
    summary:
      "Optimal single-pass hash map lookup. Checks complement before inserting current value so duplicate elements are handled safely.",
    complexityNote:
      "Each array element triggers at most one hash lookup and insertion, achieving linear time and linear auxiliary memory.",
    strengths: [
      "Avoids using the same index twice by checking the map before insertion.",
      "Clean type annotations and descriptive variable names.",
    ],
    suggestionTitle: "Guard or raise when no pair exists",
    suggestionDetail:
      "Returning [] is safe, though raising a ValueError or documenting the invariant clarifies unreachable branches.",
  },
  {
    slug: "binary-search",
    language: "PYTHON",
    sourceCode: `class Solution:
    def search(self, nums: list[int], target: int) -> int:
        left, right = 0, len(nums) - 1
        while left <= right:
            mid = left + (right - left) // 2
            if nums[mid] == target:
                return mid
            if nums[mid] < target:
                left = mid + 1
            else:
                right = mid - 1
        return -1
`,
    runtimeMs: 38,
    maxMemoryKb: 17900,
    timeComplexity: "O(log n)",
    spaceComplexity: "O(1)",
    summary:
      "Textbook closed-interval binary search with overflow-safe midpoint calculation and strict pointer shrinking.",
    complexityNote:
      "Halves the active search window each iteration using constant extra pointer state.",
    strengths: [
      "Prevents infinite loops by shrinking left = mid + 1 and right = mid - 1.",
      "Handles single-element and empty arrays naturally.",
    ],
    suggestionTitle: "Concise iterative invariant",
    suggestionDetail: "The closed-interval invariant [left, right] is crisp and production-ready.",
  },
  {
    slug: "contains-duplicate",
    language: "PYTHON",
    sourceCode: `class Solution:
    def containsDuplicate(self, nums: list[int]) -> bool:
        seen: set[int] = set()
        for num in nums:
            if num in seen:
                return True
            seen.add(num)
        return False
`,
    runtimeMs: 49,
    maxMemoryKb: 24100,
    timeComplexity: "O(n)",
    spaceComplexity: "O(n)",
    summary:
      "Early-exit hash set scan that terminates immediately when the first duplicate integer is encountered.",
    complexityNote:
      "Early return beats len(set(nums)) != len(nums) when duplicates appear early in large inputs.",
    strengths: [
      "Short-circuits as soon as a duplicate appears.",
      "Zero unnecessary sorting overhead.",
    ],
    suggestionTitle: "Memory trade-off awareness",
    suggestionDetail:
      "If tight memory is ever required in an interview follow-up, mention sorting in-place for O(1) extra space.",
  },
  {
    slug: "best-time-to-buy-and-sell-stock",
    language: "PYTHON",
    sourceCode: `class Solution:
    def maxProfit(self, prices: list[int]) -> int:
        min_price = float("inf")
        best_profit = 0
        for price in prices:
            if price < min_price:
                min_price = price
            elif price - min_price > best_profit:
                best_profit = int(price - min_price)
        return best_profit
`,
    runtimeMs: 55,
    maxMemoryKb: 21200,
    timeComplexity: "O(n)",
    spaceComplexity: "O(1)",
    summary:
      "Tracks the running minimum buy price in a single pass and evaluates candidate profit at every day.",
    complexityNote: "Requires only two scalar accumulators across the entire price stream.",
    strengths: [
      "Enforces buy-before-sell order naturally via left-to-right scan.",
      "Returns 0 cleanly on monotonically decreasing prices.",
    ],
    suggestionTitle: "Keep integer typing consistent",
    suggestionDetail:
      "Initializing min_price to prices[0] when non-empty avoids float('inf') casting.",
  },
  {
    slug: "valid-anagram",
    language: "PYTHON",
    sourceCode: `class Solution:
    def isAnagram(self, s: str, t: str) -> bool:
        if len(s) != len(t):
            return False
        counts: dict[str, int] = {}
        for ch in s:
            counts[ch] = counts.get(ch, 0) + 1
        for ch in t:
            remaining = counts.get(ch, 0) - 1
            if remaining < 0:
                return False
            counts[ch] = remaining
        return True
`,
    runtimeMs: 44,
    maxMemoryKb: 16800,
    timeComplexity: "O(n)",
    spaceComplexity: "O(k)",
    summary:
      "Length pre-check combined with bounded character frequency counting and early exit on deficit.",
    complexityNote: "Space is bounded by unique alphabet size k (at most 26 for lowercase ASCII).",
    strengths: [
      "Fast O(1) rejection when string lengths differ.",
      "Avoids sorting O(n log n) overhead.",
    ],
    suggestionTitle: "Unicode readiness",
    suggestionDetail:
      "Using a dictionary rather than a fixed 26-slot array naturally supports Unicode characters too.",
  },
  {
    slug: "valid-parentheses",
    language: "PYTHON",
    sourceCode: `class Solution:
    def isValid(self, s: str) -> bool:
        pairs = {")": "(", "]": "[", "}": "{"}
        stack: list[str] = []
        for ch in s:
            if ch in pairs:
                if not stack or stack.pop() != pairs[ch]:
                    return False
            else:
                stack.append(ch)
        return not stack
`,
    runtimeMs: 36,
    maxMemoryKb: 16400,
    timeComplexity: "O(n)",
    spaceComplexity: "O(n)",
    summary:
      "Clean LIFO stack matching with a closing-to-opening delimiter map and final emptiness check.",
    complexityNote: "Every bracket is pushed and popped at most once in O(n) total time.",
    strengths: [
      "Safely guards against popping from an empty stack on stray closing brackets.",
      "Data-driven pairs dictionary keeps branching minimal.",
    ],
    suggestionTitle: "Odd-length fast reject",
    suggestionDetail:
      "Checking `if len(s) % 2 == 1: return False` at the top rejects odd-length strings in O(1).",
  },
];

export async function ensureDemoAccount(prisma: PrismaClient, bcryptCost = 12) {
  let user = await prisma.user.findUnique({
    where: { email: DEMO_EMAIL },
    select: { id: true, email: true, name: true, role: true, status: true, avatarUrl: true },
  });

  if (!user) {
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, bcryptCost);
    user = await prisma.user.create({
      data: {
        email: DEMO_EMAIL,
        name: DEMO_NAME,
        passwordHash,
        role: "STUDENT",
        status: "ACTIVE",
        profile: {
          create: {
            targetRole: "Full-Stack Software Engineer",
            experienceLevel: "Intermediate",
            preferredLanguage: "PYTHON",
            goals: "Technical interview readiness",
          },
        },
      },
      select: { id: true, email: true, name: true, role: true, status: true, avatarUrl: true },
    });
  }

  const now = Date.now();

  // 1. Pre-populate 6 solved coding problems with Groq AI Code Reviews
  const existingSolvedCount = await prisma.submission.count({
    where: { userId: user.id, mode: "SUBMIT", verdict: "ACCEPTED" },
  });
  if (existingSolvedCount < 5) {
    const problems = await prisma.problem.findMany({
      where: { slug: { in: DEMO_SOLVED_PROBLEMS.map((p) => p.slug) } },
      select: {
        id: true,
        slug: true,
        _count: { select: { testCases: true } },
      },
    });
    const problemBySlug = new Map(problems.map((p) => [p.slug, p]));

    for (let i = 0; i < DEMO_SOLVED_PROBLEMS.length; i++) {
      const spec = DEMO_SOLVED_PROBLEMS[i]!;
      const problem = problemBySlug.get(spec.slug);
      if (!problem) continue;

      const alreadySolved = await prisma.submission.findFirst({
        where: { userId: user.id, problemId: problem.id, mode: "SUBMIT", verdict: "ACCEPTED" },
        select: { id: true },
      });
      if (alreadySolved) continue;

      const totalCases = Math.max(5, problem._count.testCases);
      const createdAt = new Date(now - (i + 1) * 18 * 60 * 60 * 1000);
      const ratings = { correctness: 10, readability: 9, maintainability: 9 };

      await prisma.submission.create({
        data: {
          userId: user.id,
          problemId: problem.id,
          language: spec.language,
          sourceCode: spec.sourceCode,
          mode: "SUBMIT",
          status: "COMPLETED",
          verdict: "ACCEPTED",
          passedCount: totalCases,
          totalCount: totalCases,
          maxTimeMs: spec.runtimeMs,
          runtimeMs: spec.runtimeMs,
          maxMemoryKb: spec.maxMemoryKb,
          executor: "piston",
          hintsUsed: i % 2,
          createdAt,
          completedAt: new Date(createdAt.getTime() + 1200),
          review: {
            create: {
              summary: spec.summary,
              correctnessRating: ratings.correctness,
              readabilityRating: ratings.readability,
              maintainabilityRating: ratings.maintainability,
              overallScore: computeOverallQuality(ratings),
              timeComplexity: spec.timeComplexity,
              spaceComplexity: spec.spaceComplexity,
              complexityNote: spec.complexityNote,
              verdictAtReview: "ACCEPTED",
              promptVersion: REVIEW_PROMPT_VERSION,
              details: {
                correctnessAdjusted: false,
                notes: {
                  correctness: "Passes all sample and hidden edge cases cleanly.",
                  readability: "Clear naming, type hints, and shallow control flow.",
                  maintainability: "Modular logic with no duplicated branches.",
                },
                bugs: [],
                suggestions: [
                  {
                    priority: "LOW",
                    title: spec.suggestionTitle,
                    detail: spec.suggestionDetail,
                  },
                ],
                strengths: spec.strengths,
              } as Prisma.InputJsonObject,
            },
          },
        },
      });
    }
  }

  // 2. Pre-populate 2 completed AI MCQ Interview reports
  const existingCompletedInterviews = await prisma.interview.count({
    where: { userId: user.id, status: "COMPLETED" },
  });
  if (existingCompletedInterviews < 2) {
    const interviewSpecs = [
      {
        topic: "Data Structures & Algorithms",
        difficulty: "MEDIUM" as const,
        overallScore: 88,
        band: "Strong",
        correctCount: 4,
        totalCount: 5,
        accuracyPercentage: 80,
        startedOffsetHours: 48,
        summary:
          "Strong algorithmic reasoning across hash maps, sliding windows, and graph traversal trade-offs. Minor hesitation on amortized heap complexity.",
        strengths: [
          "Accurate time/space trade-off analysis under constraints",
          "Consistent bug spotting in pointer boundary conditions",
        ],
        weaknesses: ["Amortized vs worst-case complexity for dynamic heap operations"],
        recommendations: [
          "Review Dijkstra priority-queue decrease-key alternatives with lazy deletion",
          "Practice two-pointer invariants on rotated sorted arrays",
        ],
        topicBreakdown: [
          { topic: "Hashing & Arrays", correct: 2, total: 2, accuracyPercentage: 100 },
          { topic: "Trees & Graphs", correct: 1, total: 1, accuracyPercentage: 100 },
          { topic: "Heaps & Complexity", correct: 1, total: 2, accuracyPercentage: 50 },
        ],
        questions: [
          {
            topic: "Hashing & Arrays",
            text: "Which invariant prevents Two Sum from reusing the same array index when target = 2 * nums[i]?",
            options: [
              { key: "A", text: "Check complement in the map before inserting nums[i]" },
              { key: "B", text: "Sort the array before inserting into the map" },
              { key: "C", text: "Use a set instead of a dictionary" },
              { key: "D", text: "Iterate backwards from the end of the array" },
            ],
            correctOption: "A",
            selectedOption: "A",
            isCorrect: true,
            explanation:
              "Checking complement before inserting nums[i] guarantees two distinct indices are paired.",
          },
          {
            topic: "Trees & Graphs",
            text: "Why is BFS preferred over DFS for shortest path in an unweighted graph?",
            options: [
              { key: "A", text: "BFS uses less memory on wide trees" },
              {
                key: "B",
                text: "BFS explores vertices in non-decreasing edge distance from source",
              },
              { key: "C", text: "DFS cannot detect cycles in undirected graphs" },
              { key: "D", text: "BFS runs in O(V) without scanning edges" },
            ],
            correctOption: "B",
            selectedOption: "B",
            isCorrect: true,
            explanation: "Level-order expansion discovers minimum-hop paths first.",
          },
          {
            topic: "Heaps & Complexity",
            text: "What is the tight time complexity of building a binary heap bottom-up via Floyd's heapify?",
            options: [
              { key: "A", text: "O(n log n)" },
              { key: "B", text: "O(log n)" },
              { key: "C", text: "O(n)" },
              { key: "D", text: "O(n^2)" },
            ],
            correctOption: "C",
            selectedOption: "C",
            isCorrect: true,
            explanation:
              "Most nodes reside near the leaves and sift down only a small constant distance.",
          },
          {
            topic: "Hashing & Arrays",
            text: "When shrinking a sliding window in O(n) total operations, how many times can the left pointer advance?",
            options: [
              { key: "A", text: "At most n times across the entire run" },
              { key: "B", text: "Up to n times per right-pointer step" },
              { key: "C", text: "Only when the window is empty" },
              { key: "D", text: "Exactly n / 2 times" },
            ],
            correctOption: "A",
            selectedOption: "A",
            isCorrect: true,
            explanation:
              "Monotonic pointers move forward at most n times total, giving amortized O(1) per step.",
          },
          {
            topic: "Heaps & Complexity",
            text: "In lazy-deletion Dijkstra on a dense graph, what bounds the heap size if every relaxation pushes a pair?",
            options: [
              { key: "A", text: "O(V)" },
              { key: "B", text: "O(E)" },
              { key: "C", text: "O(log V)" },
              { key: "D", text: "O(1)" },
            ],
            correctOption: "B",
            selectedOption: "A",
            isCorrect: false,
            explanation:
              "Each edge relaxation can push a candidate entry, bounding heap size by O(E).",
          },
        ],
      },
      {
        topic: "System Design & DBMS",
        difficulty: "MEDIUM" as const,
        overallScore: 82,
        band: "Good",
        correctCount: 4,
        totalCount: 5,
        accuracyPercentage: 80,
        startedOffsetHours: 24,
        summary:
          "Solid grasp of indexing, isolation levels, and rate-limiting algorithms. Would benefit from deeper review of distributed lock lease renewal.",
        strengths: [
          "Clear intuition for B-Tree composite index column ordering",
          "Practical understanding of token bucket vs sliding window counters",
        ],
        weaknesses: ["Fencing tokens under GC pauses in distributed locking"],
        recommendations: [
          "Review Kleppmann's fencing-token pattern for lease-based distributed locks",
        ],
        topicBreakdown: [
          { topic: "DBMS & Indexing", correct: 2, total: 2, accuracyPercentage: 100 },
          { topic: "Rate Limiting & Caching", correct: 2, total: 2, accuracyPercentage: 100 },
          { topic: "Distributed Consensus", correct: 0, total: 1, accuracyPercentage: 0 },
        ],
        questions: [
          {
            topic: "DBMS & Indexing",
            text: "Given a composite B-Tree index on (user_id, created_at), which query uses the index most effectively?",
            options: [
              { key: "A", text: "WHERE user_id = $1 ORDER BY created_at DESC LIMIT 20" },
              { key: "B", text: "WHERE created_at > NOW() - INTERVAL '1 day'" },
              { key: "C", text: "WHERE LOWER(email) = $1" },
              { key: "D", text: "ORDER BY updated_at DESC" },
            ],
            correctOption: "A",
            selectedOption: "A",
            isCorrect: true,
            explanation:
              "Filtering on the leading prefix user_id allows ordered range scanning on created_at.",
          },
          {
            topic: "Rate Limiting & Caching",
            text: "Why does Redis-backed sliding window counter rate limiting avoid boundary burst spikes?",
            options: [
              { key: "A", text: "It drops all requests from proxies" },
              { key: "B", text: "It weights the previous window count by overlap fraction" },
              { key: "C", text: "It doubles the TTL on every 429" },
              { key: "D", text: "It stores every payload in PostgreSQL" },
            ],
            correctOption: "B",
            selectedOption: "B",
            isCorrect: true,
            explanation:
              "Weighting the previous bucket smooths transitions across window boundaries.",
          },
          {
            topic: "DBMS & Indexing",
            text: "Which isolation phenomenon is prevented by PostgreSQL READ COMMITTED?",
            options: [
              { key: "A", text: "Dirty reads" },
              { key: "B", text: "Non-repeatable reads across statements" },
              { key: "C", text: "Write skew anomalies" },
              { key: "D", text: "Lost updates without locks" },
            ],
            correctOption: "A",
            selectedOption: "A",
            isCorrect: true,
            explanation: "READ COMMITTED ensures statements only observe committed snapshots.",
          },
          {
            topic: "Rate Limiting & Caching",
            text: "What is the main risk of cache-aside without singleflight coalescing on a hot expired key?",
            options: [
              { key: "A", text: "Cache stampede (thundering herd) overwhelming the primary DB" },
              { key: "B", text: "Stale client TLS certificates" },
              { key: "C", text: "Double-encoding JSON responses" },
              { key: "D", text: "Increased DNS lookup latency" },
            ],
            correctOption: "A",
            selectedOption: "A",
            isCorrect: true,
            explanation:
              "Concurrent misses bypass cache simultaneously and hit the database together.",
          },
          {
            topic: "Distributed Consensus",
            text: "How does a storage service prevent stale writes after a client holds a lock across a long GC pause?",
            options: [
              { key: "A", text: "Shorten client HTTP timeouts" },
              {
                key: "B",
                text: "Require monotonically increasing fencing tokens verified by the storage server",
              },
              { key: "C", text: "Use round-robin DNS" },
              { key: "D", text: "Retry writes blindly on 500" },
            ],
            correctOption: "B",
            selectedOption: "A",
            isCorrect: false,
            explanation:
              "Monotonic fencing tokens allow storage to reject writes from expired lease holders.",
          },
        ],
      },
    ];

    for (const spec of interviewSpecs) {
      const startedAt = new Date(now - spec.startedOffsetHours * 60 * 60 * 1000);
      const endedAt = new Date(startedAt.getTime() + 18 * 60 * 1000);

      await prisma.interview.create({
        data: {
          userId: user.id,
          type: "TOPIC",
          format: "MCQ",
          topic: spec.topic,
          difficulty: spec.difficulty,
          status: "COMPLETED",
          plan: { slots: spec.questions.map((q) => ({ topic: q.topic })) },
          plannedQuestionCount: spec.questions.length,
          durationMinutes: 25,
          startedAt,
          endedAt,
          overallScore: spec.overallScore,
          questions: {
            create: spec.questions.map((q, idx) => ({
              orderIndex: idx,
              slotIndex: idx,
              kind: "CONCEPTUAL",
              text: q.text,
              topic: q.topic,
              difficulty: spec.difficulty,
              options: q.options as unknown as Prisma.InputJsonValue,
              correctOption: q.correctOption,
              explanation: q.explanation,
              askedAt: new Date(startedAt.getTime() + idx * 120_000),
              answer: {
                create: {
                  text: q.selectedOption,
                  selectedOption: q.selectedOption,
                  isCorrect: q.isCorrect,
                  timeTakenSec: 45 + idx * 10,
                  answeredAt: new Date(startedAt.getTime() + idx * 120_000 + 50_000),
                },
              },
            })),
          },
          report: {
            create: {
              overallScore: spec.overallScore,
              correctnessScore: spec.overallScore,
              depthScore: spec.overallScore,
              clarityScore: spec.overallScore,
              band: spec.band,
              summary: spec.summary,
              strengths: spec.strengths as unknown as Prisma.InputJsonValue,
              weaknesses: spec.weaknesses as unknown as Prisma.InputJsonValue,
              recommendations: spec.recommendations as unknown as Prisma.InputJsonValue,
              topicBreakdown: spec.topicBreakdown as unknown as Prisma.InputJsonValue,
              correctCount: spec.correctCount,
              totalCount: spec.totalCount,
              accuracyPercentage: spec.accuracyPercentage,
              aiNarrative: true,
              rubricVersion: "mcq.v1",
              generatedAt: endedAt,
            },
          },
        },
      });
    }
  }

  // 3. Pre-populate 1 completed Mock OA session with a full Hiring Scorecard
  const existingCompletedAssessments = await prisma.assessmentSession.count({
    where: { userId: user.id, status: "COMPLETED" },
  });
  if (existingCompletedAssessments < 1) {
    const oaProblems = await prisma.problem.findMany({
      where: { slug: { in: ["two-sum", "valid-parentheses"] } },
      select: { id: true, slug: true, title: true },
    });

    const startedAt = new Date(now - 12 * 60 * 60 * 1000);
    const submittedAt = new Date(startedAt.getTime() + 34 * 60 * 1000);

    const scorecard: AssessmentHiringScorecard = {
      verdict: "Strong Hire",
      overallScore: 86,
      sectionSummary: {
        mcqScore: "4/5 (80%)",
        problem1: oaProblems[0]
          ? `${oaProblems[0].title} — ACCEPTED (5/5 test cases)`
          : "Two Sum — ACCEPTED (5/5 test cases)",
        problem2: oaProblems[1]
          ? `${oaProblems[1].title} — ACCEPTED (5/5 test cases)`
          : "Valid Parentheses — ACCEPTED (5/5 test cases)",
        timeTakenMinutes: 34,
      },
      strengths: [
        "Clean O(n) single-pass solutions with zero hidden test failures.",
        "Strong grasp of algorithmic complexity and core CS fundamentals.",
        "Completed assessment 11 minutes ahead of the 45-minute cutoff with zero tab switches.",
      ],
      gapsAndRedFlags: ["Missed one concurrency edge-case question on lock-free CAS ABA behavior."],
      hiringCommitteeNote:
        "Candidate demonstrated reliable problem-solving speed, idiomatic Python implementations, and strong analytical accuracy across both MCQ screening and timed coding.",
      actionPlan: [
        "Review lock-free CAS ABA mitigation using versioned tagged pointers.",
        "Attempt Hard-tier graph and DP problems under 30-minute sprint conditions.",
      ],
      aiNarrative: true,
    };

    const mcqQuestions = [
      {
        id: "oa-q1",
        topic: "Time Complexity",
        difficulty: "MEDIUM",
        question: "What is the worst-case lookup time of a balanced Red-Black Tree with n keys?",
        codeSnippet: null,
        codeLanguage: null,
        options: [
          { key: "A", text: "O(1)" },
          { key: "B", text: "O(log n)" },
          { key: "C", text: "O(n)" },
          { key: "D", text: "O(n log n)" },
        ],
        correctOption: "B",
        explanation: "Self-balancing rotations keep height strictly O(log n).",
        userSelectedOption: "B",
      },
      {
        id: "oa-q2",
        topic: "Operating Systems",
        difficulty: "MEDIUM",
        question: "Which memory region is shared across all threads belonging to the same process?",
        codeSnippet: null,
        codeLanguage: null,
        options: [
          { key: "A", text: "Call stack frames" },
          { key: "B", text: "CPU register state" },
          { key: "C", text: "Heap and global static segment" },
          { key: "D", text: "Thread-local storage" },
        ],
        correctOption: "C",
        explanation:
          "Threads share virtual address space heap/data while keeping private stacks and registers.",
        userSelectedOption: "C",
      },
      {
        id: "oa-q3",
        topic: "Stacks & Parsing",
        difficulty: "EASY",
        question: "Which data structure best validates nested delimiter pairs in linear time?",
        codeSnippet: null,
        codeLanguage: null,
        options: [
          { key: "A", text: "FIFO Queue" },
          { key: "B", text: "LIFO Stack" },
          { key: "C", text: "Min-Heap" },
          { key: "D", text: "Adjacency Matrix" },
        ],
        correctOption: "B",
        explanation: "The most recently opened bracket must close first (LIFO).",
        userSelectedOption: "B",
      },
      {
        id: "oa-q4",
        topic: "DBMS",
        difficulty: "MEDIUM",
        question:
          "Why do relational databases favor B+Trees over hash indexes for range predicates?",
        codeSnippet: null,
        codeLanguage: null,
        options: [
          { key: "A", text: "Hash indexes cannot be stored on SSDs" },
          {
            key: "B",
            text: "B+Trees maintain sorted keys and linked leaf pages for sequential scans",
          },
          { key: "C", text: "B+Trees support O(1) point lookups without traversal" },
          { key: "D", text: "Hash indexes do not support uniqueness" },
        ],
        correctOption: "B",
        explanation: "Sorted leaf-linked pages allow efficient BETWEEN and ORDER BY scans.",
        userSelectedOption: "B",
      },
      {
        id: "oa-q5",
        topic: "Concurrency",
        difficulty: "HARD",
        question:
          "What does a Compare-And-Swap loop fail to detect without version tags when a pointer is freed and reallocated at the same address?",
        codeSnippet: null,
        codeLanguage: null,
        options: [
          { key: "A", text: "Livelock" },
          { key: "B", text: "The ABA problem" },
          { key: "C", text: "Priority inversion" },
          { key: "D", text: "False sharing" },
        ],
        correctOption: "B",
        explanation:
          "Value returns from A -> B -> A, tricking CAS into succeeding despite intermediate mutation.",
        userSelectedOption: "A",
      },
    ];

    const codingProblems = oaProblems.slice(0, 2).map((p, idx) => ({
      problemId: p.id,
      selectedLanguage: "PYTHON",
      latestCodeByLanguage: {
        PYTHON: DEMO_SOLVED_PROBLEMS[idx === 0 ? 0 : 5]!.sourceCode,
      },
      finalVerdict: "ACCEPTED",
      passedCount: 5,
      totalCount: 5,
      maxTimeMs: 41,
      maxMemoryKb: 17200,
      compileOutput: null,
      results: [],
    }));

    await prisma.assessmentSession.create({
      data: {
        userId: user.id,
        track: "Campus Placement OA",
        difficulty: "Medium",
        durationSeconds: 2700,
        status: "COMPLETED",
        startedAt,
        submittedAt,
        tabSwitches: 0,
        mcqQuestions: mcqQuestions as unknown as Prisma.InputJsonValue,
        codingProblems: codingProblems as unknown as Prisma.InputJsonValue,
        overallScore: 86,
        scorecard: scorecard as unknown as Prisma.InputJsonValue,
      },
    });
  }

  return user;
}
