# Pattern-Based Coding Practice (Phase 19)

## Overview

The Pattern-Based Coding Practice system organizes algorithmic challenges around **25 foundational DSA patterns** so learners build transferable problem-solving intuition instead of memorizing isolated questions.

## Supported Patterns (25)

1. Arrays and Hashing (`arrays-and-hashing`)
2. Two Pointers (`two-pointers`)
3. Sliding Window (`sliding-window`)
4. Prefix Sum (`prefix-sum`)
5. Fast and Slow Pointers (`fast-and-slow-pointers`)
6. Binary Search (`binary-search`)
7. Linked Lists (`linked-lists`)
8. Stack (`stack`)
9. Monotonic Stack (`monotonic-stack`)
10. Queue and Deque (`queue-and-deque`)
11. Trees — BFS (`trees-bfs`)
12. Trees — DFS (`trees-dfs`)
13. Binary Search Trees (`binary-search-trees`)
14. Heap and Priority Queue (`heap-and-priority-queue`)
15. Backtracking (`backtracking`)
16. Graph Traversal (`graph-traversal`)
17. Topological Sort (`topological-sort`)
18. Union Find (`union-find`)
19. Dynamic Programming — 1D (`dynamic-programming-1d`)
20. Dynamic Programming — 2D (`dynamic-programming-2d`)
21. Greedy Algorithms (`greedy-algorithms`)
22. Intervals (`intervals`)
23. Trie (`trie`)
24. Bit Manipulation (`bit-manipulation`)
25. Mathematics (`mathematics`)

## Key Capabilities

- **Pattern Catalog (`apps/api/src/modules/patterns/patterns.catalog.ts`)**: Stores explanation, when-to-use, recognition techniques, common mistakes, time/space complexity, reusable templates, walkthroughs, and prerequisites.
- **Multi-Pattern Tagging**: Problems link to patterns via `ProblemPattern` with an optional `isPrimary` flag.
- **Spoiler Protection**: Pattern tags are hidden by default on `/problems` and `/problems/[slug]` during independent practice unless the user toggles **Reveal Pattern Spoilers** or **Reveal Pattern Hint**.
- **Pattern Mastery Dashboard**: Computes deterministic completion percentages, solved with/without hints, average attempts before acceptance, and frequently failed patterns.
