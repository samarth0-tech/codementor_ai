import type { SeedProblem } from "./problems.js";

export interface ProblemEnrichment {
  primaryPattern: string;
  secondaryPatterns?: string[];
  expectedTimeComplexity: string;
  expectedSpaceComplexity: string;
  solutionExplanation: string;
  editorial: string;
  hints: {
    level: 1 | 2 | 3 | 4 | 5;
    title: string;
    content: string;
    guidingQuestion?: string;
    suggestedAction?: string;
    complexityNote?: string;
  }[];
}

const nums = (text: string): number[] => text.split(/\s+/).filter(Boolean).map(Number);
const lines = (text: string): string[] => text.replace(/\r/g, "").split("\n");

export const PILOT_NEW_PROBLEMS: SeedProblem[] = [
  // ── 5 EASY ────────────────────────────────────────────────────────────────
  {
    slug: "subarray-sum-zero-check",
    title: "Zero Sum Subarray Check",
    difficulty: "EASY",
    topics: ["arrays", "hash-tables"],
    description:
      "Given an integer array of length n, determine whether there exists a non-empty contiguous subarray whose elements sum to 0.",
    inputFormat: "Line 1: n. Line 2: n space-separated integers.",
    outputFormat: "YES if a zero-sum contiguous subarray exists, otherwise NO.",
    constraints: "1 <= n <= 100000; -10^9 <= a[i] <= 10^9.",
    cases: [
      { input: "5\n4 2 -3 1 6\n", expected: "YES", sample: true, explanation: "2 + (-3) + 1 = 0" },
      { input: "3\n1 2 3\n", expected: "NO", sample: true, explanation: "All elements positive" },
      { input: "1\n0\n", expected: "YES" },
      { input: "1\n-7\n", expected: "NO" },
      { input: "4\n-2 2 5 6\n", expected: "YES" },
    ],
    reference: (input) => {
      const [head = "", rest = ""] = lines(input);
      const n = nums(head)[0] ?? 0;
      const arr = nums(rest).slice(0, n);
      const seen = new Set<number>([0]);
      let pref = 0;
      for (const x of arr) {
        pref += x;
        if (seen.has(pref)) return "YES";
        seen.add(pref);
      }
      return "NO";
    },
  },
  {
    slug: "max-consecutive-ones-flip",
    title: "Longest Run With One Flip",
    difficulty: "EASY",
    topics: ["arrays", "two-pointers"],
    description:
      "Given a binary array of 0s and 1s, find the maximum length of a contiguous subarray containing only 1s after flipping at most one 0 to 1.",
    inputFormat: "Line 1: n. Line 2: n integers (each 0 or 1).",
    outputFormat: "Single integer: the maximum achievable run of 1s.",
    constraints: "1 <= n <= 100000.",
    cases: [
      {
        input: "5\n1 0 1 1 0\n",
        expected: "4",
        sample: true,
        explanation: "Flip index 1 -> [1,1,1,1]",
      },
      { input: "4\n1 1 1 1\n", expected: "4", sample: true, explanation: "Already all 1s" },
      { input: "1\n0\n", expected: "1" },
      { input: "3\n0 0 0\n", expected: "1" },
      { input: "6\n0 1 1 0 1 1\n", expected: "5" },
    ],
    reference: (input) => {
      const [head = "", rest = ""] = lines(input);
      const n = nums(head)[0] ?? 0;
      const arr = nums(rest).slice(0, n);
      let l = 0;
      let zeros = 0;
      let best = 0;
      for (let r = 0; r < arr.length; r++) {
        if (arr[r] === 0) zeros++;
        while (zeros > 1) {
          if (arr[l] === 0) zeros--;
          l++;
        }
        best = Math.max(best, r - l + 1);
      }
      return String(best);
    },
  },
  {
    slug: "valid-palindrome-alphanumeric",
    title: "Alphanumeric Palindrome Check",
    difficulty: "EASY",
    topics: ["strings", "two-pointers"],
    description:
      "Given a string, determine if it is a palindrome after converting uppercase letters to lowercase and ignoring all non-alphanumeric characters.",
    inputFormat: "One line containing the input string.",
    outputFormat: "YES if it is a palindrome, otherwise NO.",
    constraints: "1 <= length <= 100000.",
    cases: [
      { input: "A man, a plan, a canal: Panama\n", expected: "YES", sample: true },
      { input: "race a car\n", expected: "NO", sample: true },
      { input: "   \n", expected: "YES" },
      { input: "0P\n", expected: "NO" },
      { input: "a1b2b1a\n", expected: "YES" },
    ],
    reference: (input) => {
      const raw = (lines(input)[0] ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
      let l = 0;
      let r = raw.length - 1;
      while (l < r) {
        if (raw[l] !== raw[r]) return "NO";
        l++;
        r--;
      }
      return "YES";
    },
  },
  {
    slug: "missing-xor-number",
    title: "Single Missing Value",
    difficulty: "EASY",
    topics: ["arrays"],
    description:
      "An array contains n distinct integers taken from the range 0 to n inclusive. Find the one number in [0, n] that is missing from the array.",
    inputFormat: "Line 1: n. Line 2: n distinct integers.",
    outputFormat: "The missing integer.",
    constraints: "1 <= n <= 100000.",
    cases: [
      { input: "3\n3 0 1\n", expected: "2", sample: true },
      { input: "2\n0 1\n", expected: "2", sample: true },
      { input: "1\n1\n", expected: "0" },
      { input: "4\n4 2 1 0\n", expected: "3" },
      { input: "5\n0 1 2 3 4\n", expected: "5" },
    ],
    reference: (input) => {
      const [head = "", rest = ""] = lines(input);
      const n = nums(head)[0] ?? 0;
      const arr = nums(rest).slice(0, n);
      let xor = n;
      for (let i = 0; i < n; i++) xor ^= i ^ (arr[i] ?? 0);
      return String(xor);
    },
  },
  {
    slug: "merge-overlapping-intervals-count",
    title: "Merged Interval Count",
    difficulty: "EASY",
    topics: ["arrays"],
    description:
      "Given n closed intervals [start, end], merge all overlapping intervals and output the number of resulting disjoint intervals.",
    inputFormat: "Line 1: n. Next n lines: start and end.",
    outputFormat: "Integer count of merged intervals.",
    constraints: "1 <= n <= 100000; 0 <= start <= end <= 10^9.",
    cases: [
      { input: "4\n1 3\n2 6\n8 10\n15 18\n", expected: "3", sample: true },
      { input: "2\n1 4\n4 5\n", expected: "1", sample: true },
      { input: "1\n5 10\n", expected: "1" },
      { input: "3\n1 2\n3 4\n5 6\n", expected: "3" },
      { input: "3\n1 10\n2 3\n4 5\n", expected: "1" },
    ],
    reference: (input) => {
      const ls = lines(input).filter((l) => l.trim().length > 0);
      const n = nums(ls[0] ?? "")[0] ?? 0;
      const ivs = ls.slice(1, 1 + n).map((l) => {
        const [s = 0, e = 0] = nums(l);
        return [s, e] as [number, number];
      });
      ivs.sort((a, b) => a[0] - b[0]);
      let count = 0;
      let curEnd = -Infinity;
      for (const [s, e] of ivs) {
        if (count === 0 || s > curEnd) {
          count++;
          curEnd = e;
        } else {
          curEnd = Math.max(curEnd, e);
        }
      }
      return String(count);
    },
  },

  // ── 6 MEDIUM ──────────────────────────────────────────────────────────────
  {
    slug: "longest-substring-unique",
    title: "Longest Unique Substring",
    difficulty: "MEDIUM",
    topics: ["strings", "hash-tables", "two-pointers"],
    description:
      "Given a string s of printable non-space ASCII characters, find the length of the longest substring without repeating characters.",
    inputFormat: "One line containing the string s.",
    outputFormat: "Single integer: the maximum length.",
    constraints: "1 <= length(s) <= 100000.",
    cases: [
      { input: "abcabcbb\n", expected: "3", sample: true, explanation: "'abc'" },
      { input: "bbbbb\n", expected: "1", sample: true, explanation: "'b'" },
      { input: "pwwkew\n", expected: "3" },
      { input: "a\n", expected: "1" },
      { input: "abcdef\n", expected: "6" },
    ],
    reference: (input) => {
      const s = (lines(input)[0] ?? "").trim();
      const last = new Map<string, number>();
      let l = 0;
      let best = 0;
      for (let r = 0; r < s.length; r++) {
        const ch = s[r] as string;
        const prev = last.get(ch);
        if (prev !== undefined && prev >= l) l = prev + 1;
        last.set(ch, r);
        best = Math.max(best, r - l + 1);
      }
      return String(best);
    },
  },
  {
    slug: "next-greater-element-right",
    title: "Next Greater Element to the Right",
    difficulty: "MEDIUM",
    topics: ["arrays", "stacks"],
    description:
      "For each element in an array of n integers, find the first element to its right that is strictly greater than it, or -1 if none exists.",
    inputFormat: "Line 1: n. Line 2: n integers.",
    outputFormat: "n space-separated integers.",
    constraints: "1 <= n <= 100000; -10^9 <= a[i] <= 10^9.",
    cases: [
      { input: "4\n2 1 2 4\n", expected: "4 2 4 -1", sample: true },
      { input: "3\n5 4 3\n", expected: "-1 -1 -1", sample: true },
      { input: "1\n10\n", expected: "-1" },
      { input: "4\n1 2 3 4\n", expected: "2 3 4 -1" },
      { input: "5\n3 3 3 3 5\n", expected: "5 5 5 5 -1" },
    ],
    reference: (input) => {
      const [head = "", rest = ""] = lines(input);
      const n = nums(head)[0] ?? 0;
      const a = nums(rest).slice(0, n);
      const ans = new Array<number>(n).fill(-1);
      const st: number[] = [];
      for (let i = 0; i < n; i++) {
        while (st.length > 0 && (a[st[st.length - 1] as number] as number) < (a[i] as number)) {
          ans[st.pop() as number] = a[i] as number;
        }
        st.push(i);
      }
      return ans.join(" ");
    },
  },
  {
    slug: "course-schedule-order",
    title: "Dependency Build Feasibility",
    difficulty: "MEDIUM",
    topics: ["graphs"],
    description:
      "There are n modules numbered 0 to n-1 and m dependency pairs (u, v) meaning module u must be built before module v. Determine if all modules can be built without circular dependencies.",
    inputFormat: "Line 1: n and m. Next m lines: u and v.",
    outputFormat: "YES if a valid build order exists, otherwise NO.",
    constraints: "1 <= n <= 50000; 0 <= m <= 100000.",
    cases: [
      { input: "2 1\n0 1\n", expected: "YES", sample: true },
      { input: "2 2\n0 1\n1 0\n", expected: "NO", sample: true },
      { input: "4 0\n", expected: "YES" },
      { input: "4 4\n0 1\n1 2\n2 3\n3 1\n", expected: "NO" },
      { input: "4 3\n0 1\n0 2\n1 3\n", expected: "YES" },
    ],
    reference: (input) => {
      const ls = lines(input).filter((l) => l.trim().length > 0);
      const [n = 0, m = 0] = nums(ls[0] ?? "");
      const adj: number[][] = Array.from({ length: n }, () => []);
      const indeg = new Array<number>(n).fill(0);
      for (let i = 1; i <= m; i++) {
        const [u = 0, v = 0] = nums(ls[i] ?? "");
        adj[u]?.push(v);
        indeg[v] = (indeg[v] ?? 0) + 1;
      }
      const q: number[] = [];
      for (let i = 0; i < n; i++) if (indeg[i] === 0) q.push(i);
      let visited = 0;
      for (let head = 0; head < q.length; head++) {
        const u = q[head] as number;
        visited++;
        for (const v of adj[u] ?? []) {
          indeg[v] = (indeg[v] ?? 0) - 1;
          if (indeg[v] === 0) q.push(v);
        }
      }
      return visited === n ? "YES" : "NO";
    },
  },
  {
    slug: "house-robber-circle",
    title: "Non-Adjacent Maximum Sum",
    difficulty: "MEDIUM",
    topics: ["arrays", "dynamic-programming"],
    description:
      "Given n non-negative integers representing rewards in a row, find the maximum total reward you can collect without selecting two adjacent positions.",
    inputFormat: "Line 1: n. Line 2: n non-negative integers.",
    outputFormat: "Single integer: maximum total reward.",
    constraints: "1 <= n <= 100000; 0 <= a[i] <= 10000.",
    cases: [
      { input: "4\n1 2 3 1\n", expected: "4", sample: true },
      { input: "5\n2 7 9 3 1\n", expected: "12", sample: true },
      { input: "1\n9\n", expected: "9" },
      { input: "2\n5 10\n", expected: "10" },
      { input: "4\n0 0 0 0\n", expected: "0" },
    ],
    reference: (input) => {
      const [head = "", rest = ""] = lines(input);
      const n = nums(head)[0] ?? 0;
      const a = nums(rest).slice(0, n);
      let prev2 = 0;
      let prev1 = 0;
      for (const x of a) {
        const next = Math.max(prev1, prev2 + x);
        prev2 = prev1;
        prev1 = next;
      }
      return String(prev1);
    },
  },
  {
    slug: "kth-largest-stream",
    title: "Kth Largest Element",
    difficulty: "MEDIUM",
    topics: ["arrays"],
    description:
      "Given an unsorted array of n integers and an integer k, find the kth largest element in sorted order (not necessarily distinct).",
    inputFormat: "Line 1: n and k. Line 2: n integers.",
    outputFormat: "Single integer: the kth largest value.",
    constraints: "1 <= k <= n <= 100000; -10^9 <= a[i] <= 10^9.",
    cases: [
      { input: "6 2\n3 2 1 5 6 4\n", expected: "5", sample: true },
      { input: "9 4\n3 2 3 1 2 4 5 5 6\n", expected: "4", sample: true },
      { input: "1 1\n-5\n", expected: "-5" },
      { input: "4 4\n10 20 30 40\n", expected: "10" },
      { input: "5 1\n-1 -2 -3 -4 -5\n", expected: "-1" },
    ],
    reference: (input) => {
      const [head = "", rest = ""] = lines(input);
      const [n = 0, k = 1] = nums(head);
      const a = nums(rest)
        .slice(0, n)
        .sort((x, y) => y - x);
      return String(a[k - 1] ?? 0);
    },
  },
  {
    slug: "generate-subsets-unique",
    title: "Subsets Count With Target Sum",
    difficulty: "MEDIUM",
    topics: ["arrays", "dynamic-programming"],
    description:
      "Given n positive integers and a target integer S, count how many subsets of the array sum exactly to S.",
    inputFormat: "Line 1: n and S. Line 2: n positive integers.",
    outputFormat: "Number of subsets summing to S.",
    constraints: "1 <= n <= 20; 0 <= S <= 10000; 1 <= a[i] <= 1000.",
    cases: [
      { input: "4 5\n1 2 3 4\n", expected: "2", sample: true, explanation: "{1,4} and {2,3}" },
      { input: "3 0\n1 2 3\n", expected: "1", sample: true, explanation: "Empty subset {}" },
      { input: "3 10\n1 2 3\n", expected: "0" },
      { input: "4 2\n1 1 1 1\n", expected: "6" },
      { input: "1 5\n5\n", expected: "1" },
    ],
    reference: (input) => {
      const [head = "", rest = ""] = lines(input);
      const [n = 0, target = 0] = nums(head);
      const a = nums(rest).slice(0, n);
      let count = 0;
      const dfs = (i: number, sum: number) => {
        if (sum > target) return;
        if (i === a.length) {
          if (sum === target) count++;
          return;
        }
        dfs(i + 1, sum);
        dfs(i + 1, sum + (a[i] as number));
      };
      dfs(0, 0);
      return String(count);
    },
  },

  // ── 4 HARD ────────────────────────────────────────────────────────────────
  {
    slug: "sliding-window-maximum-deque",
    title: "Sliding Window Maximum",
    difficulty: "HARD",
    topics: ["arrays"],
    description:
      "Given an array of n integers and a window size k, slide the window from left to right by one position at a time and output the maximum value in each window.",
    inputFormat: "Line 1: n and k. Line 2: n integers.",
    outputFormat: "n - k + 1 space-separated integers.",
    constraints: "1 <= k <= n <= 100000; -10^9 <= a[i] <= 10^9.",
    cases: [
      { input: "8 3\n1 3 -1 -3 5 3 6 7\n", expected: "3 3 5 5 6 7", sample: true },
      { input: "1 1\n1\n", expected: "1", sample: true },
      { input: "4 2\n4 3 2 1\n", expected: "4 3 2" },
      { input: "4 4\n-5 -2 -9 -1\n", expected: "-1" },
      { input: "5 1\n2 4 1 3 5\n", expected: "2 4 1 3 5" },
    ],
    reference: (input) => {
      const [head = "", rest = ""] = lines(input);
      const [n = 0, k = 1] = nums(head);
      const a = nums(rest).slice(0, n);
      const dq: number[] = [];
      const ans: number[] = [];
      for (let i = 0; i < n; i++) {
        while (dq.length > 0 && (dq[0] as number) <= i - k) dq.shift();
        while (dq.length > 0 && (a[dq[dq.length - 1] as number] as number) <= (a[i] as number)) {
          dq.pop();
        }
        dq.push(i);
        if (i >= k - 1) ans.push(a[dq[0] as number] as number);
      }
      return ans.join(" ");
    },
  },
  {
    slug: "edit-distance-strings",
    title: "Minimum Edit Distance",
    difficulty: "HARD",
    topics: ["strings", "dynamic-programming"],
    description:
      "Given two strings A and B, compute the minimum number of single-character operations (insert, delete, or replace) required to transform A into B.",
    inputFormat: "Line 1: string A. Line 2: string B.",
    outputFormat: "Single integer: minimum edit distance.",
    constraints: "1 <= length(A), length(B) <= 500.",
    cases: [
      { input: "horse\nros\n", expected: "3", sample: true },
      { input: "intention\nexecution\n", expected: "5", sample: true },
      { input: "abc\nabc\n", expected: "0" },
      { input: "a\nb\n", expected: "1" },
      { input: "kitten\nsitting\n", expected: "3" },
    ],
    reference: (input) => {
      const ls = lines(input);
      const a = (ls[0] ?? "").trim();
      const b = (ls[1] ?? "").trim();
      const m = a.length;
      const n = b.length;
      const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
      for (let i = 0; i <= m; i++) (dp[i] as number[])[0] = i;
      for (let j = 0; j <= n; j++) (dp[0] as number[])[j] = j;
      for (let i = 1; i <= m; i++) {
        for (let j = 1; j <= n; j++) {
          if (a[i - 1] === b[j - 1]) {
            (dp[i] as number[])[j] = (dp[i - 1] as number[])[j - 1] as number;
          } else {
            (dp[i] as number[])[j] =
              1 +
              Math.min(
                (dp[i - 1] as number[])[j] as number,
                (dp[i] as number[])[j - 1] as number,
                (dp[i - 1] as number[])[j - 1] as number,
              );
          }
        }
      }
      return String((dp[m] as number[])[n]);
    },
  },
  {
    slug: "union-find-redundant-edge",
    title: "Redundant Connection in Tree",
    difficulty: "HARD",
    topics: ["graphs"],
    description:
      "A tree with n nodes labeled 1 to n had one extra undirected edge added, creating a cycle. Given the n edges in order, find the last edge in the input that can be removed so the graph becomes a tree.",
    inputFormat: "Line 1: n. Next n lines: u and v.",
    outputFormat: "Two integers u and v separated by a space.",
    constraints: "3 <= n <= 10000; 1 <= u, v <= n.",
    cases: [
      { input: "3\n1 2\n1 3\n2 3\n", expected: "2 3", sample: true },
      { input: "5\n1 2\n2 3\n3 4\n1 4\n1 5\n", expected: "1 4", sample: true },
      { input: "4\n1 2\n2 3\n3 4\n4 1\n", expected: "4 1" },
      { input: "3\n2 3\n1 3\n1 2\n", expected: "1 2" },
      { input: "4\n1 3\n2 3\n3 4\n1 2\n", expected: "1 2" },
    ],
    reference: (input) => {
      const ls = lines(input).filter((l) => l.trim().length > 0);
      const n = nums(ls[0] ?? "")[0] ?? 0;
      const p = Array.from({ length: n + 1 }, (_, i) => i);
      const find = (x: number): number => {
        while (p[x] !== x) {
          p[x] = p[p[x] as number] as number;
          x = p[x] as number;
        }
        return x;
      };
      let ans = "";
      for (let i = 1; i <= n; i++) {
        const [u = 0, v = 0] = nums(ls[i] ?? "");
        const ru = find(u);
        const rv = find(v);
        if (ru === rv) ans = `${u} ${v}`;
        else p[ru] = rv;
      }
      return ans;
    },
  },
  {
    slug: "trie-prefix-count",
    title: "Prefix Dictionary Queries",
    difficulty: "HARD",
    topics: ["strings", "hash-tables"],
    description:
      "Insert n words into a dictionary, then answer q prefix queries. For each query string, output how many inserted words start with that prefix.",
    inputFormat: "Line 1: n and q. Next n lines: dictionary words. Next q lines: query prefixes.",
    outputFormat: "q lines, each containing the count for that query.",
    constraints: "1 <= n, q <= 20000; total characters <= 100000.",
    cases: [
      { input: "3 2\napple\napp\napricot\napp\nap\n", expected: "2\n3", sample: true },
      { input: "2 2\ncar\ncat\nca\ndog\n", expected: "2\n0", sample: true },
      { input: "1 1\na\na\n", expected: "1" },
      { input: "3 1\nfoo\nfoo\nbar\nfoo\n", expected: "2" },
      { input: "2 2\nhello\nhelp\nhel\nhell\n", expected: "2\n1" },
    ],
    reference: (input) => {
      const ls = lines(input).filter((l) => l.trim().length > 0);
      const [n = 0, q = 0] = nums(ls[0] ?? "");
      const counts = new Map<string, number>();
      for (let i = 1; i <= n; i++) {
        const w = (ls[i] ?? "").trim();
        for (let k = 1; k <= w.length; k++) {
          const pref = w.slice(0, k);
          counts.set(pref, (counts.get(pref) ?? 0) + 1);
        }
      }
      const out: number[] = [];
      for (let i = n + 1; i <= n + q; i++) {
        const query = (ls[i] ?? "").trim();
        out.push(counts.get(query) ?? 0);
      }
      return out.join("\n");
    },
  },
];

const defaultHints = (
  patternName: string,
  l1: string,
  l2: string,
  l4: string,
  complexity: string,
): ProblemEnrichment["hints"] => [
  {
    level: 1,
    title: "Problem Understanding",
    content: l1,
    guidingQuestion: "What are the smallest valid inputs and edge cases?",
    suggestedAction: "Trace one sample case by hand.",
  },
  {
    level: 2,
    title: "Thinking Direction",
    content: l2,
    guidingQuestion: "What repeated work can be eliminated from a brute-force solution?",
    suggestedAction: "Identify the invariant that holds at each step.",
  },
  {
    level: 3,
    title: "Pattern & Data Structure",
    content: `This problem fits the ${patternName} pattern.`,
    guidingQuestion: "Which auxiliary data structure supports the needed operations efficiently?",
    suggestedAction: `Review the ${patternName} template.`,
  },
  {
    level: 4,
    title: "Algorithm Guidance",
    content: l4,
    guidingQuestion: "Are all boundary conditions (empty, single element, duplicates) handled?",
    suggestedAction: "Write the core loop and verify on sample inputs.",
  },
  {
    level: 5,
    title: "Pseudocode & Edge Cases",
    content: `Apply the ${patternName} state transitions carefully and watch for off-by-one and integer bounds.`,
    complexityNote: complexity,
    suggestedAction: "Test negative numbers, duplicates, and maximum bounds.",
  },
];

export const PILOT_ENRICHMENTS: Record<string, ProblemEnrichment> = {
  "two-sum": {
    primaryPattern: "arrays-and-hashing",
    expectedTimeComplexity: "O(n)",
    expectedSpaceComplexity: "O(n)",
    solutionExplanation:
      "Store each number's index in a hash map while checking if target - x was seen.",
    editorial:
      "Scan left to right; for each x check if (target - x) is in the map before inserting x.",
    hints: defaultHints(
      "Arrays and Hashing",
      "Find two distinct indices summing to target.",
      "Instead of O(n^2) pairs, look up the needed complement.",
      "Maintain value -> index map in one pass.",
      "O(n) time, O(n) space",
    ),
  },
  "valid-parentheses": {
    primaryPattern: "stack",
    expectedTimeComplexity: "O(n)",
    expectedSpaceComplexity: "O(n)",
    solutionExplanation:
      "Push opening brackets onto a stack and match each closing bracket against the top.",
    editorial: "Use a LIFO stack; return NO on mismatch or non-empty stack at the end.",
    hints: defaultHints(
      "Stack",
      "Every closing bracket must match the most recent unmatched opener.",
      "Track unmatched opening brackets in LIFO order.",
      "Push openers, pop and verify on closers, check empty at end.",
      "O(n) time, O(n) space",
    ),
  },
  "reverse-words": {
    primaryPattern: "two-pointers",
    secondaryPatterns: ["arrays-and-hashing"],
    expectedTimeComplexity: "O(n)",
    expectedSpaceComplexity: "O(n)",
    solutionExplanation:
      "Split tokens by whitespace, reverse the token list, and join with single spaces.",
    editorial: "Extract non-empty words and output them in reverse order.",
    hints: defaultHints(
      "Two Pointers",
      "Only words matter; extra spaces should collapse.",
      "Read tokens or reverse word boundaries.",
      "Collect words and reverse their order.",
      "O(n) time, O(n) space",
    ),
  },
  "maximum-subarray": {
    primaryPattern: "dynamic-programming-1d",
    secondaryPatterns: ["greedy-algorithms"],
    expectedTimeComplexity: "O(n)",
    expectedSpaceComplexity: "O(1)",
    solutionExplanation:
      "Kadane's algorithm: either extend the current subarray or start fresh at x.",
    editorial: "cur = max(x, cur + x); best = max(best, cur).",
    hints: defaultHints(
      "Dynamic Programming — 1D",
      "A negative prefix sum hurts future elements.",
      "Decide at each index whether to extend or restart.",
      "Maintain cur and best initialized to a[0].",
      "O(n) time, O(1) space",
    ),
  },
  "binary-search": {
    primaryPattern: "binary-search",
    expectedTimeComplexity: "O(log n)",
    expectedSpaceComplexity: "O(1)",
    solutionExplanation:
      "Compare target against mid and discard half of the sorted range each iteration.",
    editorial: "Use lo <= hi with mid = lo + (hi - lo) // 2.",
    hints: defaultHints(
      "Binary Search",
      "The array is strictly sorted.",
      "Eliminate half the search space per comparison.",
      "Update lo = mid + 1 or hi = mid - 1 until found.",
      "O(log n) time, O(1) space",
    ),
  },
  "climbing-stairs": {
    primaryPattern: "dynamic-programming-1d",
    expectedTimeComplexity: "O(n)",
    expectedSpaceComplexity: "O(1)",
    solutionExplanation:
      "Ways to reach step i equals ways(i-1) + ways(i-2) (Fibonacci recurrence).",
    editorial: "Maintain two rolling variables for dp[i-2] and dp[i-1].",
    hints: defaultHints(
      "Dynamic Programming — 1D",
      "You can arrive at step i from i-1 or i-2.",
      "Count ways by summing the two previous states.",
      "Iterate from 2 to n updating a, b = b, a + b.",
      "O(n) time, O(1) space",
    ),
  },
  "longest-common-subsequence": {
    primaryPattern: "dynamic-programming-2d",
    expectedTimeComplexity: "O(m * n)",
    expectedSpaceComplexity: "O(m * n)",
    solutionExplanation: "Use dp[i][j] for LCS of prefixes A[0..i) and B[0..j).",
    editorial: "If A[i-1] == B[j-1], 1 + dp[i-1][j-1]; else max(dp[i-1][j], dp[i][j-1]).",
    hints: defaultHints(
      "Dynamic Programming — 2D",
      "Subsequences preserve order without requiring contiguity.",
      "Compare prefixes of both strings.",
      "Fill an (m+1)x(n+1) DP table.",
      "O(m * n) time, O(m * n) space",
    ),
  },
  "number-of-islands": {
    primaryPattern: "graph-traversal",
    secondaryPatterns: ["trees-dfs"],
    expectedTimeComplexity: "O(R * C)",
    expectedSpaceComplexity: "O(R * C)",
    solutionExplanation:
      "Scan the grid; whenever an unvisited '1' is found, run BFS/DFS to mark the entire island.",
    editorial: "Each BFS/DFS flood-fill discovers one connected component of land.",
    hints: defaultHints(
      "Graph Traversal",
      "Connected '1's horizontally or vertically form one island.",
      "Mark visited land cells so they are counted once.",
      "Loop over cells; on '1', increment count and flood-fill.",
      "O(R * C) time, O(R * C) space",
    ),
  },
  "coin-change": {
    primaryPattern: "dynamic-programming-1d",
    expectedTimeComplexity: "O(amount * n)",
    expectedSpaceComplexity: "O(amount)",
    solutionExplanation: "Bottom-up DP: dp[a] = min(dp[a], 1 + dp[a - coin]) for each coin.",
    editorial: "Initialize dp[0] = 0 and others to INF; return -1 if dp[amount] == INF.",
    hints: defaultHints(
      "Dynamic Programming — 1D",
      "Greedy fails on arbitrary coin denominations.",
      "Compute minimum coins for every amount from 1 to target.",
      "For each amount a, try all coins <= a.",
      "O(amount * n) time, O(amount) space",
    ),
  },
  "trapping-rain-water": {
    primaryPattern: "two-pointers",
    secondaryPatterns: ["monotonic-stack"],
    expectedTimeComplexity: "O(n)",
    expectedSpaceComplexity: "O(1)",
    solutionExplanation:
      "Maintain leftMax and rightMax with converging pointers; advance the smaller side.",
    editorial: "Water above i is bounded by min(leftMax, rightMax) - height[i].",
    hints: defaultHints(
      "Two Pointers",
      "Water at index i depends on the tallest bars on both sides.",
      "You only need the smaller of leftMax and rightMax.",
      "Move the pointer with smaller max inward and accumulate trapped water.",
      "O(n) time, O(1) space",
    ),
  },
  "subarray-sum-zero-check": {
    primaryPattern: "prefix-sum",
    secondaryPatterns: ["arrays-and-hashing"],
    expectedTimeComplexity: "O(n)",
    expectedSpaceComplexity: "O(n)",
    solutionExplanation: "A subarray [l..r] sums to 0 iff prefix[r+1] == prefix[l].",
    editorial: "Track seen prefix sums in a Set seeded with {0}.",
    hints: defaultHints(
      "Prefix Sum",
      "Contiguous subarray sums can be written as prefix differences.",
      "Two equal prefix sums mean the elements between them sum to 0.",
      "Seed set with 0; return YES if current prefix is already in set.",
      "O(n) time, O(n) space",
    ),
  },
  "max-consecutive-ones-flip": {
    primaryPattern: "sliding-window",
    secondaryPatterns: ["two-pointers"],
    expectedTimeComplexity: "O(n)",
    expectedSpaceComplexity: "O(1)",
    solutionExplanation: "Maintain a sliding window containing at most one 0.",
    editorial: "Expand right; while zeros > 1 shrink left; update max length.",
    hints: defaultHints(
      "Sliding Window",
      "Flipping one 0 means a valid window has at most one 0.",
      "Expand the window right and shrink left when zeros > 1.",
      "Track zero count and best = max(best, r - l + 1).",
      "O(n) time, O(1) space",
    ),
  },
  "valid-palindrome-alphanumeric": {
    primaryPattern: "two-pointers",
    expectedTimeComplexity: "O(n)",
    expectedSpaceComplexity: "O(1)",
    solutionExplanation: "Compare lowercase alphanumeric characters from both ends moving inward.",
    editorial: "Skip non-alphanumeric characters and compare l and r.",
    hints: defaultHints(
      "Two Pointers",
      "Ignore spaces/punctuation and case.",
      "Compare characters from both ends toward the middle.",
      "Advance pointers past non-alphanumeric chars and check equality.",
      "O(n) time, O(1) space",
    ),
  },
  "missing-xor-number": {
    primaryPattern: "bit-manipulation",
    secondaryPatterns: ["mathematics"],
    expectedTimeComplexity: "O(n)",
    expectedSpaceComplexity: "O(1)",
    solutionExplanation:
      "XOR all indices 0..n with all array elements; pairs cancel out leaving the missing value.",
    editorial: "Initialize xor = n, then xor ^= i ^ a[i] for i in 0..n-1.",
    hints: defaultHints(
      "Bit Manipulation",
      "x ^ x = 0 and x ^ 0 = x.",
      "XORing 0..n with the array cancels every present number.",
      "Accumulate xor = n ^ i ^ a[i].",
      "O(n) time, O(1) space",
    ),
  },
  "merge-overlapping-intervals-count": {
    primaryPattern: "intervals",
    secondaryPatterns: ["greedy-algorithms"],
    expectedTimeComplexity: "O(n log n)",
    expectedSpaceComplexity: "O(1)",
    solutionExplanation:
      "Sort intervals by start time and count how many times a new disjoint interval starts.",
    editorial: "If s > curEnd, increment count and set curEnd = e; else curEnd = max(curEnd, e).",
    hints: defaultHints(
      "Intervals",
      "Unsorted intervals are hard to merge.",
      "Sort by start time first.",
      "Track current merged end and count disjoint groups.",
      "O(n log n) time, O(1) space",
    ),
  },
  "longest-substring-unique": {
    primaryPattern: "sliding-window",
    secondaryPatterns: ["arrays-and-hashing"],
    expectedTimeComplexity: "O(n)",
    expectedSpaceComplexity: "O(min(n, alphabet))",
    solutionExplanation:
      "Track the last seen index of each character and jump the left pointer past duplicates.",
    editorial: "When s[r] was seen at prev >= l, move l to prev + 1.",
    hints: defaultHints(
      "Sliding Window",
      "A valid substring has all distinct characters.",
      "Remember the last position of each character.",
      "Jump l = max(l, last[ch] + 1) and update best length.",
      "O(n) time, O(k) space",
    ),
  },
  "next-greater-element-right": {
    primaryPattern: "monotonic-stack",
    secondaryPatterns: ["stack"],
    expectedTimeComplexity: "O(n)",
    expectedSpaceComplexity: "O(n)",
    solutionExplanation:
      "Maintain a monotonic decreasing stack of indices; pop when a larger element arrives.",
    editorial: "Each index is pushed and popped at most once.",
    hints: defaultHints(
      "Monotonic Stack",
      "Brute force checks all elements to the right.",
      "Keep unresolved indices in decreasing value order.",
      "While top < a[i], pop and set answer[pop] = a[i].",
      "O(n) time, O(n) space",
    ),
  },
  "course-schedule-order": {
    primaryPattern: "topological-sort",
    secondaryPatterns: ["graph-traversal"],
    expectedTimeComplexity: "O(V + E)",
    expectedSpaceComplexity: "O(V + E)",
    solutionExplanation:
      "Kahn's BFS algorithm: process 0-indegree nodes and verify all n nodes are visited.",
    editorial: "If visited < n, a cycle exists -> NO; else YES.",
    hints: defaultHints(
      "Topological Sort",
      "Circular dependencies make a valid order impossible.",
      "Build an adjacency list and in-degree array.",
      "Run Kahn's BFS from indeg == 0 nodes and count visited.",
      "O(V + E) time, O(V + E) space",
    ),
  },
  "house-robber-circle": {
    primaryPattern: "dynamic-programming-1d",
    expectedTimeComplexity: "O(n)",
    expectedSpaceComplexity: "O(1)",
    solutionExplanation: "At each index i, best[i] = max(best[i-1], best[i-2] + a[i]).",
    editorial: "Roll two state variables across the array.",
    hints: defaultHints(
      "Dynamic Programming — 1D",
      "Picking index i forbids index i-1.",
      "Compare skipping i vs taking i + best(i-2).",
      "Update prev2, prev1 = prev1, max(prev1, prev2 + x).",
      "O(n) time, O(1) space",
    ),
  },
  "kth-largest-stream": {
    primaryPattern: "heap-and-priority-queue",
    expectedTimeComplexity: "O(n log k)",
    expectedSpaceComplexity: "O(k)",
    solutionExplanation: "Maintain a min-heap of size k; the root is the kth largest element.",
    editorial: "Push each element and pop whenever heap size exceeds k.",
    hints: defaultHints(
      "Heap and Priority Queue",
      "Sorting takes O(n log n); we only need the top k.",
      "A min-heap of size k keeps the k largest elements.",
      "Push elements and pop if size > k; answer is heap top.",
      "O(n log k) time, O(k) space",
    ),
  },
  "generate-subsets-unique": {
    primaryPattern: "backtracking",
    secondaryPatterns: ["dynamic-programming-1d"],
    expectedTimeComplexity: "O(2^n)",
    expectedSpaceComplexity: "O(n)",
    solutionExplanation:
      "Recursively branch on including or excluding each element, pruning when sum > target.",
    editorial: "DFS over index i and current sum.",
    hints: defaultHints(
      "Backtracking",
      "n <= 20 allows exploring include/exclude choices.",
      "Prune branches where sum exceeds target.",
      "Recurse with dfs(i+1, sum) and dfs(i+1, sum + a[i]).",
      "O(2^n) time, O(n) space",
    ),
  },
  "sliding-window-maximum-deque": {
    primaryPattern: "queue-and-deque",
    secondaryPatterns: ["sliding-window"],
    expectedTimeComplexity: "O(n)",
    expectedSpaceComplexity: "O(k)",
    solutionExplanation:
      "Maintain a decreasing monotonic deque of indices; front is always the window maximum.",
    editorial: "Evict out-of-window indices from front and smaller values from back.",
    hints: defaultHints(
      "Queue and Deque",
      "Scanning each window takes O(nk).",
      "Smaller elements behind a larger newer element can never be max.",
      "Use a deque of indices in decreasing value order.",
      "O(n) time, O(k) space",
    ),
  },
  "edit-distance-strings": {
    primaryPattern: "dynamic-programming-2d",
    expectedTimeComplexity: "O(m * n)",
    expectedSpaceComplexity: "O(m * n)",
    solutionExplanation:
      "dp[i][j] is min edits for A[0..i) -> B[0..j) using insert, delete, replace.",
    editorial: "Base cases dp[i][0]=i, dp[0][j]=j; transition on match vs 1 + min(3 neighbors).",
    hints: defaultHints(
      "Dynamic Programming — 2D",
      "Aligning two strings decomposes into prefix subproblems.",
      "Define dp[i][j] for prefixes of length i and j.",
      "Take min of delete, insert, replace when characters differ.",
      "O(m * n) time, O(m * n) space",
    ),
  },
  "union-find-redundant-edge": {
    primaryPattern: "union-find",
    secondaryPatterns: ["graph-traversal"],
    expectedTimeComplexity: "O(n * alpha(n))",
    expectedSpaceComplexity: "O(n)",
    solutionExplanation:
      "Process edges in order; the first edge connecting two already-connected nodes closes the cycle.",
    editorial: "Use DSU with path compression; track the edge where find(u) == find(v).",
    hints: defaultHints(
      "Union Find",
      "A tree has no cycles; the extra edge connects two nodes already in the same component.",
      "Track connected components incrementally.",
      "Use Disjoint Set Union; return the edge where find(u) == find(v).",
      "O(n alpha(n)) time, O(n) space",
    ),
  },
  "trie-prefix-count": {
    primaryPattern: "trie",
    secondaryPatterns: ["arrays-and-hashing"],
    expectedTimeComplexity: "O(total characters)",
    expectedSpaceComplexity: "O(total characters)",
    solutionExplanation:
      "Store a pass-through counter at each Trie node incremented during word insertion.",
    editorial: "Walk each query prefix down the Trie and return the node's count (0 if missing).",
    hints: defaultHints(
      "Trie",
      "Comparing every query against every word is too slow.",
      "Index words character-by-character in a prefix tree.",
      "Increment a count at each node along insertion, then look up each query.",
      "O(total chars) time and space",
    ),
  },
};
