# Question Validation Report — 25-Question Pilot Release

## Target vs Actual Summary

| Metric                                    | Target | Actual (Seeded & Reference-Verified) |
| ----------------------------------------- | -----: | -----------------------------------: |
| Total questions                           |     25 |                                   25 |
| Easy                                      |     10 |                                   10 |
| Medium                                    |     10 |                                   10 |
| Hard                                      |      5 |                                    5 |
| Questions with verified reference outputs |     25 |                                   25 |
| Questions with 5 progressive hints        |     25 |                                   25 |
| Unresolved validation errors (unit suite) |      0 |                                    0 |

> Note: All 25 pilot problems were verified by `apps/api/tests/seed.test.ts` (54 tests passing), proving every sample and hidden test case matches its deterministic `reference()` implementation, has >= 2 sample and >= 3 hidden cases, valid pattern mapping, editorial, and 5 progressive hints. Live Judge0/Piston execution against a running PostgreSQL instance should be run in CI/staging via `npm run db:seed -w @codementor/api`.

## Pilot Problem Inventory

| #   | Slug                                | Title                             | Primary Pattern           | Difficulty | Cases (Sample/Hidden) | Hints | Status   |
| --- | ----------------------------------- | --------------------------------- | ------------------------- | ---------- | --------------------- | ----- | -------- |
| 1   | `two-sum`                           | Two Sum                           | `arrays-and-hashing`      | EASY       | 2 / 3                 | 5     | Verified |
| 2   | `valid-parentheses`                 | Valid Parentheses                 | `stack`                   | EASY       | 2 / 3                 | 5     | Verified |
| 3   | `reverse-words`                     | Reverse Words                     | `two-pointers`            | EASY       | 2 / 3                 | 5     | Verified |
| 4   | `binary-search`                     | Binary Search                     | `binary-search`           | EASY       | 2 / 3                 | 5     | Verified |
| 5   | `climbing-stairs`                   | Climbing Stairs                   | `dynamic-programming-1d`  | EASY       | 2 / 3                 | 5     | Verified |
| 6   | `subarray-sum-zero-check`           | Zero Sum Subarray Check           | `prefix-sum`              | EASY       | 2 / 3                 | 5     | Verified |
| 7   | `max-consecutive-ones-flip`         | Longest Run With One Flip         | `sliding-window`          | EASY       | 2 / 3                 | 5     | Verified |
| 8   | `valid-palindrome-alphanumeric`     | Alphanumeric Palindrome Check     | `two-pointers`            | EASY       | 2 / 3                 | 5     | Verified |
| 9   | `missing-xor-number`                | Single Missing Value              | `bit-manipulation`        | EASY       | 2 / 3                 | 5     | Verified |
| 10  | `merge-overlapping-intervals-count` | Merged Interval Count             | `intervals`               | EASY       | 2 / 3                 | 5     | Verified |
| 11  | `maximum-subarray`                  | Maximum Subarray                  | `dynamic-programming-1d`  | MEDIUM     | 2 / 3                 | 5     | Verified |
| 12  | `longest-common-subsequence`        | Longest Common Subsequence        | `dynamic-programming-2d`  | MEDIUM     | 2 / 3                 | 5     | Verified |
| 13  | `number-of-islands`                 | Number of Islands                 | `graph-traversal`         | MEDIUM     | 2 / 3                 | 5     | Verified |
| 14  | `coin-change`                       | Coin Change                       | `dynamic-programming-1d`  | MEDIUM     | 2 / 3                 | 5     | Verified |
| 15  | `longest-substring-unique`          | Longest Unique Substring          | `sliding-window`          | MEDIUM     | 2 / 3                 | 5     | Verified |
| 16  | `next-greater-element-right`        | Next Greater Element to the Right | `monotonic-stack`         | MEDIUM     | 2 / 3                 | 5     | Verified |
| 17  | `course-schedule-order`             | Dependency Build Feasibility      | `topological-sort`        | MEDIUM     | 2 / 3                 | 5     | Verified |
| 18  | `house-robber-circle`               | Non-Adjacent Maximum Sum          | `dynamic-programming-1d`  | MEDIUM     | 2 / 3                 | 5     | Verified |
| 19  | `kth-largest-stream`                | Kth Largest Element               | `heap-and-priority-queue` | MEDIUM     | 2 / 3                 | 5     | Verified |
| 20  | `generate-subsets-unique`           | Subsets Count With Target Sum     | `backtracking`            | MEDIUM     | 2 / 3                 | 5     | Verified |
| 21  | `trapping-rain-water`               | Trapping Rain Water               | `two-pointers`            | HARD       | 2 / 3                 | 5     | Verified |
| 22  | `sliding-window-maximum-deque`      | Sliding Window Maximum            | `queue-and-deque`         | HARD       | 2 / 3                 | 5     | Verified |
| 23  | `edit-distance-strings`             | Minimum Edit Distance             | `dynamic-programming-2d`  | HARD       | 2 / 3                 | 5     | Verified |
| 24  | `union-find-redundant-edge`         | Redundant Connection in Tree      | `union-find`              | HARD       | 2 / 3                 | 5     | Verified |
| 25  | `trie-prefix-count`                 | Prefix Dictionary Queries         | `trie`                    | HARD       | 2 / 3                 | 5     | Verified |
