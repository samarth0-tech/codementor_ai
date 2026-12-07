import type { Difficulty, ExecutionMode, FunctionMetadata, Language } from "@codementor/shared";
import { EASY_PROBLEMS } from "./problems/easy.js";
import { HARD_PROBLEMS } from "./problems/hard.js";
import { MEDIUM_PROBLEMS } from "./problems/medium.js";

export interface SeedCase {
  input: string;
  expected: string;
  sample?: boolean;
  explanation?: string;
}

export interface SeedProblem {
  slug: string;
  title: string;
  difficulty: Difficulty;
  topics: string[];
  description: string;
  inputFormat: string;
  outputFormat: string;
  constraints: string;
  executionMode: ExecutionMode;
  functionMetadata: FunctionMetadata;
  starterCode: Record<Language, string>;
  baselineHints?: string[];
  cases: SeedCase[];
  /** Reference solution used ONLY by tests, to prove every expected output is correct. */
  reference: (input: string) => string;
}

export const SEED_TOPICS: { name: string; slug: string }[] = [
  { name: "Arrays", slug: "arrays" },
  { name: "Strings", slug: "strings" },
  { name: "Hash Tables", slug: "hash-tables" },
  { name: "Stacks", slug: "stacks" },
  { name: "Binary Search", slug: "binary-search" },
  { name: "Dynamic Programming", slug: "dynamic-programming" },
  { name: "Graphs", slug: "graphs" },
  { name: "Two Pointers", slug: "two-pointers" },
  { name: "Sliding Window", slug: "sliding-window" },
  { name: "Intervals", slug: "intervals" },
  { name: "Matrix", slug: "matrix" },
];

export const SEED_PROBLEMS: SeedProblem[] = [
  {
    slug: "two-sum",
    title: "Two Sum",
    difficulty: "EASY",
    topics: ["arrays", "hash-tables"],
    description:
      "Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target. Exactly one valid pair exists, and you may not use the same element twice.",
    inputFormat: "nums: integer array, target: integer.",
    outputFormat: "Two 0-based indices [i, j] with i < j.",
    constraints:
      "2 <= nums.length <= 100000. Values fit in a 32-bit signed integer. Exactly one valid pair.",
    executionMode: "FUNCTION",
    functionMetadata: {
      functionName: "twoSum",
      className: "Solution",
      returnType: "int[]",
      parameters: [
        { name: "nums", type: "int[]" },
        { name: "target", type: "int" },
      ],
    },
    baselineHints: [
      "Think about what value you need to pair with each element x so their sum equals target, and how you can check whether you have already seen that complement in O(1) time.",
      "Scan the array once while storing previously seen values and their indices in a hash map. At each index j, check if target - nums[j] is already in the map before inserting nums[j]. This achieves O(n) time and O(n) space.",
    ],
    starterCode: {
      JAVA: `class Solution {
    public int[] twoSum(int[] nums, int target) {

        // Write your solution here

    }
}
`,
      CPP: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {

    }
};
`,
      PYTHON: `class Solution:
    def twoSum(self, nums: list[int], target: int) -> list[int]:

        pass
`,
      JAVASCRIPT: `var twoSum = function(nums, target) {

};
`,
      C: `int* twoSum(int* nums, int numsSize, int target, int* returnSize) {

}
`,
    },
    cases: [
      {
        input: JSON.stringify({ nums: [2, 7, 11, 15], target: 9 }),
        expected: "[0,1]",
        sample: true,
        explanation: "nums[0] + nums[1] == 9, so return [0, 1].",
      },
      {
        input: JSON.stringify({ nums: [3, 2, 4], target: 6 }),
        expected: "[1,2]",
        sample: true,
        explanation: "nums[1] + nums[2] == 6, so return [1, 2].",
      },
      { input: JSON.stringify({ nums: [3, 3], target: 6 }), expected: "[0,1]" },
      { input: JSON.stringify({ nums: [5, 0, 4, -1, -2], target: -3 }), expected: "[3,4]" },
      { input: JSON.stringify({ nums: [1, 5, 9, 14, 12, 3], target: 26 }), expected: "[3,4]" },
    ],
    reference: (input) => {
      const { nums, target } = JSON.parse(input) as { nums: number[]; target: number };
      const seen = new Map<number, number>();
      for (let j = 0; j < nums.length; j++) {
        const i = seen.get(target - (nums[j] as number));
        if (i !== undefined) return JSON.stringify([i, j]);
        seen.set(nums[j] as number, j);
      }
      return "[]";
    },
  },
  {
    slug: "valid-parentheses",
    title: "Valid Parentheses",
    difficulty: "EASY",
    topics: ["stacks", "strings"],
    description:
      "Given a string s containing just the characters '(', ')', '{', '}', '[' and ']', determine if the input string is valid. An input string is valid if open brackets are closed by the same type of brackets in the correct order.",
    inputFormat: "s: string containing bracket characters.",
    outputFormat: "true if valid, otherwise false.",
    constraints: "1 <= s.length <= 100000.",
    executionMode: "FUNCTION",
    functionMetadata: {
      functionName: "isValid",
      className: "Solution",
      returnType: "boolean",
      parameters: [{ name: "s", type: "string" }],
    },
    baselineHints: [
      "Whenever you encounter a closing bracket, it must match the most recently opened unmatched bracket—this Last-In, First-Out (LIFO) property points directly to a classic linear data structure.",
      "Push every opening bracket onto a stack. When you see a closing bracket, verify the stack is non-empty and its top matches the opening pair, then pop. Finally, ensure the stack is empty. Target complexity: O(n) time, O(n) space.",
    ],
    starterCode: {
      JAVA: `class Solution {
    public boolean isValid(String s) {

        // Write your solution here

    }
}
`,
      CPP: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    bool isValid(string s) {

    }
};
`,
      PYTHON: `class Solution:
    def isValid(self, s: str) -> bool:

        pass
`,
      JAVASCRIPT: `var isValid = function(s) {

};
`,
      C: `bool isValid(char* s) {

}
`,
    },
    cases: [
      { input: JSON.stringify({ s: "()[]{}" }), expected: "true", sample: true },
      {
        input: JSON.stringify({ s: "(]" }),
        expected: "false",
        sample: true,
        explanation: "'(' is closed by ']'.",
      },
      { input: JSON.stringify({ s: "{[()]}" }), expected: "true" },
      { input: JSON.stringify({ s: "([)]" }), expected: "false" },
      { input: JSON.stringify({ s: "((" }), expected: "false" },
      { input: JSON.stringify({ s: ")" }), expected: "false" },
    ],
    reference: (input) => {
      const { s } = JSON.parse(input) as { s: string };
      const pairs: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
      const stack: string[] = [];
      for (const ch of s) {
        if (ch in pairs) {
          if (stack.pop() !== pairs[ch]) return "false";
        } else {
          stack.push(ch);
        }
      }
      return stack.length === 0 ? "true" : "false";
    },
  },
  {
    slug: "reverse-words",
    title: "Reverse Words",
    difficulty: "EASY",
    topics: ["strings", "two-pointers"],
    description:
      "Given an input string s of words separated by single spaces, reverse the order of the words while keeping the characters inside each word in the same order.",
    inputFormat: "s: string of words separated by single spaces.",
    outputFormat: "String with words in reverse order separated by single spaces.",
    constraints: "1 <= number of words <= 1000. Each word has at most 50 characters.",
    executionMode: "FUNCTION",
    functionMetadata: {
      functionName: "reverseWords",
      className: "Solution",
      returnType: "string",
      parameters: [{ name: "s", type: "string" }],
    },
    baselineHints: [
      "Notice that characters inside each word keep their original order—only the sequence of words is reversed. Splitting or scanning word boundaries lets you treat each word as an atomic unit.",
      "Trim surrounding whitespace, extract the words separated by spaces, reverse the list of words (or walk backward from the end), and join them with a single space. Target complexity: O(n) time and O(n) space.",
    ],
    starterCode: {
      JAVA: `class Solution {
    public String reverseWords(String s) {

        // Write your solution here

    }
}
`,
      CPP: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    string reverseWords(string s) {

    }
};
`,
      PYTHON: `class Solution:
    def reverseWords(self, s: str) -> str:

        pass
`,
      JAVASCRIPT: `var reverseWords = function(s) {

};
`,
      C: `char* reverseWords(char* s) {

}
`,
    },
    cases: [
      {
        input: JSON.stringify({ s: "the sky is blue" }),
        expected: "blue is sky the",
        sample: true,
      },
      { input: JSON.stringify({ s: "hello" }), expected: "hello", sample: true },
      { input: JSON.stringify({ s: "a b c d e" }), expected: "e d c b a" },
      { input: JSON.stringify({ s: "CodeMentor AI rocks" }), expected: "rocks AI CodeMentor" },
      { input: JSON.stringify({ s: "I love coding" }), expected: "coding love I" },
    ],
    reference: (input) => {
      const { s } = JSON.parse(input) as { s: string };
      return s.trim().split(/\s+/).reverse().join(" ");
    },
  },
  {
    slug: "maximum-subarray",
    title: "Maximum Subarray",
    difficulty: "MEDIUM",
    topics: ["arrays", "dynamic-programming"],
    description:
      "Given an integer array nums, find the contiguous subarray (containing at least one number) which has the largest sum and return its sum.",
    inputFormat: "nums: integer array.",
    outputFormat: "The largest possible subarray sum.",
    constraints: "1 <= nums.length <= 100000. -10000 <= nums[i] <= 10000.",
    executionMode: "FUNCTION",
    functionMetadata: {
      functionName: "maxSubArray",
      className: "Solution",
      returnType: "int",
      parameters: [{ name: "nums", type: "int[]" }],
    },
    baselineHints: [
      "As you scan left to right, ask whether extending the previous subarray into the current element is better than starting a brand-new subarray at the current element.",
      "Use Kadane's algorithm: maintain the maximum subarray sum ending at the current index (`cur = max(x, cur + x)`) and update a global `best = max(best, cur)` initialized to `nums[0]`. This runs in O(n) time and O(1) extra space.",
    ],
    starterCode: {
      JAVA: `class Solution {
    public int maxSubArray(int[] nums) {

        // Write your solution here

    }
}
`,
      CPP: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    int maxSubArray(vector<int>& nums) {

    }
};
`,
      PYTHON: `class Solution:
    def maxSubArray(self, nums: list[int]) -> int:

        pass
`,
      JAVASCRIPT: `var maxSubArray = function(nums) {

};
`,
      C: `int maxSubArray(int* nums, int numsSize) {

}
`,
    },
    cases: [
      {
        input: JSON.stringify({ nums: [-2, 1, -3, 4, -1, 2, 1, -5, 4] }),
        expected: "6",
        sample: true,
        explanation: "The subarray [4, -1, 2, 1] has the largest sum 6.",
      },
      { input: JSON.stringify({ nums: [5, 4, -1, 7, 8] }), expected: "23", sample: true },
      { input: JSON.stringify({ nums: [1] }), expected: "1" },
      { input: JSON.stringify({ nums: [-3, -1, -2] }), expected: "-1" },
      { input: JSON.stringify({ nums: [-2, -3, 4, -1, -2, 1, 5] }), expected: "7" },
      { input: JSON.stringify({ nums: [0, 0, 0, 0] }), expected: "0" },
    ],
    reference: (input) => {
      const { nums } = JSON.parse(input) as { nums: number[] };
      let best = nums[0] as number;
      let cur = nums[0] as number;
      for (let i = 1; i < nums.length; i++) {
        cur = Math.max(nums[i] as number, cur + (nums[i] as number));
        best = Math.max(best, cur);
      }
      return String(best);
    },
  },
  {
    slug: "binary-search",
    title: "Binary Search",
    difficulty: "EASY",
    topics: ["binary-search", "arrays"],
    description:
      "Given an array of integers nums which is sorted in ascending order, and an integer target, write a function to search target in nums. If target exists, then return its index. Otherwise, return -1. You must write an algorithm with O(log n) runtime complexity.",
    inputFormat: "nums: sorted integer array in ascending order, target: integer.",
    outputFormat: "Return the 0-based index of target, or -1.",
    constraints:
      "0 <= nums.length <= 100000. All values in nums are unique. -10^9 <= nums[i], target <= 10^9.",
    executionMode: "FUNCTION",
    functionMetadata: {
      functionName: "search",
      className: "Solution",
      returnType: "int",
      parameters: [
        { name: "nums", type: "int[]" },
        { name: "target", type: "int" },
      ],
    },
    baselineHints: [
      "The array is already sorted in ascending order—comparing the middle element against target lets you discard half of the remaining candidates in a single step.",
      "Use Binary Search with `lo = 0` and `hi = nums.length - 1`. While `lo <= hi`, check `mid = lo + (hi - lo) / 2`: return `mid` if equal, move `lo = mid + 1` if `nums[mid] < target`, or `hi = mid - 1` otherwise. Target complexity: O(log n) time, O(1) space.",
    ],
    starterCode: {
      JAVA: `class Solution {
    public int search(int[] nums, int target) {

        // Write your solution here

    }
}
`,
      CPP: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    int search(vector<int>& nums, int target) {

    }
};
`,
      PYTHON: `class Solution:
    def search(self, nums: list[int], target: int) -> int:

        pass
`,
      JAVASCRIPT: `var search = function(nums, target) {

};
`,
      C: `int search(int* nums, int numsSize, int target) {

}
`,
    },
    cases: [
      {
        input: JSON.stringify({ nums: [-1, 0, 3, 5, 9, 12], target: 9 }),
        expected: "4",
        sample: true,
        explanation: "9 exists in nums and its index is 4.",
      },
      {
        input: JSON.stringify({ nums: [-1, 0, 3, 5, 9, 12], target: 2 }),
        expected: "-1",
        sample: true,
        explanation: "2 does not exist in nums so return -1.",
      },
      { input: JSON.stringify({ nums: [5], target: 5 }), expected: "0" },
      { input: JSON.stringify({ nums: [5], target: -5 }), expected: "-1" },
      { input: JSON.stringify({ nums: [1, 2, 3, 4, 5], target: 1 }), expected: "0" },
      { input: JSON.stringify({ nums: [1, 2, 3, 4, 5], target: 5 }), expected: "4" },
      {
        input: JSON.stringify({ nums: [-100, -50, -10, -3, 0, 4, 19], target: -50 }),
        expected: "1",
      },
      {
        input: JSON.stringify({ nums: [-1000000000, 0, 1000000000], target: 1000000000 }),
        expected: "2",
      },
      { input: JSON.stringify({ nums: [], target: 0 }), expected: "-1" },
      { input: JSON.stringify({ nums: [1, 3, 5, 8], target: 7 }), expected: "-1" },
    ],
    reference: (input) => {
      const { nums: a, target } = JSON.parse(input) as { nums: number[]; target: number };
      let lo = 0;
      let hi = a.length - 1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (a[mid] === target) return String(mid);
        if ((a[mid] as number) < target) lo = mid + 1;
        else hi = mid - 1;
      }
      return "-1";
    },
  },
  {
    slug: "climbing-stairs",
    title: "Climbing Stairs",
    difficulty: "EASY",
    topics: ["dynamic-programming"],
    description:
      "You are climbing a staircase. It takes n steps to reach the top. Each time you can either climb 1 or 2 steps. In how many distinct ways can you climb to the top?",
    inputFormat: "n: positive integer.",
    outputFormat: "Number of distinct ways to reach the top.",
    constraints: "1 <= n <= 45.",
    executionMode: "FUNCTION",
    functionMetadata: {
      functionName: "climbStairs",
      className: "Solution",
      returnType: "int",
      parameters: [{ name: "n", type: "int" }],
    },
    baselineHints: [
      "To land on step `i`, your final move had to come from either step `i - 1` (1 step) or step `i - 2` (2 steps). Look for overlapping subproblems.",
      "The number of ways satisfies `ways(i) = ways(i - 1) + ways(i - 2)` with base cases `ways(1) = 1` and `ways(2) = 2`. Compute it bottom-up using two rolling variables in O(n) time and O(1) space.",
    ],
    starterCode: {
      JAVA: `class Solution {
    public int climbStairs(int n) {

        // Write your solution here

    }
}
`,
      CPP: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    int climbStairs(int n) {

    }
};
`,
      PYTHON: `class Solution:
    def climbStairs(self, n: int) -> int:

        pass
`,
      JAVASCRIPT: `var climbStairs = function(n) {

};
`,
      C: `int climbStairs(int n) {

}
`,
    },
    cases: [
      {
        input: JSON.stringify({ n: 2 }),
        expected: "2",
        sample: true,
        explanation: "1+1 or 2",
      },
      {
        input: JSON.stringify({ n: 3 }),
        expected: "3",
        sample: true,
        explanation: "1+1+1, 1+2, 2+1",
      },
      { input: JSON.stringify({ n: 1 }), expected: "1" },
      { input: JSON.stringify({ n: 5 }), expected: "8" },
      { input: JSON.stringify({ n: 10 }), expected: "89" },
      { input: JSON.stringify({ n: 30 }), expected: "1346269" },
      { input: JSON.stringify({ n: 45 }), expected: "1836311903" },
    ],
    reference: (input) => {
      const { n } = JSON.parse(input) as { n: number };
      let a = 1;
      let b = 1;
      for (let i = 2; i <= n; i++) [a, b] = [b, a + b];
      return String(b);
    },
  },
  {
    slug: "longest-common-subsequence",
    title: "Longest Common Subsequence",
    difficulty: "MEDIUM",
    topics: ["strings", "dynamic-programming"],
    description:
      "Given two strings text1 and text2, return the length of their longest common subsequence. A subsequence of a string is a new string generated from the original string with some characters (can be none) deleted without changing the relative order of the remaining characters.",
    inputFormat: "text1: string, text2: string.",
    outputFormat: "Length of the longest common subsequence.",
    constraints: "1 <= text1.length, text2.length <= 1000.",
    executionMode: "FUNCTION",
    functionMetadata: {
      functionName: "longestCommonSubsequence",
      className: "Solution",
      returnType: "int",
      parameters: [
        { name: "text1", type: "string" },
        { name: "text2", type: "string" },
      ],
    },
    baselineHints: [
      "Compare prefixes `text1[0..i]` and `text2[0..j]`: if the last two characters match, they extend the LCS of the shorter prefixes; if not, you can drop a character from either string.",
      "Use 2D Dynamic Programming where `dp[i][j]` is the LCS length of `text1[0..i-1]` and `text2[0..j-1]`. Transition: `1 + dp[i-1][j-1]` when characters match, else `max(dp[i-1][j], dp[i][j-1])`. Target complexity: O(m * n) time, O(m * n) (or O(min(m, n))) space.",
    ],
    starterCode: {
      JAVA: `class Solution {
    public int longestCommonSubsequence(String text1, String text2) {

        // Write your solution here

    }
}
`,
      CPP: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    int longestCommonSubsequence(string text1, string text2) {

    }
};
`,
      PYTHON: `class Solution:
    def longestCommonSubsequence(self, text1: str, text2: str) -> int:

        pass
`,
      JAVASCRIPT: `var longestCommonSubsequence = function(text1, text2) {

};
`,
      C: `int longestCommonSubsequence(char* text1, char* text2) {

}
`,
    },
    cases: [
      {
        input: JSON.stringify({ text1: "abcde", text2: "ace" }),
        expected: "3",
        sample: true,
        explanation: "The longest common subsequence is 'ace' of length 3.",
      },
      { input: JSON.stringify({ text1: "abc", text2: "abc" }), expected: "3", sample: true },
      { input: JSON.stringify({ text1: "abc", text2: "def" }), expected: "0" },
      { input: JSON.stringify({ text1: "AGGTAB", text2: "GXTXAYB" }), expected: "4" },
      { input: JSON.stringify({ text1: "aaaa", text2: "aa" }), expected: "2" },
      { input: JSON.stringify({ text1: "abcbdab", text2: "bdcaba" }), expected: "4" },
    ],
    reference: (input) => {
      const { text1: a, text2: b } = JSON.parse(input) as { text1: string; text2: string };
      const dp = Array.from({ length: a.length + 1 }, () =>
        new Array<number>(b.length + 1).fill(0),
      );
      for (let i = 1; i <= a.length; i++) {
        for (let j = 1; j <= b.length; j++) {
          dp[i]![j] =
            a[i - 1] === b[j - 1]
              ? (dp[i - 1]![j - 1] as number) + 1
              : Math.max(dp[i - 1]![j] as number, dp[i]![j - 1] as number);
        }
      }
      return String(dp[a.length]![b.length]);
    },
  },
  {
    slug: "number-of-islands",
    title: "Number of Islands",
    difficulty: "MEDIUM",
    topics: ["graphs", "arrays"],
    description:
      'Given an m x n 2D grid of "1"s (land) and "0"s (water), return the number of islands. An island is surrounded by water and is formed by connecting adjacent lands horizontally or vertically.',
    inputFormat: 'grid: 2D array of "1" and "0" strings.',
    outputFormat: "The number of islands.",
    constraints: "1 <= grid.length, grid[i].length <= 300.",
    executionMode: "FUNCTION",
    functionMetadata: {
      functionName: "numIslands",
      className: "Solution",
      returnType: "int",
      parameters: [{ name: "grid", type: "string[][]" }],
    },
    baselineHints: [
      "Think of each cell `'1'` as a node in an implicit graph connected to its 4-directional neighbors. Counting islands is equivalent to counting connected components.",
      "Iterate over every cell; whenever you find an unvisited `'1'`, increment the island counter and launch a DFS or BFS (marking visited land as `'0'`) to flood-fill the entire island. Target complexity: O(R * C) time.",
    ],
    starterCode: {
      JAVA: `class Solution {
    public int numIslands(String[][] grid) {

        // Write your solution here

    }
}
`,
      CPP: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    int numIslands(vector<vector<string>>& grid) {

    }
};
`,
      PYTHON: `class Solution:
    def numIslands(self, grid: list[list[str]]) -> int:

        pass
`,
      JAVASCRIPT: `var numIslands = function(grid) {

};
`,
      C: `int numIslands(char*** grid, int gridSize, int* gridColSize) {

}
`,
    },
    cases: [
      {
        input: JSON.stringify({
          grid: [
            ["1", "1", "1", "1", "0"],
            ["1", "1", "0", "1", "0"],
            ["1", "1", "0", "0", "0"],
            ["0", "0", "0", "0", "0"],
          ],
        }),
        expected: "1",
        sample: true,
      },
      {
        input: JSON.stringify({
          grid: [
            ["1", "1", "0", "0", "0"],
            ["1", "1", "0", "0", "0"],
            ["0", "0", "1", "0", "0"],
            ["0", "0", "0", "1", "1"],
          ],
        }),
        expected: "3",
        sample: true,
      },
      { input: JSON.stringify({ grid: [["1"]] }), expected: "1" },
      { input: JSON.stringify({ grid: [["0"]] }), expected: "0" },
      {
        input: JSON.stringify({
          grid: [
            ["1", "0", "1"],
            ["0", "1", "0"],
            ["1", "0", "1"],
          ],
        }),
        expected: "5",
      },
      {
        input: JSON.stringify({
          grid: [
            ["1", "1", "1", "1"],
            ["1", "1", "1", "1"],
          ],
        }),
        expected: "1",
      },
    ],
    reference: (input) => {
      const { grid } = JSON.parse(input) as { grid: string[][] };
      const r = grid.length;
      const c = grid[0]?.length ?? 0;
      const copy = grid.map((row) => [...row]);
      let count = 0;
      const stack: [number, number][] = [];
      for (let i = 0; i < r; i++) {
        for (let j = 0; j < c; j++) {
          if (copy[i]![j] !== "1") continue;
          count++;
          copy[i]![j] = "0";
          stack.push([i, j]);
          while (stack.length) {
            const [x, y] = stack.pop() as [number, number];
            for (const [dx, dy] of [
              [1, 0],
              [-1, 0],
              [0, 1],
              [0, -1],
            ] as const) {
              if (copy[x + dx]?.[y + dy] === "1") {
                copy[x + dx]![y + dy] = "0";
                stack.push([x + dx, y + dy]);
              }
            }
          }
        }
      }
      return String(count);
    },
  },
  {
    slug: "coin-change",
    title: "Coin Change",
    difficulty: "MEDIUM",
    topics: ["dynamic-programming"],
    description:
      "You are given an integer array coins representing coins of different denominations and an integer amount representing a total amount of money. Return the fewest number of coins that you need to make up that amount, or -1 if that amount cannot be made up by any combination.",
    inputFormat: "coins: integer array of denominations, amount: integer.",
    outputFormat: "Minimum number of coins needed, or -1.",
    constraints: "1 <= coins.length <= 12. 1 <= coins[i] <= 10000. 0 <= amount <= 10000.",
    executionMode: "FUNCTION",
    functionMetadata: {
      functionName: "coinChange",
      className: "Solution",
      returnType: "int",
      parameters: [
        { name: "coins", type: "int[]" },
        { name: "amount", type: "int" },
      ],
    },
    baselineHints: [
      "Greedy largest-coin-first fails on inputs like coins `[1, 3, 4]` and amount `6`. Instead, express the minimum coins for amount `a` in terms of smaller amounts `a - coin`.",
      "Use 1D bottom-up Dynamic Programming: initialize `dp[0] = 0` and `dp[1..amount] = Infinity`. For each `a` from `1` to `amount` and each `coin <= a`, set `dp[a] = min(dp[a], 1 + dp[a - coin])`. Target complexity: O(amount * coins.length) time, O(amount) space.",
    ],
    starterCode: {
      JAVA: `class Solution {
    public int coinChange(int[] coins, int amount) {

        // Write your solution here

    }
}
`,
      CPP: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    int coinChange(vector<int>& coins, int amount) {

    }
};
`,
      PYTHON: `class Solution:
    def coinChange(self, coins: list[int], amount: int) -> int:

        pass
`,
      JAVASCRIPT: `var coinChange = function(coins, amount) {

};
`,
      C: `int coinChange(int* coins, int coinsSize, int amount) {

}
`,
    },
    cases: [
      {
        input: JSON.stringify({ coins: [1, 2, 5], amount: 11 }),
        expected: "3",
        sample: true,
        explanation: "11 = 5 + 5 + 1",
      },
      { input: JSON.stringify({ coins: [2], amount: 3 }), expected: "-1", sample: true },
      { input: JSON.stringify({ coins: [1], amount: 0 }), expected: "0" },
      { input: JSON.stringify({ coins: [1, 3, 4], amount: 6 }), expected: "2" },
      { input: JSON.stringify({ coins: [2, 4], amount: 7 }), expected: "-1" },
      { input: JSON.stringify({ coins: [1, 5, 10, 25], amount: 27 }), expected: "3" },
    ],
    reference: (input) => {
      const { coins, amount } = JSON.parse(input) as { coins: number[]; amount: number };
      const dp = new Array<number>(amount + 1).fill(Infinity);
      dp[0] = 0;
      for (let a = 1; a <= amount; a++) {
        for (const c of coins) {
          if (c <= a) dp[a] = Math.min(dp[a] as number, (dp[a - c] as number) + 1);
        }
      }
      return String(Number.isFinite(dp[amount]) ? dp[amount] : -1);
    },
  },
  {
    slug: "trapping-rain-water",
    title: "Trapping Rain Water",
    difficulty: "HARD",
    topics: ["arrays", "two-pointers"],
    description:
      "Given n non-negative integers representing an elevation map where the width of each bar is 1, compute how much water it can trap after raining.",
    inputFormat: "height: integer array of non-negative bar heights.",
    outputFormat: "Total units of trapped water.",
    constraints: "1 <= height.length <= 100000. 0 <= height[i] <= 100000.",
    executionMode: "FUNCTION",
    functionMetadata: {
      functionName: "trap",
      className: "Solution",
      returnType: "int",
      parameters: [{ name: "height", type: "int[]" }],
    },
    baselineHints: [
      "Water trapped above bar `i` is limited by the shorter of the tallest bar to its left and the tallest bar to its right: `min(leftMax[i], rightMax[i]) - height[i]`.",
      "Use Two Pointers (`l = 0`, `r = n - 1`) tracking `leftMax` and `rightMax`. Always advance the pointer on the smaller side (`height[l] < height[r]`), because its water level is already bounded by that smaller maximum. Target complexity: O(n) time, O(1) space.",
    ],
    starterCode: {
      JAVA: `class Solution {
    public int trap(int[] height) {

        // Write your solution here

    }
}
`,
      CPP: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    int trap(vector<int>& height) {

    }
};
`,
      PYTHON: `class Solution:
    def trap(self, height: list[int]) -> int:

        pass
`,
      JAVASCRIPT: `var trap = function(height) {

};
`,
      C: `int trap(int* height, int heightSize) {

}
`,
    },
    cases: [
      {
        input: JSON.stringify({ height: [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1] }),
        expected: "6",
        sample: true,
      },
      {
        input: JSON.stringify({ height: [4, 2, 0, 3, 2, 5] }),
        expected: "9",
        sample: true,
      },
      { input: JSON.stringify({ height: [5] }), expected: "0" },
      { input: JSON.stringify({ height: [3, 0, 3] }), expected: "3" },
      { input: JSON.stringify({ height: [1, 2, 3, 4, 5] }), expected: "0" },
      { input: JSON.stringify({ height: [5, 4, 3, 2, 1] }), expected: "0" },
      { input: JSON.stringify({ height: [2, 0, 2, 0] }), expected: "2" },
    ],
    reference: (input) => {
      const { height: h } = JSON.parse(input) as { height: number[] };
      let l = 0;
      let r = h.length - 1;
      let leftMax = 0;
      let rightMax = 0;
      let water = 0;
      while (l < r) {
        if ((h[l] as number) < (h[r] as number)) {
          leftMax = Math.max(leftMax, h[l] as number);
          water += leftMax - (h[l] as number);
          l++;
        } else {
          rightMax = Math.max(rightMax, h[r] as number);
          water += rightMax - (h[r] as number);
          r--;
        }
      }
      return String(water);
    },
  },
  ...EASY_PROBLEMS,
  ...MEDIUM_PROBLEMS,
  ...HARD_PROBLEMS,
];
