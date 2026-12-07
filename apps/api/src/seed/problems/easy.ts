import type { SeedProblem } from "../problems.js";

export const EASY_PROBLEMS: SeedProblem[] = [
  {
    slug: "contains-duplicate",
    title: "Contains Duplicate",
    difficulty: "EASY",
    topics: ["arrays", "hash-tables"],
    description:
      "Given an integer array nums, return true if any value appears at least twice in the array, and return false if every element is distinct.",
    inputFormat: "nums: integer array.",
    outputFormat: "Boolean: true if any duplicate exists, otherwise false.",
    constraints: "1 <= nums.length <= 10^5, -10^9 <= nums[i] <= 10^9.",
    executionMode: "FUNCTION",
    functionMetadata: {
      functionName: "containsDuplicate",
      className: "Solution",
      returnType: "boolean",
      parameters: [{ name: "nums", type: "int[]" }],
    },
    baselineHints: [
      "Checking every pair takes O(n^2) time. What data structure lets you check if you have already seen a value in O(1) average time?",
      "Iterate through nums while inserting each element into a HashSet. If an element is already in the set, return true immediately. Complexity: O(n) time and O(n) space.",
    ],
    starterCode: {
      JAVA: `class Solution {
    public boolean containsDuplicate(int[] nums) {

        // Write your solution here

    }
}
`,
      CPP: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    bool containsDuplicate(vector<int>& nums) {

    }
};
`,
      PYTHON: `class Solution:
    def containsDuplicate(self, nums: list[int]) -> bool:

        pass
`,
      JAVASCRIPT: `var containsDuplicate = function(nums) {

};
`,
      C: `#include <stdbool.h>

bool containsDuplicate(int* nums, int numsSize) {

}
`,
    },
    cases: [
      {
        input: JSON.stringify({ nums: [1, 2, 3, 1] }),
        expected: "true",
        sample: true,
        explanation: "The element 1 appears at indices 0 and 3.",
      },
      {
        input: JSON.stringify({ nums: [1, 2, 3, 4] }),
        expected: "false",
        sample: true,
        explanation: "All elements are distinct.",
      },
      { input: JSON.stringify({ nums: [1] }), expected: "false" },
      { input: JSON.stringify({ nums: [7, 7, 7, 7] }), expected: "true" },
      {
        input: JSON.stringify({ nums: [-1000000000, 0, 1000000000, -1000000000] }),
        expected: "true",
      },
      { input: JSON.stringify({ nums: [-5, -4, -3, -2, -1] }), expected: "false" },
    ],
    reference: (input) => {
      const { nums } = JSON.parse(input) as { nums: number[] };
      return JSON.stringify(new Set(nums).size !== nums.length);
    },
  },

  {
    slug: "best-time-to-buy-and-sell-stock",
    title: "Best Time to Buy and Sell Stock",
    difficulty: "EASY",
    topics: ["arrays", "dynamic-programming"],
    description:
      "You are given an array prices where prices[i] is the price of a given stock on the i-th day. You want to maximize your profit by choosing a single day to buy one stock and choosing a different day in the future to sell that stock. Return the maximum profit you can achieve, or 0 if no profit is possible.",
    inputFormat: "prices: integer array of daily stock prices.",
    outputFormat: "Single integer representing the maximum achievable profit.",
    constraints: "1 <= prices.length <= 10^5, 0 <= prices[i] <= 10^4.",
    executionMode: "FUNCTION",
    functionMetadata: {
      functionName: "maxProfit",
      className: "Solution",
      returnType: "int",
      parameters: [{ name: "prices", type: "int[]" }],
    },
    baselineHints: [
      "If you sell on day j, the best day to have bought is the day i < j with the lowest price seen so far.",
      "Track minPrice as you scan left to right, updating maxProfit = max(maxProfit, price - minPrice) at each step. Complexity: O(n) time and O(1) space.",
    ],
    starterCode: {
      JAVA: `class Solution {
    public int maxProfit(int[] prices) {

        // Write your solution here

    }
}
`,
      CPP: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    int maxProfit(vector<int>& prices) {

    }
};
`,
      PYTHON: `class Solution:
    def maxProfit(self, prices: list[int]) -> int:

        pass
`,
      JAVASCRIPT: `var maxProfit = function(prices) {

};
`,
      C: `int maxProfit(int* prices, int pricesSize) {

}
`,
    },
    cases: [
      {
        input: JSON.stringify({ prices: [7, 1, 5, 3, 6, 4] }),
        expected: "5",
        sample: true,
        explanation: "Buy on day 2 (price = 1) and sell on day 5 (price = 6), profit = 6 - 1 = 5.",
      },
      {
        input: JSON.stringify({ prices: [7, 6, 4, 3, 1] }),
        expected: "0",
        sample: true,
        explanation: "Prices strictly decrease, so no profitable transaction exists.",
      },
      { input: JSON.stringify({ prices: [5] }), expected: "0" },
      { input: JSON.stringify({ prices: [2, 4, 1, 7] }), expected: "6" },
      { input: JSON.stringify({ prices: [3, 3, 3, 3] }), expected: "0" },
      { input: JSON.stringify({ prices: [0, 10000] }), expected: "10000" },
    ],
    reference: (input) => {
      const { prices } = JSON.parse(input) as { prices: number[] };
      let minPrice = Infinity;
      let best = 0;
      for (const p of prices) {
        if (p < minPrice) minPrice = p;
        if (p - minPrice > best) best = p - minPrice;
      }
      return String(best);
    },
  },

  {
    slug: "valid-anagram",
    title: "Valid Anagram",
    difficulty: "EASY",
    topics: ["strings", "hash-tables"],
    description:
      "Given two strings s and t, return true if t is an anagram of s (contains the exact same characters with the exact same frequencies), and false otherwise.",
    inputFormat: "s: string, t: string consisting of lowercase English letters.",
    outputFormat: "Boolean: true if t is an anagram of s, otherwise false.",
    constraints: "1 <= s.length, t.length <= 50000.",
    executionMode: "FUNCTION",
    functionMetadata: {
      functionName: "isAnagram",
      className: "Solution",
      returnType: "boolean",
      parameters: [
        { name: "s", type: "string" },
        { name: "t", type: "string" },
      ],
    },
    baselineHints: [
      "Two strings can only be anagrams if they have the exact same length and identical character counts.",
      "Use a fixed-size frequency array of 26 integers: increment for each character in s, decrement for each character in t, and verify every count is 0. Complexity: O(n) time and O(1) space.",
    ],
    starterCode: {
      JAVA: `class Solution {
    public boolean isAnagram(String s, String t) {

        // Write your solution here

    }
}
`,
      CPP: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    bool isAnagram(string s, string t) {

    }
};
`,
      PYTHON: `class Solution:
    def isAnagram(self, s: str, t: str) -> bool:

        pass
`,
      JAVASCRIPT: `var isAnagram = function(s, t) {

};
`,
      C: `#include <stdbool.h>

bool isAnagram(char* s, char* t) {

}
`,
    },
    cases: [
      {
        input: JSON.stringify({ s: "anagram", t: "nagaram" }),
        expected: "true",
        sample: true,
        explanation: "Both strings contain three 'a', one 'g', one 'm', one 'n', and one 'r'.",
      },
      {
        input: JSON.stringify({ s: "rat", t: "car" }),
        expected: "false",
        sample: true,
        explanation: "'t' and 'c' differ.",
      },
      { input: JSON.stringify({ s: "a", t: "ab" }), expected: "false" },
      { input: JSON.stringify({ s: "z", t: "z" }), expected: "true" },
      { input: JSON.stringify({ s: "aacc", t: "ccac" }), expected: "false" },
    ],
    reference: (input) => {
      const { s, t } = JSON.parse(input) as { s: string; t: string };
      if (s.length !== t.length) return "false";
      const counts = new Map<string, number>();
      for (const ch of s) counts.set(ch, (counts.get(ch) ?? 0) + 1);
      for (const ch of t) {
        const next = (counts.get(ch) ?? 0) - 1;
        if (next < 0) return "false";
        counts.set(ch, next);
      }
      return "true";
    },
  },

  {
    slug: "move-zeroes",
    title: "Move Zeroes",
    difficulty: "EASY",
    topics: ["arrays", "two-pointers"],
    description:
      "Given an integer array nums, move all 0s to the end of the array while maintaining the relative order of the non-zero elements, and return the resulting array.",
    inputFormat: "nums: integer array.",
    outputFormat: "Integer array with all non-zero elements in original order followed by all 0s.",
    constraints: "1 <= nums.length <= 10^4, -2^31 <= nums[i] <= 2^31 - 1.",
    executionMode: "FUNCTION",
    functionMetadata: {
      functionName: "moveZeroes",
      className: "Solution",
      returnType: "int[]",
      parameters: [{ name: "nums", type: "int[]" }],
    },
    baselineHints: [
      "Think of a two-pointer write index that tracks where the next non-zero element should be placed.",
      "Maintain a slow pointer write = 0. Scan with fast pointer i: whenever nums[i] != 0, swap nums[write] and nums[i] and increment write. Return nums. Complexity: O(n) time and O(1) extra space.",
    ],
    starterCode: {
      JAVA: `class Solution {
    public int[] moveZeroes(int[] nums) {

        // Write your solution here

    }
}
`,
      CPP: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    vector<int> moveZeroes(vector<int>& nums) {

    }
};
`,
      PYTHON: `class Solution:
    def moveZeroes(self, nums: list[int]) -> list[int]:

        pass
`,
      JAVASCRIPT: `var moveZeroes = function(nums) {

};
`,
      C: `int* moveZeroes(int* nums, int numsSize, int* returnSize) {

}
`,
    },
    cases: [
      {
        input: JSON.stringify({ nums: [0, 1, 0, 3, 12] }),
        expected: "[1,3,12,0,0]",
        sample: true,
        explanation:
          "Non-zero elements [1, 3, 12] keep their order and the two 0s move to the end.",
      },
      {
        input: JSON.stringify({ nums: [0] }),
        expected: "[0]",
        sample: true,
        explanation: "Single zero remains [0].",
      },
      { input: JSON.stringify({ nums: [0, 0, 0] }), expected: "[0,0,0]" },
      { input: JSON.stringify({ nums: [4, 2, 9] }), expected: "[4,2,9]" },
      { input: JSON.stringify({ nums: [-1, 0, 0, -5, 2, 0] }), expected: "[-1,-5,2,0,0,0]" },
    ],
    reference: (input) => {
      const { nums } = JSON.parse(input) as { nums: number[] };
      const out = nums.filter((x) => x !== 0);
      while (out.length < nums.length) out.push(0);
      return JSON.stringify(out);
    },
  },

  {
    slug: "majority-element",
    title: "Majority Element",
    difficulty: "EASY",
    topics: ["arrays", "hash-tables"],
    description:
      "Given an array nums of size n, return the majority element. The majority element is the element that appears strictly more than floor(n / 2) times. You may assume that the majority element always exists in the array.",
    inputFormat: "nums: integer array.",
    outputFormat: "Single integer representing the majority element.",
    constraints: "1 <= nums.length <= 50000, -10^9 <= nums[i] <= 10^9.",
    executionMode: "FUNCTION",
    functionMetadata: {
      functionName: "majorityElement",
      className: "Solution",
      returnType: "int",
      parameters: [{ name: "nums", type: "int[]" }],
    },
    baselineHints: [
      "A frequency map solves this in O(n) space, but can you cancel out pairs of distinct elements in O(1) space?",
      "Use Boyer-Moore Voting: keep a candidate and count. When count is 0, pick the current number as candidate; increment count if nums[i] == candidate else decrement. Complexity: O(n) time and O(1) space.",
    ],
    starterCode: {
      JAVA: `class Solution {
    public int majorityElement(int[] nums) {

        // Write your solution here

    }
}
`,
      CPP: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    int majorityElement(vector<int>& nums) {

    }
};
`,
      PYTHON: `class Solution:
    def majorityElement(self, nums: list[int]) -> int:

        pass
`,
      JAVASCRIPT: `var majorityElement = function(nums) {

};
`,
      C: `int majorityElement(int* nums, int numsSize) {

}
`,
    },
    cases: [
      {
        input: JSON.stringify({ nums: [3, 2, 3] }),
        expected: "3",
        sample: true,
        explanation: "3 appears 2 times out of 3.",
      },
      {
        input: JSON.stringify({ nums: [2, 2, 1, 1, 1, 2, 2] }),
        expected: "2",
        sample: true,
        explanation: "2 appears 4 times out of 7.",
      },
      { input: JSON.stringify({ nums: [42] }), expected: "42" },
      { input: JSON.stringify({ nums: [-1, -1, 2, -1, 5] }), expected: "-1" },
      { input: JSON.stringify({ nums: [9, 9, 9, 9] }), expected: "9" },
    ],
    reference: (input) => {
      const { nums } = JSON.parse(input) as { nums: number[] };
      let cand = 0;
      let count = 0;
      for (const n of nums) {
        if (count === 0) cand = n;
        count += n === cand ? 1 : -1;
      }
      return String(cand);
    },
  },

  {
    slug: "first-unique-character-in-a-string",
    title: "First Unique Character in a String",
    difficulty: "EASY",
    topics: ["strings", "hash-tables"],
    description:
      "Given a string s, find the first non-repeating character in it and return its 0-based index. If it does not exist, return -1.",
    inputFormat: "s: string consisting of lowercase English letters.",
    outputFormat: "0-based index of the first unique character, or -1.",
    constraints: "1 <= s.length <= 10^5.",
    executionMode: "FUNCTION",
    functionMetadata: {
      functionName: "firstUniqChar",
      className: "Solution",
      returnType: "int",
      parameters: [{ name: "s", type: "string" }],
    },
    baselineHints: [
      "You cannot know if a character is unique until you inspect the whole string at least once.",
      "Do two passes: first count character frequencies into a 26-element array; second, scan s from left to right and return the first index whose character count is 1. Complexity: O(n) time and O(1) space.",
    ],
    starterCode: {
      JAVA: `class Solution {
    public int firstUniqChar(String s) {

        // Write your solution here

    }
}
`,
      CPP: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    int firstUniqChar(string s) {

    }
};
`,
      PYTHON: `class Solution:
    def firstUniqChar(self, s: str) -> int:

        pass
`,
      JAVASCRIPT: `var firstUniqChar = function(s) {

};
`,
      C: `int firstUniqChar(char* s) {

}
`,
    },
    cases: [
      {
        input: JSON.stringify({ s: "leetcode" }),
        expected: "0",
        sample: true,
        explanation: "'l' at index 0 appears only once.",
      },
      {
        input: JSON.stringify({ s: "loveleetcode" }),
        expected: "2",
        sample: true,
        explanation: "'l' and 'o' repeat, so 'v' at index 2 is first.",
      },
      { input: JSON.stringify({ s: "aabb" }), expected: "-1" },
      { input: JSON.stringify({ s: "z" }), expected: "0" },
      { input: JSON.stringify({ s: "dddccdbba" }), expected: "8" },
    ],
    reference: (input) => {
      const { s } = JSON.parse(input) as { s: string };
      const counts = new Map<string, number>();
      for (const ch of s) counts.set(ch, (counts.get(ch) ?? 0) + 1);
      for (let i = 0; i < s.length; i++) {
        if (counts.get(s[i]!) === 1) return String(i);
      }
      return "-1";
    },
  },

  {
    slug: "single-number",
    title: "Single Number",
    difficulty: "EASY",
    topics: ["arrays"],
    description:
      "Given a non-empty array of integers nums, every element appears twice except for one. Find and return that single element. Aim for linear runtime complexity and constant extra space.",
    inputFormat: "nums: non-empty integer array where all but one value appear twice.",
    outputFormat: "Single integer appearing once.",
    constraints: "1 <= nums.length <= 30000, -30000 <= nums[i] <= 30000.",
    executionMode: "FUNCTION",
    functionMetadata: {
      functionName: "singleNumber",
      className: "Solution",
      returnType: "int",
      parameters: [{ name: "nums", type: "int[]" }],
    },
    baselineHints: [
      "Think about bitwise XOR properties: x ^ x = 0 and x ^ 0 = x.",
      "XOR all elements in nums together. Every paired value cancels out to 0, leaving the unique number. Complexity: O(n) time and O(1) space.",
    ],
    starterCode: {
      JAVA: `class Solution {
    public int singleNumber(int[] nums) {

        // Write your solution here

    }
}
`,
      CPP: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    int singleNumber(vector<int>& nums) {

    }
};
`,
      PYTHON: `class Solution:
    def singleNumber(self, nums: list[int]) -> int:

        pass
`,
      JAVASCRIPT: `var singleNumber = function(nums) {

};
`,
      C: `int singleNumber(int* nums, int numsSize) {

}
`,
    },
    cases: [
      {
        input: JSON.stringify({ nums: [2, 2, 1] }),
        expected: "1",
        sample: true,
        explanation: "2 appears twice; 1 appears once.",
      },
      {
        input: JSON.stringify({ nums: [4, 1, 2, 1, 2] }),
        expected: "4",
        sample: true,
        explanation: "1 and 2 cancel out, leaving 4.",
      },
      { input: JSON.stringify({ nums: [1] }), expected: "1" },
      { input: JSON.stringify({ nums: [-5, 7, -5, 9, 7] }), expected: "9" },
      { input: JSON.stringify({ nums: [0, -100, 0] }), expected: "-100" },
    ],
    reference: (input) => {
      const { nums } = JSON.parse(input) as { nums: number[] };
      let acc = 0;
      for (const n of nums) acc ^= n;
      return String(acc);
    },
  },

  {
    slug: "find-pivot-index",
    title: "Find Pivot Index",
    difficulty: "EASY",
    topics: ["arrays"],
    description:
      "Given an array of integers nums, return the leftmost pivot index. The pivot index is the index where the sum of all numbers strictly to its left equals the sum of all numbers strictly to its right. Return -1 if no such index exists.",
    inputFormat: "nums: integer array.",
    outputFormat: "Leftmost 0-based pivot index, or -1.",
    constraints: "1 <= nums.length <= 10^4, -1000 <= nums[i] <= 1000.",
    executionMode: "FUNCTION",
    functionMetadata: {
      functionName: "pivotIndex",
      className: "Solution",
      returnType: "int",
      parameters: [{ name: "nums", type: "int[]" }],
    },
    baselineHints: [
      "If you know totalSum and the running leftSum before index i, you can compute rightSum in O(1) without a second array.",
      "Compute totalSum first. Scan left to right maintaining leftSum: if leftSum == totalSum - leftSum - nums[i], return i. Otherwise add nums[i] to leftSum. Complexity: O(n) time and O(1) space.",
    ],
    starterCode: {
      JAVA: `class Solution {
    public int pivotIndex(int[] nums) {

        // Write your solution here

    }
}
`,
      CPP: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    int pivotIndex(vector<int>& nums) {

    }
};
`,
      PYTHON: `class Solution:
    def pivotIndex(self, nums: list[int]) -> int:

        pass
`,
      JAVASCRIPT: `var pivotIndex = function(nums) {

};
`,
      C: `int pivotIndex(int* nums, int numsSize) {

}
`,
    },
    cases: [
      {
        input: JSON.stringify({ nums: [1, 7, 3, 6, 5, 6] }),
        expected: "3",
        sample: true,
        explanation: "Left sum 1 + 7 + 3 = 11 equals right sum 5 + 6 = 11 at index 3.",
      },
      {
        input: JSON.stringify({ nums: [1, 2, 3] }),
        expected: "-1",
        sample: true,
        explanation: "No index balances left and right sums.",
      },
      { input: JSON.stringify({ nums: [2, 1, -1] }), expected: "0" },
      { input: JSON.stringify({ nums: [0] }), expected: "0" },
      { input: JSON.stringify({ nums: [-1, -1, 0, 1, 1, 0] }), expected: "5" },
    ],
    reference: (input) => {
      const { nums } = JSON.parse(input) as { nums: number[] };
      const total = nums.reduce((a, b) => a + b, 0);
      let left = 0;
      for (let i = 0; i < nums.length; i++) {
        if (left === total - left - nums[i]!) return String(i);
        left += nums[i]!;
      }
      return "-1";
    },
  },

  {
    slug: "squares-of-a-sorted-array",
    title: "Squares of a Sorted Array",
    difficulty: "EASY",
    topics: ["arrays", "two-pointers"],
    description:
      "Given an integer array nums sorted in non-decreasing order, return an array of the squares of each number sorted in non-decreasing order.",
    inputFormat: "nums: integer array sorted in non-decreasing order.",
    outputFormat: "Sorted integer array of squared values.",
    constraints: "1 <= nums.length <= 10^4, -10^4 <= nums[i] <= 10^4.",
    executionMode: "FUNCTION",
    functionMetadata: {
      functionName: "sortedSquares",
      className: "Solution",
      returnType: "int[]",
      parameters: [{ name: "nums", type: "int[]" }],
    },
    baselineHints: [
      "Because negative numbers become positive when squared, the largest squares are always at the far left or far right ends of nums.",
      "Use two pointers l = 0 and r = n - 1 and fill the output array from index n - 1 down to 0 by picking the larger of |nums[l]| and |nums[r]|. Complexity: O(n) time and O(n) output space.",
    ],
    starterCode: {
      JAVA: `class Solution {
    public int[] sortedSquares(int[] nums) {

        // Write your solution here

    }
}
`,
      CPP: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    vector<int> sortedSquares(vector<int>& nums) {

    }
};
`,
      PYTHON: `class Solution:
    def sortedSquares(self, nums: list[int]) -> list[int]:

        pass
`,
      JAVASCRIPT: `var sortedSquares = function(nums) {

};
`,
      C: `int* sortedSquares(int* nums, int numsSize, int* returnSize) {

}
`,
    },
    cases: [
      {
        input: JSON.stringify({ nums: [-4, -1, 0, 3, 10] }),
        expected: "[0,1,9,16,100]",
        sample: true,
        explanation: "Squares are [16, 1, 0, 9, 100], sorted to [0, 1, 9, 16, 100].",
      },
      {
        input: JSON.stringify({ nums: [-7, -3, 2, 3, 11] }),
        expected: "[4,9,9,49,121]",
        sample: true,
        explanation: "Squares sorted in non-decreasing order.",
      },
      { input: JSON.stringify({ nums: [0] }), expected: "[0]" },
      { input: JSON.stringify({ nums: [-5, -3, -2, -1] }), expected: "[1,4,9,25]" },
      { input: JSON.stringify({ nums: [1, 2, 3, 4] }), expected: "[1,4,9,16]" },
    ],
    reference: (input) => {
      const { nums } = JSON.parse(input) as { nums: number[] };
      return JSON.stringify(nums.map((x) => x * x).sort((a, b) => a - b));
    },
  },

  {
    slug: "isomorphic-strings",
    title: "Isomorphic Strings",
    difficulty: "EASY",
    topics: ["strings", "hash-tables"],
    description:
      "Given two strings s and t of the same length, determine if they are isomorphic. Two strings are isomorphic if the characters in s can be replaced to get t with a one-to-one (bijective) mapping preserving character order.",
    inputFormat: "s: string, t: string of equal length.",
    outputFormat: "Boolean: true if isomorphic, otherwise false.",
    constraints: "1 <= s.length <= 50000, s.length == t.length.",
    executionMode: "FUNCTION",
    functionMetadata: {
      functionName: "isIsomorphic",
      className: "Solution",
      returnType: "boolean",
      parameters: [
        { name: "s", type: "string" },
        { name: "t", type: "string" },
      ],
    },
    baselineHints: [
      "A single map from s -> t is not enough; two different characters in s cannot map to the same character in t either.",
      "Maintain two maps (sToT and tToS) or last-seen position arrays of size 256. At each index i, verify both directions agree. Complexity: O(n) time and O(1) space for fixed ASCII.",
    ],
    starterCode: {
      JAVA: `class Solution {
    public boolean isIsomorphic(String s, String t) {

        // Write your solution here

    }
}
`,
      CPP: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    bool isIsomorphic(string s, string t) {

    }
};
`,
      PYTHON: `class Solution:
    def isIsomorphic(self, s: str, t: str) -> bool:

        pass
`,
      JAVASCRIPT: `var isIsomorphic = function(s, t) {

};
`,
      C: `#include <stdbool.h>

bool isIsomorphic(char* s, char* t) {

}
`,
    },
    cases: [
      {
        input: JSON.stringify({ s: "egg", t: "add" }),
        expected: "true",
        sample: true,
        explanation: "'e' -> 'a' and 'g' -> 'd' is a valid bijection.",
      },
      {
        input: JSON.stringify({ s: "foo", t: "bar" }),
        expected: "false",
        sample: true,
        explanation: "'o' cannot map to both 'a' and 'r'.",
      },
      { input: JSON.stringify({ s: "paper", t: "title" }), expected: "true" },
      { input: JSON.stringify({ s: "badc", t: "baba" }), expected: "false" },
      { input: JSON.stringify({ s: "a", t: "b" }), expected: "true" },
    ],
    reference: (input) => {
      const { s, t } = JSON.parse(input) as { s: string; t: string };
      if (s.length !== t.length) return "false";
      const s2t = new Map<string, string>();
      const t2s = new Map<string, string>();
      for (let i = 0; i < s.length; i++) {
        const a = s[i]!;
        const b = t[i]!;
        if ((s2t.has(a) && s2t.get(a) !== b) || (t2s.has(b) && t2s.get(b) !== a)) {
          return "false";
        }
        s2t.set(a, b);
        t2s.set(b, a);
      }
      return "true";
    },
  },
];
