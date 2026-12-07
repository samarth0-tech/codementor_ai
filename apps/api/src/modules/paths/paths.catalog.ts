import type { Difficulty } from "@codementor/shared";

export interface PathDefinition {
  slug: string;
  title: string;
  description: string;
  category: string;
  difficulty: Difficulty;
  problemSlugs: { slug: string; estimatedMinutes: number; prerequisiteSlug: string | null }[];
}

export const PATH_DEFINITIONS: PathDefinition[] = [
  {
    slug: "foundations-and-arrays",
    title: "Programming Foundations & Arrays",
    description:
      "Master linear scan, pointer manipulation, and fundamental array patterns essential for technical interviews.",
    category: "Data Structures & Algorithms",
    difficulty: "EASY",
    problemSlugs: [
      { slug: "two-sum", estimatedMinutes: 20, prerequisiteSlug: null },
      { slug: "reverse-words", estimatedMinutes: 20, prerequisiteSlug: "two-sum" },
      { slug: "maximum-subarray", estimatedMinutes: 30, prerequisiteSlug: "reverse-words" },
      { slug: "contains-duplicate", estimatedMinutes: 15, prerequisiteSlug: "maximum-subarray" },
      { slug: "valid-anagram", estimatedMinutes: 15, prerequisiteSlug: "contains-duplicate" },
      { slug: "move-zeroes", estimatedMinutes: 20, prerequisiteSlug: "valid-anagram" },
      { slug: "majority-element", estimatedMinutes: 20, prerequisiteSlug: "move-zeroes" },
      {
        slug: "first-unique-character-in-a-string",
        estimatedMinutes: 20,
        prerequisiteSlug: "majority-element",
      },
      {
        slug: "single-number",
        estimatedMinutes: 15,
        prerequisiteSlug: "first-unique-character-in-a-string",
      },
      { slug: "find-pivot-index", estimatedMinutes: 20, prerequisiteSlug: "single-number" },
      {
        slug: "squares-of-a-sorted-array",
        estimatedMinutes: 20,
        prerequisiteSlug: "find-pivot-index",
      },
      {
        slug: "isomorphic-strings",
        estimatedMinutes: 20,
        prerequisiteSlug: "squares-of-a-sorted-array",
      },
      {
        slug: "product-of-array-except-self",
        estimatedMinutes: 30,
        prerequisiteSlug: "isomorphic-strings",
      },
      {
        slug: "group-anagrams",
        estimatedMinutes: 30,
        prerequisiteSlug: "product-of-array-except-self",
      },
      { slug: "top-k-frequent-elements", estimatedMinutes: 30, prerequisiteSlug: "group-anagrams" },
      {
        slug: "subarray-sum-equals-k",
        estimatedMinutes: 35,
        prerequisiteSlug: "top-k-frequent-elements",
      },
    ],
  },
  {
    slug: "stacks-and-searching",
    title: "Linear Structures & Binary Search",
    description:
      "Deep dive into stack mechanics, sliding windows, intervals, and logarithmic binary search paradigms.",
    category: "Core Problem Solving",
    difficulty: "EASY",
    problemSlugs: [
      { slug: "valid-parentheses", estimatedMinutes: 20, prerequisiteSlug: null },
      { slug: "binary-search", estimatedMinutes: 20, prerequisiteSlug: "valid-parentheses" },
      {
        slug: "longest-substring-without-repeating-characters",
        estimatedMinutes: 30,
        prerequisiteSlug: "binary-search",
      },
      {
        slug: "container-with-most-water",
        estimatedMinutes: 30,
        prerequisiteSlug: "longest-substring-without-repeating-characters",
      },
      { slug: "three-sum", estimatedMinutes: 35, prerequisiteSlug: "container-with-most-water" },
      {
        slug: "search-in-rotated-sorted-array",
        estimatedMinutes: 30,
        prerequisiteSlug: "three-sum",
      },
      {
        slug: "find-minimum-in-rotated-sorted-array",
        estimatedMinutes: 25,
        prerequisiteSlug: "search-in-rotated-sorted-array",
      },
      {
        slug: "merge-intervals",
        estimatedMinutes: 30,
        prerequisiteSlug: "find-minimum-in-rotated-sorted-array",
      },
      {
        slug: "minimum-window-substring",
        estimatedMinutes: 45,
        prerequisiteSlug: "merge-intervals",
      },
      {
        slug: "largest-rectangle-in-histogram",
        estimatedMinutes: 45,
        prerequisiteSlug: "minimum-window-substring",
      },
      {
        slug: "median-of-two-sorted-arrays",
        estimatedMinutes: 50,
        prerequisiteSlug: "largest-rectangle-in-histogram",
      },
    ],
  },
  {
    slug: "dynamic-programming-mastery",
    title: "Dynamic Programming & Optimization",
    description:
      "From 1D state transitions to 2D subproblems: master recursion with memoization and bottom-up DP.",
    category: "Algorithmic Paradigms",
    difficulty: "MEDIUM",
    problemSlugs: [
      { slug: "climbing-stairs", estimatedMinutes: 20, prerequisiteSlug: null },
      {
        slug: "best-time-to-buy-and-sell-stock",
        estimatedMinutes: 20,
        prerequisiteSlug: "climbing-stairs",
      },
      {
        slug: "house-robber",
        estimatedMinutes: 25,
        prerequisiteSlug: "best-time-to-buy-and-sell-stock",
      },
      { slug: "coin-change", estimatedMinutes: 35, prerequisiteSlug: "house-robber" },
      { slug: "longest-common-subsequence", estimatedMinutes: 40, prerequisiteSlug: "coin-change" },
      {
        slug: "edit-distance",
        estimatedMinutes: 45,
        prerequisiteSlug: "longest-common-subsequence",
      },
    ],
  },
  {
    slug: "graphs-and-advanced",
    title: "Graph Traversal & Hard Optimization",
    description:
      "Tackle 2D grid matrix traversals and complex two-pointer optimization techniques.",
    category: "Advanced Algorithms",
    difficulty: "HARD",
    problemSlugs: [
      { slug: "number-of-islands", estimatedMinutes: 35, prerequisiteSlug: null },
      { slug: "rotting-oranges", estimatedMinutes: 35, prerequisiteSlug: "number-of-islands" },
      {
        slug: "longest-increasing-path-in-a-matrix",
        estimatedMinutes: 45,
        prerequisiteSlug: "rotting-oranges",
      },
      {
        slug: "trapping-rain-water",
        estimatedMinutes: 45,
        prerequisiteSlug: "longest-increasing-path-in-a-matrix",
      },
    ],
  },
];
