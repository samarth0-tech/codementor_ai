import type { SeedProblem } from "../problems.js";

export const MEDIUM_PROBLEMS: SeedProblem[] = [
  {
    slug: "three-sum",
    title: "3Sum",
    difficulty: "MEDIUM",
    topics: ["arrays", "two-pointers"],
    description:
      "Given an integer array nums, return all unique triplets [nums[i], nums[j], nums[k]] such that i != j, i != k, j != k, and nums[i] + nums[j] + nums[k] == 0. Each triplet must be sorted in non-decreasing order, and the returned list of triplets must be sorted lexicographically.",
    inputFormat: "nums: integer array.",
    outputFormat: "Sorted list of unique triplets [a, b, c] summing to 0.",
    constraints: "3 <= nums.length <= 3000, -10^5 <= nums[i] <= 10^5.",
    executionMode: "FUNCTION",
    functionMetadata: {
      functionName: "threeSum",
      className: "Solution",
      returnType: "int[][]",
      parameters: [{ name: "nums", type: "int[]" }],
    },
    baselineHints: [
      "Sorting nums first lets you fix one element nums[i] and solve a sorted Two Sum for -nums[i] on the suffix.",
      "Sort nums ascending. For each i, skip duplicate nums[i] values and run two pointers left = i + 1, right = n - 1, skipping duplicates whenever you record a valid triplet. Complexity: O(n^2) time.",
    ],
    starterCode: {
      JAVA: `import java.util.*;

class Solution {
    public int[][] threeSum(int[] nums) {

        // Write your solution here

    }
}
`,
      CPP: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    vector<vector<int>> threeSum(vector<int>& nums) {

    }
};
`,
      PYTHON: `class Solution:
    def threeSum(self, nums: list[int]) -> list[list[int]]:

        pass
`,
      JAVASCRIPT: `var threeSum = function(nums) {

};
`,
      C: `int** threeSum(int* nums, int numsSize, int* returnSize, int** returnColumnSizes) {

}
`,
    },
    cases: [
      {
        input: JSON.stringify({ nums: [-1, 0, 1, 2, -1, -4] }),
        expected: "[[-1,-1,2],[-1,0,1]]",
        sample: true,
        explanation: "The unique triplets summing to 0 are [-1, -1, 2] and [-1, 0, 1].",
      },
      {
        input: JSON.stringify({ nums: [0, 1, 1] }),
        expected: "[]",
        sample: true,
        explanation: "No three numbers sum to 0.",
      },
      { input: JSON.stringify({ nums: [0, 0, 0, 0] }), expected: "[[0,0,0]]" },
      { input: JSON.stringify({ nums: [-2, 0, 1, 1, 2] }), expected: "[[-2,0,2],[-2,1,1]]" },
      {
        input: JSON.stringify({ nums: [-4, -2, -2, -2, 0, 1, 2, 2, 2, 3, 4] }),
        expected: "[[-4,0,4],[-4,1,3],[-4,2,2],[-2,-2,4],[-2,0,2]]",
      },
    ],
    reference: (input) => {
      const { nums } = JSON.parse(input) as { nums: number[] };
      const a = [...nums].sort((x, y) => x - y);
      const res: number[][] = [];
      for (let i = 0; i < a.length - 2; i++) {
        if (i > 0 && a[i] === a[i - 1]) continue;
        let l = i + 1;
        let r = a.length - 1;
        while (l < r) {
          const sum = a[i]! + a[l]! + a[r]!;
          if (sum === 0) {
            res.push([a[i]!, a[l]!, a[r]!]);
            l++;
            r--;
            while (l < r && a[l] === a[l - 1]) l++;
            while (l < r && a[r] === a[r + 1]) r--;
          } else if (sum < 0) {
            l++;
          } else {
            r--;
          }
        }
      }
      return JSON.stringify(res);
    },
  },

  {
    slug: "product-of-array-except-self",
    title: "Product of Array Except Self",
    difficulty: "MEDIUM",
    topics: ["arrays"],
    description:
      "Given an integer array nums, return an array answer such that answer[i] is equal to the product of all the elements of nums except nums[i]. Solve it in O(n) time without using division.",
    inputFormat: "nums: integer array.",
    outputFormat: "Integer array where each entry is the product of all other elements.",
    constraints:
      "2 <= nums.length <= 10^5, -30 <= nums[i] <= 30. All products fit in 32-bit signed integer.",
    executionMode: "FUNCTION",
    functionMetadata: {
      functionName: "productExceptSelf",
      className: "Solution",
      returnType: "int[]",
      parameters: [{ name: "nums", type: "int[]" }],
    },
    baselineHints: [
      "Think of every answer[i] as (product of elements left of i) * (product of elements right of i).",
      "First pass left-to-right storing prefix products in answer[i]. Second pass right-to-left multiplying by a running suffix product variable. Complexity: O(n) time and O(1) extra space.",
    ],
    starterCode: {
      JAVA: `class Solution {
    public int[] productExceptSelf(int[] nums) {

        // Write your solution here

    }
}
`,
      CPP: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    vector<int> productExceptSelf(vector<int>& nums) {

    }
};
`,
      PYTHON: `class Solution:
    def productExceptSelf(self, nums: list[int]) -> list[int]:

        pass
`,
      JAVASCRIPT: `var productExceptSelf = function(nums) {

};
`,
      C: `int* productExceptSelf(int* nums, int numsSize, int* returnSize) {

}
`,
    },
    cases: [
      {
        input: JSON.stringify({ nums: [1, 2, 3, 4] }),
        expected: "[24,12,8,6]",
        sample: true,
        explanation: "Products excluding each element are [24, 12, 8, 6].",
      },
      {
        input: JSON.stringify({ nums: [-1, 1, 0, -3, 3] }),
        expected: "[0,0,9,0,0]",
        sample: true,
        explanation: "Only index 2 (where 0 sits) has a non-zero product of 9.",
      },
      { input: JSON.stringify({ nums: [0, 0] }), expected: "[0,0]" },
      { input: JSON.stringify({ nums: [5, -2] }), expected: "[-2,5]" },
      { input: JSON.stringify({ nums: [2, 3, 5, 7] }), expected: "[105,70,42,30]" },
    ],
    reference: (input) => {
      const { nums } = JSON.parse(input) as { nums: number[] };
      const out = new Array<number>(nums.length).fill(1);
      let prefix = 1;
      for (let i = 0; i < nums.length; i++) {
        out[i] = prefix;
        prefix *= nums[i]!;
      }
      let suffix = 1;
      for (let i = nums.length - 1; i >= 0; i--) {
        out[i] = (out[i]! * suffix) | 0;
        if (Object.is(out[i], -0)) out[i] = 0;
        suffix *= nums[i]!;
      }
      return JSON.stringify(out);
    },
  },

  {
    slug: "longest-substring-without-repeating-characters",
    title: "Longest Substring Without Repeating Characters",
    difficulty: "MEDIUM",
    topics: ["strings", "sliding-window", "hash-tables"],
    description:
      "Given a string s, find the length of the longest substring without repeating characters.",
    inputFormat: "s: string of ASCII characters.",
    outputFormat: "Integer length of the longest unique-character substring.",
    constraints: "0 <= s.length <= 50000.",
    executionMode: "FUNCTION",
    functionMetadata: {
      functionName: "lengthOfLongestSubstring",
      className: "Solution",
      returnType: "int",
      parameters: [{ name: "s", type: "string" }],
    },
    baselineHints: [
      "Use a sliding window [left, right] that expands right one character at a time and shrinks left whenever a duplicate enters.",
      "Store the last-seen index of each character in a map. When s[right] was seen at idx >= left, jump left directly to idx + 1 and update maxLen = max(maxLen, right - left + 1). Complexity: O(n) time.",
    ],
    starterCode: {
      JAVA: `class Solution {
    public int lengthOfLongestSubstring(String s) {

        // Write your solution here

    }
}
`,
      CPP: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    int lengthOfLongestSubstring(string s) {

    }
};
`,
      PYTHON: `class Solution:
    def lengthOfLongestSubstring(self, s: str) -> int:

        pass
`,
      JAVASCRIPT: `var lengthOfLongestSubstring = function(s) {

};
`,
      C: `int lengthOfLongestSubstring(char* s) {

}
`,
    },
    cases: [
      {
        input: JSON.stringify({ s: "abcabcbb" }),
        expected: "3",
        sample: true,
        explanation: 'The longest substring without repeating characters is "abc" with length 3.',
      },
      {
        input: JSON.stringify({ s: "bbbbb" }),
        expected: "1",
        sample: true,
        explanation: 'The longest unique substring is "b" with length 1.',
      },
      { input: JSON.stringify({ s: "pwwkew" }), expected: "3" },
      { input: JSON.stringify({ s: "" }), expected: "0" },
      { input: JSON.stringify({ s: "abba" }), expected: "2" },
      { input: JSON.stringify({ s: "dvdf" }), expected: "3" },
    ],
    reference: (input) => {
      const { s } = JSON.parse(input) as { s: string };
      const last = new Map<string, number>();
      let left = 0;
      let best = 0;
      for (let r = 0; r < s.length; r++) {
        const ch = s[r]!;
        const prev = last.get(ch);
        if (prev !== undefined && prev >= left) left = prev + 1;
        last.set(ch, r);
        best = Math.max(best, r - left + 1);
      }
      return String(best);
    },
  },

  {
    slug: "container-with-most-water",
    title: "Container With Most Water",
    difficulty: "MEDIUM",
    topics: ["arrays", "two-pointers"],
    description:
      "You are given an integer array height of length n. There are n vertical lines drawn such that the two endpoints of the i-th line are (i, 0) and (i, height[i]). Find two lines that together with the x-axis form a container holding the most water, and return the maximum amount of water.",
    inputFormat: "height: integer array of vertical line heights.",
    outputFormat: "Maximum water area as an integer.",
    constraints: "2 <= height.length <= 10^5, 0 <= height[i] <= 10^4.",
    executionMode: "FUNCTION",
    functionMetadata: {
      functionName: "maxArea",
      className: "Solution",
      returnType: "int",
      parameters: [{ name: "height", type: "int[]" }],
    },
    baselineHints: [
      "Start with the widest container (left = 0, right = n - 1). Moving the taller wall inward can never increase the area because the shorter wall limits the height.",
      "At each step, compute area = min(height[left], height[right]) * (right - left), then advance whichever pointer has the smaller height. Complexity: O(n) time and O(1) space.",
    ],
    starterCode: {
      JAVA: `class Solution {
    public int maxArea(int[] height) {

        // Write your solution here

    }
}
`,
      CPP: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    int maxArea(vector<int>& height) {

    }
};
`,
      PYTHON: `class Solution:
    def maxArea(self, height: list[int]) -> int:

        pass
`,
      JAVASCRIPT: `var maxArea = function(height) {

};
`,
      C: `int maxArea(int* height, int heightSize) {

}
`,
    },
    cases: [
      {
        input: JSON.stringify({ height: [1, 8, 6, 2, 5, 4, 8, 3, 7] }),
        expected: "49",
        sample: true,
        explanation: "Lines at index 1 (height 8) and index 8 (height 7) form area 7 * 7 = 49.",
      },
      {
        input: JSON.stringify({ height: [1, 1] }),
        expected: "1",
        sample: true,
        explanation: "Width 1 * min(1, 1) = 1.",
      },
      { input: JSON.stringify({ height: [0, 5, 0] }), expected: "0" },
      { input: JSON.stringify({ height: [4, 3, 2, 1, 4] }), expected: "16" },
      { input: JSON.stringify({ height: [1, 2, 1] }), expected: "2" },
    ],
    reference: (input) => {
      const { height } = JSON.parse(input) as { height: number[] };
      let l = 0;
      let r = height.length - 1;
      let best = 0;
      while (l < r) {
        const area = Math.min(height[l]!, height[r]!) * (r - l);
        if (area > best) best = area;
        if (height[l]! < height[r]!) l++;
        else r--;
      }
      return String(best);
    },
  },

  {
    slug: "group-anagrams",
    title: "Group Anagrams",
    difficulty: "MEDIUM",
    topics: ["strings", "hash-tables"],
    description:
      "Given an array of strings strs, group the anagrams together. Sort each group lexicographically, and sort the outer list of groups by each group's first string.",
    inputFormat: "strs: array of lowercase strings.",
    outputFormat: "Sorted 2D array of anagram groups.",
    constraints: "1 <= strs.length <= 10^4, 0 <= strs[i].length <= 100.",
    executionMode: "FUNCTION",
    functionMetadata: {
      functionName: "groupAnagrams",
      className: "Solution",
      returnType: "string[][]",
      parameters: [{ name: "strs", type: "string[]" }],
    },
    baselineHints: [
      "Two strings belong to the same anagram group if and only if they produce the exact same canonical key (such as their sorted character string or 26-letter frequency signature).",
      "Group strings in a hash map keyed by sorted string. Sort each group alphabetically and sort the outer list by group[0]. Complexity: O(n * k log k).",
    ],
    starterCode: {
      JAVA: `import java.util.*;

class Solution {
    public String[][] groupAnagrams(String[] strs) {

        // Write your solution here

    }
}
`,
      CPP: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    vector<vector<string>> groupAnagrams(vector<string>& strs) {

    }
};
`,
      PYTHON: `class Solution:
    def groupAnagrams(self, strs: list[str]) -> list[list[str]]:

        pass
`,
      JAVASCRIPT: `var groupAnagrams = function(strs) {

};
`,
      C: `char*** groupAnagrams(char** strs, int strsSize, int* returnSize, int** returnColumnSizes) {

}
`,
    },
    cases: [
      {
        input: JSON.stringify({ strs: ["eat", "tea", "tan", "ate", "nat", "bat"] }),
        expected: '[["ate","eat","tea"],["bat"],["nat","tan"]]',
        sample: true,
        explanation: "Each anagram group is sorted internally and ordered by its first string.",
      },
      {
        input: JSON.stringify({ strs: [""] }),
        expected: '[[""]]',
        sample: true,
        explanation: "Single empty string forms one group.",
      },
      { input: JSON.stringify({ strs: ["a"] }), expected: '[["a"]]' },
      {
        input: JSON.stringify({ strs: ["ab", "ba", "abc", "cba", "x"] }),
        expected: '[["ab","ba"],["abc","cba"],["x"]]',
      },
      { input: JSON.stringify({ strs: ["", ""] }), expected: '[["",""]]' },
    ],
    reference: (input) => {
      const { strs } = JSON.parse(input) as { strs: string[] };
      const groups = new Map<string, string[]>();
      for (const s of strs) {
        const key = s.split("").sort().join("");
        const arr = groups.get(key) ?? [];
        arr.push(s);
        groups.set(key, arr);
      }
      const out = [...groups.values()].map((g) => g.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)));
      out.sort((a, b) => (a[0]! < b[0]! ? -1 : a[0]! > b[0]! ? 1 : 0));
      return JSON.stringify(out);
    },
  },

  {
    slug: "top-k-frequent-elements",
    title: "Top K Frequent Elements",
    difficulty: "MEDIUM",
    topics: ["arrays", "hash-tables"],
    description:
      "Given an integer array nums and an integer k, return the k most frequent elements ordered from highest frequency to lowest frequency (break frequency ties by smaller element value first).",
    inputFormat: "nums: integer array, k: integer.",
    outputFormat: "Integer array of the k most frequent elements.",
    constraints: "1 <= nums.length <= 10^5, 1 <= k <= number of unique elements.",
    executionMode: "FUNCTION",
    functionMetadata: {
      functionName: "topKFrequent",
      className: "Solution",
      returnType: "int[]",
      parameters: [
        { name: "nums", type: "int[]" },
        { name: "k", type: "int" },
      ],
    },
    baselineHints: [
      "First count the frequency of each distinct value using a hash map.",
      "Use bucket sort (an array of buckets indexed by frequency 1..n) or a min-heap of size k to extract the top k elements in O(n) or O(n log k) time.",
    ],
    starterCode: {
      JAVA: `import java.util.*;

class Solution {
    public int[] topKFrequent(int[] nums, int k) {

        // Write your solution here

    }
}
`,
      CPP: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    vector<int> topKFrequent(vector<int>& nums, int k) {

    }
};
`,
      PYTHON: `class Solution:
    def topKFrequent(self, nums: list[int], k: int) -> list[int]:

        pass
`,
      JAVASCRIPT: `var topKFrequent = function(nums, k) {

};
`,
      C: `int* topKFrequent(int* nums, int numsSize, int k, int* returnSize) {

}
`,
    },
    cases: [
      {
        input: JSON.stringify({ nums: [1, 1, 1, 2, 2, 3], k: 2 }),
        expected: "[1,2]",
        sample: true,
        explanation: "1 appears 3 times and 2 appears 2 times.",
      },
      {
        input: JSON.stringify({ nums: [1], k: 1 }),
        expected: "[1]",
        sample: true,
        explanation: "Only one element exists.",
      },
      { input: JSON.stringify({ nums: [4, 1, -1, 2, -1, 2, 3], k: 2 }), expected: "[-1,2]" },
      { input: JSON.stringify({ nums: [5, 3, 5, 3, 1], k: 2 }), expected: "[3,5]" },
      { input: JSON.stringify({ nums: [7, 7, 7, 7], k: 1 }), expected: "[7]" },
    ],
    reference: (input) => {
      const { nums, k } = JSON.parse(input) as { nums: number[]; k: number };
      const freq = new Map<number, number>();
      for (const n of nums) freq.set(n, (freq.get(n) ?? 0) + 1);
      const sorted = [...freq.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
      return JSON.stringify(sorted.slice(0, k).map(([val]) => val));
    },
  },

  {
    slug: "search-in-rotated-sorted-array",
    title: "Search in Rotated Sorted Array",
    difficulty: "MEDIUM",
    topics: ["arrays", "binary-search"],
    description:
      "An integer array nums sorted in ascending order with distinct values was possibly rotated at an unknown pivot index. Given nums and an integer target, return the index of target if it is in nums, or -1 if it is not. You must achieve O(log n) runtime complexity.",
    inputFormat: "nums: rotated sorted array of distinct integers, target: integer.",
    outputFormat: "0-based index of target, or -1.",
    constraints: "1 <= nums.length <= 5000, -10^4 <= nums[i], target <= 10^4.",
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
      "In any rotated sorted array split at mid, at least one half ([left..mid] or [mid..right]) is guaranteed to be strictly sorted.",
      "Compare nums[left] <= nums[mid] to identify which half is sorted, then check whether target lies inside that sorted range to discard half of the array each iteration. Complexity: O(log n).",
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
        input: JSON.stringify({ nums: [4, 5, 6, 7, 0, 1, 2], target: 0 }),
        expected: "4",
        sample: true,
        explanation: "0 is at index 4.",
      },
      {
        input: JSON.stringify({ nums: [4, 5, 6, 7, 0, 1, 2], target: 3 }),
        expected: "-1",
        sample: true,
        explanation: "3 is not in nums.",
      },
      { input: JSON.stringify({ nums: [1], target: 0 }), expected: "-1" },
      { input: JSON.stringify({ nums: [1], target: 1 }), expected: "0" },
      { input: JSON.stringify({ nums: [5, 1, 3], target: 5 }), expected: "0" },
      { input: JSON.stringify({ nums: [3, 1], target: 1 }), expected: "1" },
    ],
    reference: (input) => {
      const { nums, target } = JSON.parse(input) as { nums: number[]; target: number };
      return String(nums.indexOf(target));
    },
  },

  {
    slug: "find-minimum-in-rotated-sorted-array",
    title: "Find Minimum in Rotated Sorted Array",
    difficulty: "MEDIUM",
    topics: ["arrays", "binary-search"],
    description:
      "Suppose an array of unique integers sorted in ascending order is rotated between 1 and n times. Given the rotated sorted array nums, return the minimum element of this array in O(log n) time.",
    inputFormat: "nums: rotated sorted array of distinct integers.",
    outputFormat: "Minimum integer value in nums.",
    constraints: "1 <= nums.length <= 5000, -5000 <= nums[i] <= 5000.",
    executionMode: "FUNCTION",
    functionMetadata: {
      functionName: "findMin",
      className: "Solution",
      returnType: "int",
      parameters: [{ name: "nums", type: "int[]" }],
    },
    baselineHints: [
      "Compare the middle element nums[mid] against the right boundary nums[right] to decide which half contains the rotation inflection point.",
      "Binary search with left = 0, right = n - 1: if nums[mid] > nums[right], the minimum is strictly to the right (left = mid + 1); else right = mid. Return nums[left]. Complexity: O(log n).",
    ],
    starterCode: {
      JAVA: `class Solution {
    public int findMin(int[] nums) {

        // Write your solution here

    }
}
`,
      CPP: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    int findMin(vector<int>& nums) {

    }
};
`,
      PYTHON: `class Solution:
    def findMin(self, nums: list[int]) -> int:

        pass
`,
      JAVASCRIPT: `var findMin = function(nums) {

};
`,
      C: `int findMin(int* nums, int numsSize) {

}
`,
    },
    cases: [
      {
        input: JSON.stringify({ nums: [3, 4, 5, 1, 2] }),
        expected: "1",
        sample: true,
        explanation: "Original array [1, 2, 3, 4, 5] rotated 3 times has minimum 1.",
      },
      {
        input: JSON.stringify({ nums: [4, 5, 6, 7, 0, 1, 2] }),
        expected: "0",
        sample: true,
        explanation: "Minimum element is 0.",
      },
      { input: JSON.stringify({ nums: [11, 13, 15, 17] }), expected: "11" },
      { input: JSON.stringify({ nums: [2, 1] }), expected: "1" },
      { input: JSON.stringify({ nums: [-5] }), expected: "-5" },
    ],
    reference: (input) => {
      const { nums } = JSON.parse(input) as { nums: number[] };
      return String(Math.min(...nums));
    },
  },

  {
    slug: "merge-intervals",
    title: "Merge Intervals",
    difficulty: "MEDIUM",
    topics: ["arrays", "intervals"],
    description:
      "Given an array of intervals where intervals[i] = [start_i, end_i], merge all overlapping intervals and return an array of the non-overlapping intervals sorted by start time.",
    inputFormat: "intervals: 2D array of [start, end] integer pairs.",
    outputFormat: "Sorted 2D array of merged non-overlapping intervals.",
    constraints: "1 <= intervals.length <= 10^4, 0 <= start_i <= end_i <= 10^4.",
    executionMode: "FUNCTION",
    functionMetadata: {
      functionName: "merge",
      className: "Solution",
      returnType: "int[][]",
      parameters: [{ name: "intervals", type: "int[][]" }],
    },
    baselineHints: [
      "Sorting intervals by start time ensures any intervals that overlap will appear adjacent to each other.",
      "Sort by start ascending, then iterate: if the current interval's start <= lastMerged[1], extend lastMerged[1] = max(lastMerged[1], current[1]); otherwise push a new interval. Complexity: O(n log n).",
    ],
    starterCode: {
      JAVA: `import java.util.*;

class Solution {
    public int[][] merge(int[][] intervals) {

        // Write your solution here

    }
}
`,
      CPP: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    vector<vector<int>> merge(vector<vector<int>>& intervals) {

    }
};
`,
      PYTHON: `class Solution:
    def merge(self, intervals: list[list[int]]) -> list[list[int]]:

        pass
`,
      JAVASCRIPT: `var merge = function(intervals) {

};
`,
      C: `int** merge(int** intervals, int intervalsSize, int* intervalsColSize, int* returnSize, int** returnColumnSizes) {

}
`,
    },
    cases: [
      {
        input: JSON.stringify({
          intervals: [
            [1, 3],
            [2, 6],
            [8, 10],
            [15, 18],
          ],
        }),
        expected: "[[1,6],[8,10],[15,18]]",
        sample: true,
        explanation: "[1,3] and [2,6] overlap and merge into [1,6].",
      },
      {
        input: JSON.stringify({
          intervals: [
            [1, 4],
            [4, 5],
          ],
        }),
        expected: "[[1,5]]",
        sample: true,
        explanation: "Touching intervals [1,4] and [4,5] merge into [1,5].",
      },
      {
        input: JSON.stringify({
          intervals: [
            [1, 4],
            [0, 4],
          ],
        }),
        expected: "[[0,4]]",
      },
      {
        input: JSON.stringify({
          intervals: [
            [1, 4],
            [2, 3],
          ],
        }),
        expected: "[[1,4]]",
      },
      { input: JSON.stringify({ intervals: [[5, 5]] }), expected: "[[5,5]]" },
    ],
    reference: (input) => {
      const { intervals } = JSON.parse(input) as { intervals: number[][] };
      const sorted = [...intervals].sort((a, b) => a[0]! - b[0]! || a[1]! - b[1]!);
      const out: number[][] = [];
      for (const [s, e] of sorted) {
        if (out.length === 0 || s! > out[out.length - 1]![1]!) {
          out.push([s!, e!]);
        } else {
          out[out.length - 1]![1] = Math.max(out[out.length - 1]![1]!, e!);
        }
      }
      return JSON.stringify(out);
    },
  },

  {
    slug: "house-robber",
    title: "House Robber",
    difficulty: "MEDIUM",
    topics: ["arrays", "dynamic-programming"],
    description:
      "You are a professional robber planning to rob houses along a street. Each house has a certain amount of money stashed, but adjacent houses have connected security systems that trigger an alarm if two adjacent houses are robbed on the same night. Return the maximum amount of money you can rob without alerting the police.",
    inputFormat: "nums: integer array of money in each house.",
    outputFormat: "Maximum integer amount that can be robbed.",
    constraints: "1 <= nums.length <= 100, 0 <= nums[i] <= 400.",
    executionMode: "FUNCTION",
    functionMetadata: {
      functionName: "rob",
      className: "Solution",
      returnType: "int",
      parameters: [{ name: "nums", type: "int[]" }],
    },
    baselineHints: [
      "At house i, you have two choices: skip it (keeping the best up to i - 1) or rob it (adding nums[i] to the best up to i - 2).",
      "Maintain two rolling variables prev2 and prev1: cur = max(prev1, prev2 + x), then shift prev2 = prev1, prev1 = cur. Complexity: O(n) time and O(1) space.",
    ],
    starterCode: {
      JAVA: `class Solution {
    public int rob(int[] nums) {

        // Write your solution here

    }
}
`,
      CPP: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    int rob(vector<int>& nums) {

    }
};
`,
      PYTHON: `class Solution:
    def rob(self, nums: list[int]) -> int:

        pass
`,
      JAVASCRIPT: `var rob = function(nums) {

};
`,
      C: `int rob(int* nums, int numsSize) {

}
`,
    },
    cases: [
      {
        input: JSON.stringify({ nums: [1, 2, 3, 1] }),
        expected: "4",
        sample: true,
        explanation: "Rob house 0 (1) and house 2 (3) for total 4.",
      },
      {
        input: JSON.stringify({ nums: [2, 7, 9, 3, 1] }),
        expected: "12",
        sample: true,
        explanation: "Rob houses 0, 2, and 4: 2 + 9 + 1 = 12.",
      },
      { input: JSON.stringify({ nums: [5] }), expected: "5" },
      { input: JSON.stringify({ nums: [2, 1, 1, 2] }), expected: "4" },
      { input: JSON.stringify({ nums: [0, 0, 0] }), expected: "0" },
    ],
    reference: (input) => {
      const { nums } = JSON.parse(input) as { nums: number[] };
      let prev2 = 0;
      let prev1 = 0;
      for (const x of nums) {
        const cur = Math.max(prev1, prev2 + x);
        prev2 = prev1;
        prev1 = cur;
      }
      return String(prev1);
    },
  },

  {
    slug: "subarray-sum-equals-k",
    title: "Subarray Sum Equals K",
    difficulty: "MEDIUM",
    topics: ["arrays", "hash-tables"],
    description:
      "Given an array of integers nums and an integer k, return the total number of contiguous subarrays whose sum equals k.",
    inputFormat: "nums: integer array, k: target integer sum.",
    outputFormat: "Integer count of subarrays summing to k.",
    constraints: "1 <= nums.length <= 20000, -1000 <= nums[i] <= 1000, -10^7 <= k <= 10^7.",
    executionMode: "FUNCTION",
    functionMetadata: {
      functionName: "subarraySum",
      className: "Solution",
      returnType: "int",
      parameters: [
        { name: "nums", type: "int[]" },
        { name: "k", type: "int" },
      ],
    },
    baselineHints: [
      "Sliding window fails when nums contains negative numbers. Use prefix sums instead: sum(i..j) = prefix[j] - prefix[i - 1].",
      "Maintain a hash map of prefix sum frequencies initialized with {0: 1}. At each element, add count[runningSum - k] to the answer, then increment count[runningSum]. Complexity: O(n) time and O(n) space.",
    ],
    starterCode: {
      JAVA: `import java.util.*;

class Solution {
    public int subarraySum(int[] nums, int k) {

        // Write your solution here

    }
}
`,
      CPP: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    int subarraySum(vector<int>& nums, int k) {

    }
};
`,
      PYTHON: `class Solution:
    def subarraySum(self, nums: list[int], k: int) -> int:

        pass
`,
      JAVASCRIPT: `var subarraySum = function(nums, k) {

};
`,
      C: `int subarraySum(int* nums, int numsSize, int k) {

}
`,
    },
    cases: [
      {
        input: JSON.stringify({ nums: [1, 1, 1], k: 2 }),
        expected: "2",
        sample: true,
        explanation: "Subarrays [1,1] at indices 0..1 and 1..2 sum to 2.",
      },
      {
        input: JSON.stringify({ nums: [1, 2, 3], k: 3 }),
        expected: "2",
        sample: true,
        explanation: "[1,2] and [3] sum to 3.",
      },
      { input: JSON.stringify({ nums: [1, -1, 0], k: 0 }), expected: "3" },
      { input: JSON.stringify({ nums: [-1, -1, 1], k: 0 }), expected: "1" },
      { input: JSON.stringify({ nums: [3], k: 3 }), expected: "1" },
    ],
    reference: (input) => {
      const { nums, k } = JSON.parse(input) as { nums: number[]; k: number };
      const counts = new Map<number, number>([[0, 1]]);
      let sum = 0;
      let ans = 0;
      for (const n of nums) {
        sum += n;
        ans += counts.get(sum - k) ?? 0;
        counts.set(sum, (counts.get(sum) ?? 0) + 1);
      }
      return String(ans);
    },
  },

  {
    slug: "rotting-oranges",
    title: "Rotting Oranges",
    difficulty: "MEDIUM",
    topics: ["graphs", "matrix"],
    description:
      "You are given an m x n grid where 0 represents an empty cell, 1 represents a fresh orange, and 2 represents a rotten orange. Every minute, any fresh orange 4-directionally adjacent to a rotten orange becomes rotten. Return the minimum number of minutes until no fresh orange remains, or -1 if impossible.",
    inputFormat: "grid: 2D integer matrix of 0s, 1s, and 2s.",
    outputFormat: "Minimum minutes until all oranges rot, or -1.",
    constraints: "1 <= m, n <= 10, grid[i][j] in {0, 1, 2}.",
    executionMode: "FUNCTION",
    functionMetadata: {
      functionName: "orangesRotting",
      className: "Solution",
      returnType: "int",
      parameters: [{ name: "grid", type: "int[][]" }],
    },
    baselineHints: [
      "Multiple rotten oranges spread rot simultaneously each minute — this is a classic multi-source Breadth-First Search (BFS).",
      "Enqueue all initially rotten (2) coordinates and count fresh (1) oranges. Run level-order BFS minute by minute, decrementing fresh count as neighbors rot. Return minutes if fresh == 0 else -1.",
    ],
    starterCode: {
      JAVA: `import java.util.*;

class Solution {
    public int orangesRotting(int[][] grid) {

        // Write your solution here

    }
}
`,
      CPP: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    int orangesRotting(vector<vector<int>>& grid) {

    }
};
`,
      PYTHON: `class Solution:
    def orangesRotting(self, grid: list[list[int]]) -> int:

        pass
`,
      JAVASCRIPT: `var orangesRotting = function(grid) {

};
`,
      C: `int orangesRotting(int** grid, int gridSize, int* gridColSize) {

}
`,
    },
    cases: [
      {
        input: JSON.stringify({
          grid: [
            [2, 1, 1],
            [1, 1, 0],
            [0, 1, 1],
          ],
        }),
        expected: "4",
        sample: true,
        explanation: "Rot spreads across the grid in 4 minutes.",
      },
      {
        input: JSON.stringify({
          grid: [
            [2, 1, 1],
            [0, 1, 1],
            [1, 0, 1],
          ],
        }),
        expected: "-1",
        sample: true,
        explanation: "Bottom-left fresh orange at (2, 0) can never be reached.",
      },
      { input: JSON.stringify({ grid: [[0, 2]] }), expected: "0" },
      { input: JSON.stringify({ grid: [[1]] }), expected: "-1" },
      { input: JSON.stringify({ grid: [[2, 1, 1, 1, 2]] }), expected: "2" },
    ],
    reference: (input) => {
      const { grid } = JSON.parse(input) as { grid: number[][] };
      const rows = grid.length;
      const cols = grid[0]!.length;
      const g = grid.map((r) => [...r]);
      const queue: Array<[number, number]> = [];
      let fresh = 0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (g[r]![c] === 2) queue.push([r, c]);
          else if (g[r]![c] === 1) fresh++;
        }
      }
      if (fresh === 0) return "0";
      let minutes = 0;
      const dirs = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const;
      while (queue.length > 0 && fresh > 0) {
        const size = queue.length;
        for (let i = 0; i < size; i++) {
          const [r, c] = queue.shift()!;
          for (const [dr, dc] of dirs) {
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nc >= 0 && nr < rows && nc < cols && g[nr]![nc] === 1) {
              g[nr]![nc] = 2;
              fresh--;
              queue.push([nr, nc]);
            }
          }
        }
        minutes++;
      }
      return String(fresh === 0 ? minutes : -1);
    },
  },
];
