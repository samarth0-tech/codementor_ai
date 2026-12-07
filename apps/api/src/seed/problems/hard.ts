import type { SeedProblem } from "../problems.js";

export const HARD_PROBLEMS: SeedProblem[] = [
  {
    slug: "minimum-window-substring",
    title: "Minimum Window Substring",
    difficulty: "HARD",
    topics: ["strings", "sliding-window", "hash-tables"],
    description:
      'Given two strings s and t, return the minimum window substring of s such that every character in t (including duplicates) is included in the window. If no such substring exists, return the empty string "".',
    inputFormat: "s: source string, t: target character string.",
    outputFormat: 'Shortest substring of s containing all characters of t, or "".',
    constraints: "1 <= s.length, t.length <= 10^5, uppercase and lowercase English letters.",
    executionMode: "FUNCTION",
    functionMetadata: {
      functionName: "minWindow",
      className: "Solution",
      returnType: "string",
      parameters: [
        { name: "s", type: "string" },
        { name: "t", type: "string" },
      ],
    },
    baselineHints: [
      "Expand a right pointer until the window satisfies all required character frequencies of t, then shrink the left pointer as much as possible while keeping it valid.",
      "Track need counts and a `formed` counter of characters meeting their target frequency. When formed == required, record the minimum window and advance left. Complexity: O(|s| + |t|) time.",
    ],
    starterCode: {
      JAVA: `class Solution {
    public String minWindow(String s, String t) {

        // Write your solution here

    }
}
`,
      CPP: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    string minWindow(string s, string t) {

    }
};
`,
      PYTHON: `class Solution:
    def minWindow(self, s: str, t: str) -> str:

        pass
`,
      JAVASCRIPT: `var minWindow = function(s, t) {

};
`,
      C: `char* minWindow(char* s, char* t) {

}
`,
    },
    cases: [
      {
        input: JSON.stringify({ s: "ADOBECODEBANC", t: "ABC" }),
        expected: "BANC",
        sample: true,
        explanation: 'The shortest substring containing A, B, and C is "BANC".',
      },
      {
        input: JSON.stringify({ s: "a", t: "a" }),
        expected: "a",
        sample: true,
        explanation: "The entire string is the minimum window.",
      },
      { input: JSON.stringify({ s: "a", t: "aa" }), expected: "" },
      { input: JSON.stringify({ s: "ab", t: "b" }), expected: "b" },
      { input: JSON.stringify({ s: "aaflslflsldkalskaaa", t: "aaa" }), expected: "aaa" },
    ],
    reference: (input) => {
      const { s, t } = JSON.parse(input) as { s: string; t: string };
      if (t.length > s.length) return "";
      const need = new Map<string, number>();
      for (const ch of t) need.set(ch, (need.get(ch) ?? 0) + 1);
      const have = new Map<string, number>();
      let formed = 0;
      const required = need.size;
      let bestLen = Infinity;
      let bestL = 0;
      let l = 0;
      for (let r = 0; r < s.length; r++) {
        const ch = s[r]!;
        have.set(ch, (have.get(ch) ?? 0) + 1);
        if (need.has(ch) && have.get(ch) === need.get(ch)) formed++;
        while (l <= r && formed === required) {
          if (r - l + 1 < bestLen) {
            bestLen = r - l + 1;
            bestL = l;
          }
          const leftCh = s[l]!;
          have.set(leftCh, have.get(leftCh)! - 1);
          if (need.has(leftCh) && have.get(leftCh)! < need.get(leftCh)!) formed--;
          l++;
        }
      }
      return bestLen === Infinity ? "" : s.slice(bestL, bestL + bestLen);
    },
  },

  {
    slug: "edit-distance",
    title: "Edit Distance",
    difficulty: "HARD",
    topics: ["strings", "dynamic-programming"],
    description:
      "Given two strings word1 and word2, return the minimum number of operations (insert a character, delete a character, or replace a character) required to convert word1 to word2.",
    inputFormat: "word1: string, word2: string.",
    outputFormat: "Minimum number of edit operations as an integer.",
    constraints: "0 <= word1.length, word2.length <= 500, lowercase English letters.",
    executionMode: "FUNCTION",
    functionMetadata: {
      functionName: "minDistance",
      className: "Solution",
      returnType: "int",
      parameters: [
        { name: "word1", type: "string" },
        { name: "word2", type: "string" },
      ],
    },
    baselineHints: [
      "Define dp[i][j] as the minimum edit distance between prefixes word1[0..i) and word2[0..j).",
      "If word1[i-1] == word2[j-1], dp[i][j] = dp[i-1][j-1]; otherwise 1 + min(dp[i-1][j], dp[i][j-1], dp[i-1][j-1]) for delete, insert, replace. Complexity: O(m * n).",
    ],
    starterCode: {
      JAVA: `class Solution {
    public int minDistance(String word1, String word2) {

        // Write your solution here

    }
}
`,
      CPP: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    int minDistance(string word1, string word2) {

    }
};
`,
      PYTHON: `class Solution:
    def minDistance(self, word1: str, word2: str) -> int:

        pass
`,
      JAVASCRIPT: `var minDistance = function(word1, word2) {

};
`,
      C: `int minDistance(char* word1, char* word2) {

}
`,
    },
    cases: [
      {
        input: JSON.stringify({ word1: "horse", word2: "ros" }),
        expected: "3",
        sample: true,
        explanation: "horse -> rorse -> rose -> ros (3 operations).",
      },
      {
        input: JSON.stringify({ word1: "intention", word2: "execution" }),
        expected: "5",
        sample: true,
        explanation: "Minimum edit distance is 5.",
      },
      { input: JSON.stringify({ word1: "", word2: "abc" }), expected: "3" },
      { input: JSON.stringify({ word1: "abc", word2: "abc" }), expected: "0" },
      { input: JSON.stringify({ word1: "a", word2: "b" }), expected: "1" },
    ],
    reference: (input) => {
      const { word1, word2 } = JSON.parse(input) as { word1: string; word2: string };
      const m = word1.length;
      const n = word2.length;
      let prev = Array.from({ length: n + 1 }, (_, j) => j);
      for (let i = 1; i <= m; i++) {
        const cur = new Array<number>(n + 1).fill(0);
        cur[0] = i;
        for (let j = 1; j <= n; j++) {
          cur[j] =
            word1[i - 1] === word2[j - 1]
              ? prev[j - 1]!
              : 1 + Math.min(prev[j]!, cur[j - 1]!, prev[j - 1]!);
        }
        prev = cur;
      }
      return String(prev[n]!);
    },
  },

  {
    slug: "longest-increasing-path-in-a-matrix",
    title: "Longest Increasing Path in a Matrix",
    difficulty: "HARD",
    topics: ["graphs", "dynamic-programming", "matrix"],
    description:
      "Given an m x n integers matrix, return the length of the longest strictly increasing path in matrix. From each cell, you can move in four directions (up, down, left, right).",
    inputFormat: "matrix: 2D integer matrix.",
    outputFormat: "Length of the longest strictly increasing path as an integer.",
    constraints: "1 <= m, n <= 200, 0 <= matrix[i][j] <= 2^31 - 1.",
    executionMode: "FUNCTION",
    functionMetadata: {
      functionName: "longestIncreasingPath",
      className: "Solution",
      returnType: "int",
      parameters: [{ name: "matrix", type: "int[][]" }],
    },
    baselineHints: [
      "Because paths must be strictly increasing, there can never be cycles — the grid edges form a Directed Acyclic Graph (DAG).",
      "Run DFS with memoization memo[r][c] storing the longest increasing path starting at (r, c), exploring only 4-neighbors with strictly greater values. Complexity: O(m * n) time and space.",
    ],
    starterCode: {
      JAVA: `class Solution {
    public int longestIncreasingPath(int[][] matrix) {

        // Write your solution here

    }
}
`,
      CPP: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    int longestIncreasingPath(vector<vector<int>>& matrix) {

    }
};
`,
      PYTHON: `class Solution:
    def longestIncreasingPath(self, matrix: list[list[int]]) -> int:

        pass
`,
      JAVASCRIPT: `var longestIncreasingPath = function(matrix) {

};
`,
      C: `int longestIncreasingPath(int** matrix, int matrixSize, int* matrixColSize) {

}
`,
    },
    cases: [
      {
        input: JSON.stringify({
          matrix: [
            [9, 9, 4],
            [6, 6, 8],
            [2, 1, 1],
          ],
        }),
        expected: "4",
        sample: true,
        explanation: "The longest increasing path is [1, 2, 6, 9] with length 4.",
      },
      {
        input: JSON.stringify({
          matrix: [
            [3, 4, 5],
            [3, 2, 6],
            [2, 2, 1],
          ],
        }),
        expected: "4",
        sample: true,
        explanation: "The longest increasing path is [3, 4, 5, 6] with length 4.",
      },
      { input: JSON.stringify({ matrix: [[1]] }), expected: "1" },
      {
        input: JSON.stringify({
          matrix: [
            [5, 5],
            [5, 5],
          ],
        }),
        expected: "1",
      },
      {
        input: JSON.stringify({
          matrix: [
            [1, 2, 3],
            [6, 5, 4],
            [7, 8, 9],
          ],
        }),
        expected: "9",
      },
    ],
    reference: (input) => {
      const { matrix } = JSON.parse(input) as { matrix: number[][] };
      const rows = matrix.length;
      const cols = matrix[0]!.length;
      const memo = Array.from({ length: rows }, () => new Array<number>(cols).fill(0));
      const dirs = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const;
      const dfs = (r: number, c: number): number => {
        if (memo[r]![c]! !== 0) return memo[r]![c]!;
        let best = 1;
        for (const [dr, dc] of dirs) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nc >= 0 && nr < rows && nc < cols && matrix[nr]![nc]! > matrix[r]![c]!) {
            best = Math.max(best, 1 + dfs(nr, nc));
          }
        }
        memo[r]![c] = best;
        return best;
      };
      let ans = 0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) ans = Math.max(ans, dfs(r, c));
      }
      return String(ans);
    },
  },

  {
    slug: "largest-rectangle-in-histogram",
    title: "Largest Rectangle in Histogram",
    difficulty: "HARD",
    topics: ["arrays", "stacks"],
    description:
      "Given an array of integers heights representing the histogram's bar height where the width of each bar is 1, return the area of the largest rectangle in the histogram.",
    inputFormat: "heights: integer array of bar heights.",
    outputFormat: "Maximum rectangular area as an integer.",
    constraints: "1 <= heights.length <= 10^5, 0 <= heights[i] <= 10^4.",
    executionMode: "FUNCTION",
    functionMetadata: {
      functionName: "largestRectangleArea",
      className: "Solution",
      returnType: "int",
      parameters: [{ name: "heights", type: "int[]" }],
    },
    baselineHints: [
      "For each bar i, the widest rectangle of height heights[i] stretches between the previous smaller bar on the left and the next smaller bar on the right.",
      "Maintain a monotonic increasing stack of indices (append a sentinel 0 at the end). Whenever the current height is less than heights[stack.top], pop h and compute width using the new stack top. Complexity: O(n).",
    ],
    starterCode: {
      JAVA: `import java.util.*;

class Solution {
    public int largestRectangleArea(int[] heights) {

        // Write your solution here

    }
}
`,
      CPP: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    int largestRectangleArea(vector<int>& heights) {

    }
};
`,
      PYTHON: `class Solution:
    def largestRectangleArea(self, heights: list[int]) -> int:

        pass
`,
      JAVASCRIPT: `var largestRectangleArea = function(heights) {

};
`,
      C: `int largestRectangleArea(int* heights, int heightsSize) {

}
`,
    },
    cases: [
      {
        input: JSON.stringify({ heights: [2, 1, 5, 6, 2, 3] }),
        expected: "10",
        sample: true,
        explanation: "Bars of height 5 and 6 (indices 2..3) form a 5 x 2 = 10 rectangle.",
      },
      {
        input: JSON.stringify({ heights: [2, 4] }),
        expected: "4",
        sample: true,
        explanation: "Height 2 across 2 bars = 4, or height 4 across 1 bar = 4.",
      },
      { input: JSON.stringify({ heights: [0] }), expected: "0" },
      { input: JSON.stringify({ heights: [1, 2, 3, 4, 5] }), expected: "9" },
      { input: JSON.stringify({ heights: [5, 4, 3, 2, 1] }), expected: "9" },
    ],
    reference: (input) => {
      const { heights } = JSON.parse(input) as { heights: number[] };
      const stack: number[] = [];
      let best = 0;
      for (let i = 0; i <= heights.length; i++) {
        const cur = i === heights.length ? 0 : heights[i]!;
        while (stack.length > 0 && cur < heights[stack[stack.length - 1]!]!) {
          const h = heights[stack.pop()!]!;
          const w = stack.length === 0 ? i : i - stack[stack.length - 1]! - 1;
          best = Math.max(best, h * w);
        }
        stack.push(i);
      }
      return String(best);
    },
  },

  {
    slug: "median-of-two-sorted-arrays",
    title: "Median of Two Sorted Arrays",
    difficulty: "HARD",
    topics: ["arrays", "binary-search"],
    description:
      "Given two sorted arrays nums1 and nums2 of size m and n respectively, return the median of the two sorted arrays. The overall run time complexity should be O(log(min(m, n))).",
    inputFormat: "nums1: sorted integer array, nums2: sorted integer array.",
    outputFormat: "Floating-point median of the combined sorted elements.",
    constraints: "0 <= m, n <= 1000, 1 <= m + n <= 2000, -10^6 <= nums1[i], nums2[i] <= 10^6.",
    executionMode: "FUNCTION",
    functionMetadata: {
      functionName: "findMedianSortedArrays",
      className: "Solution",
      returnType: "float",
      parameters: [
        { name: "nums1", type: "int[]" },
        { name: "nums2", type: "int[]" },
      ],
    },
    baselineHints: [
      "Binary search on the smaller array to partition both arrays into a combined left half and right half of equal size.",
      "Ensure maxLeft1 <= minRight2 and maxLeft2 <= minRight1 using +/- Infinity sentinels at boundaries. If total length is odd return max(maxLeft1, maxLeft2), else average it with min(minRight1, minRight2). Complexity: O(log(min(m, n))).",
    ],
    starterCode: {
      JAVA: `class Solution {
    public float findMedianSortedArrays(int[] nums1, int[] nums2) {

        // Write your solution here

    }
}
`,
      CPP: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    double findMedianSortedArrays(vector<int>& nums1, vector<int>& nums2) {

    }
};
`,
      PYTHON: `class Solution:
    def findMedianSortedArrays(self, nums1: list[int], nums2: list[int]) -> float:

        pass
`,
      JAVASCRIPT: `var findMedianSortedArrays = function(nums1, nums2) {

};
`,
      C: `float findMedianSortedArrays(int* nums1, int nums1Size, int* nums2, int nums2Size) {

}
`,
    },
    cases: [
      {
        input: JSON.stringify({ nums1: [1, 3], nums2: [2] }),
        expected: "2",
        sample: true,
        explanation: "Merged array [1, 2, 3] has median 2.",
      },
      {
        input: JSON.stringify({ nums1: [1, 2], nums2: [3, 4] }),
        expected: "2.5",
        sample: true,
        explanation: "Merged array [1, 2, 3, 4] has median (2 + 3) / 2 = 2.5.",
      },
      { input: JSON.stringify({ nums1: [], nums2: [1] }), expected: "1" },
      { input: JSON.stringify({ nums1: [0, 0], nums2: [0, 0] }), expected: "0" },
      { input: JSON.stringify({ nums1: [-5, -1, 3], nums2: [-2, 4, 10] }), expected: "1" },
    ],
    reference: (input) => {
      const { nums1, nums2 } = JSON.parse(input) as { nums1: number[]; nums2: number[] };
      const merged = [...nums1, ...nums2].sort((a, b) => a - b);
      const mid = Math.floor(merged.length / 2);
      const val = merged.length % 2 === 1 ? merged[mid]! : (merged[mid - 1]! + merged[mid]!) / 2;
      return String(Object.is(val, -0) ? 0 : val);
    },
  },
];
