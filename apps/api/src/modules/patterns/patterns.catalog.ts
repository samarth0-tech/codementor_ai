import type { PatternTemplateDto } from "@codementor/shared";

export interface PatternCatalogEntry {
  slug: string;
  name: string;
  description: string;
  icon: string;
  howItWorks: string;
  whenToUse: string;
  recognitionTechniques: string[];
  commonMistakes: string[];
  timeComplexity: string;
  spaceComplexity: string;
  templates: PatternTemplateDto[];
  exampleWalkthrough: string;
  prerequisites: string[];
  orderIndex: number;
}

export const PATTERN_CATALOG: PatternCatalogEntry[] = [
  {
    slug: "arrays-and-hashing",
    name: "Arrays and Hashing",
    description:
      "Use hash maps and sets to achieve O(1) average lookups, frequency counting, and grouping.",
    icon: "grid",
    howItWorks:
      "Trade space for time by indexing seen elements, counts, or canonical keys in a hash table as you scan the array.",
    whenToUse:
      "Finding pairs/complements, detecting duplicates, counting frequencies, or grouping anagrams.",
    recognitionTechniques: [
      "Unsorted array where you need fast complement or existence checks",
      "Counting occurrences or checking permutations/anagrams",
      "Need to reduce an O(n^2) nested loop to O(n)",
    ],
    commonMistakes: [
      "Using the same element twice when looking up complements",
      "Mutating a map while iterating over it",
      "Forgetting hash collisions or unhashable keys (e.g., mutable arrays)",
    ],
    timeComplexity: "O(n) average",
    spaceComplexity: "O(n)",
    templates: [
      {
        language: "PYTHON",
        explanation: "Single-pass complement lookup with a dictionary.",
        code: `def two_sum_pattern(nums, target):
    seen = {}
    for i, x in enumerate(nums):
        if target - x in seen:
            return [seen[target - x], i]
        seen[x] = i
    return []`,
      },
      {
        language: "JAVASCRIPT",
        explanation: "Frequency map using JavaScript Map.",
        code: `function frequencyMap(arr) {
  const counts = new Map();
  for (const x of arr) {
    counts.set(x, (counts.get(x) ?? 0) + 1);
  }
  return counts;
}`,
      },
    ],
    exampleWalkthrough:
      "For nums = [2, 7, 11, 15], target = 9: at index 0 store 2 -> 0; at index 1 see 9 - 7 = 2 is in seen -> return [0, 1].",
    prerequisites: [],
    orderIndex: 1,
  },
  {
    slug: "two-pointers",
    name: "Two Pointers",
    description:
      "Coordinate two indices moving inward or in the same direction to avoid nested loops.",
    icon: "arrows-horizontal",
    howItWorks:
      "Maintain two pointers (left/right or slow/fast) and advance them based on a monotonic invariant.",
    whenToUse:
      "Sorted arrays, pair/triplet sums, palindrome checks, or in-place array partitioning.",
    recognitionTechniques: [
      "Input array is sorted or can be sorted first",
      "Comparing elements from both ends toward the center",
      "In-place deduplication or partitioning with O(1) extra space",
    ],
    commonMistakes: [
      "Off-by-one loop condition (left < right vs left <= right)",
      "Forgetting to skip duplicate values in 3Sum-style problems",
      "Applying inward pointers on unsorted data without sorting first",
    ],
    timeComplexity: "O(n) (or O(n log n) if sorting is required)",
    spaceComplexity: "O(1)",
    templates: [
      {
        language: "PYTHON",
        explanation: "Converging left and right pointers on a sorted array.",
        code: `def pair_sum_sorted(nums, target):
    l, r = 0, len(nums) - 1
    while l < r:
        s = nums[l] + nums[r]
        if s == target:
            return [l, r]
        if s < target:
            l += 1
        else:
            r -= 1
    return []`,
      },
    ],
    exampleWalkthrough:
      "On [1, 2, 4, 6, 8] with target 10: l=0, r=4 (1+8=9 < 10 -> l=1); l=1, r=4 (2+8=10 -> found).",
    prerequisites: ["arrays-and-hashing"],
    orderIndex: 2,
  },
  {
    slug: "sliding-window",
    name: "Sliding Window",
    description:
      "Maintain a dynamic or fixed-size contiguous subarray/substring window in linear time.",
    icon: "sliders",
    howItWorks:
      "Expand the right boundary to include new elements and shrink the left boundary whenever the window violates the constraint.",
    whenToUse:
      "Longest/shortest contiguous subarray or substring satisfying a sum, distinct count, or frequency condition.",
    recognitionTechniques: [
      "Keywords: contiguous subarray, substring, window of size k",
      "Optimization (max/min length) over contiguous ranges",
      "Window validity is monotonic as you expand or shrink",
    ],
    commonMistakes: [
      "Shrinking with `if` instead of `while` when multiple elements must be evicted",
      "Updating the best answer before restoring window validity",
      "Using sliding window when negative numbers break monotonicity",
    ],
    timeComplexity: "O(n)",
    spaceComplexity: "O(k) where k is alphabet/window state size",
    templates: [
      {
        language: "PYTHON",
        explanation: "Variable-size sliding window template.",
        code: `def longest_valid_window(s):
    l = 0
    best = 0
    state = {}
    for r, ch in enumerate(s):
        state[ch] = state.get(ch, 0) + 1
        while state[ch] > 1:  # window invalid condition
            state[s[l]] -= 1
            l += 1
        best = max(best, r - l + 1)
    return best`,
      },
    ],
    exampleWalkthrough:
      "For 'abcabcbb': expand r until duplicate 'a' at r=3, advance l past first 'a', tracking max length 3.",
    prerequisites: ["arrays-and-hashing", "two-pointers"],
    orderIndex: 3,
  },
  {
    slug: "prefix-sum",
    name: "Prefix Sum",
    description:
      "Precompute cumulative aggregates to answer range queries and subarray sum checks in O(1).",
    icon: "sigma",
    howItWorks:
      "Store prefix[i] = sum(nums[0..i-1]). Any range sum [l..r] is prefix[r+1] - prefix[l]. Combine with a hash map for target subarray sums.",
    whenToUse:
      "Multiple range sum queries, subarray sum equals k (especially with negatives), or 2D matrix region sums.",
    recognitionTechniques: [
      "Static array with many range sum or product queries",
      "Subarray sum equals k where negative numbers prevent sliding window",
      "Need difference arrays for batch range updates",
    ],
    commonMistakes: [
      "Forgetting to seed prefix count map with {0: 1} for empty prefix",
      "Off-by-one indexing between 0-based array and 1-based prefix array",
      "Integer overflow when summing large 32-bit integers",
    ],
    timeComplexity: "O(n) preprocessing, O(1) query",
    spaceComplexity: "O(n)",
    templates: [
      {
        language: "PYTHON",
        explanation: "Count subarrays summing to k using prefix sum + hash map.",
        code: `def subarray_sum_k(nums, k):
    counts = {0: 1}
    prefix = 0
    ans = 0
    for x in nums:
        prefix += x
        ans += counts.get(prefix - k, 0)
        counts[prefix] = counts.get(prefix, 0) + 1
    return ans`,
      },
    ],
    exampleWalkthrough:
      "For [1, 1, 1], k=2: prefixes are 1, 2, 3. At prefix=2, 2-2=0 is in counts (1); at prefix=3, 3-2=1 is in counts (1) -> total 2.",
    prerequisites: ["arrays-and-hashing"],
    orderIndex: 4,
  },
  {
    slug: "fast-and-slow-pointers",
    name: "Fast and Slow Pointers",
    description:
      "Advance two pointers at different speeds (1x and 2x) to detect cycles and midpoints.",
    icon: "gauge",
    howItWorks:
      "Slow moves 1 step per iteration while fast moves 2 steps. In a cycle they are guaranteed to meet; when fast reaches the end, slow is at the middle.",
    whenToUse:
      "Cycle detection in linked lists or state sequences, finding the middle node, or happy number checks.",
    recognitionTechniques: [
      "Linked list cycle or duplicate number in [1..n] treated as a functional graph",
      "Finding the middle element in a single pass without knowing length",
      "O(1) space requirement where a visited set is disallowed",
    ],
    commonMistakes: [
      "Not checking `fast && fast.next` before advancing `fast.next.next`",
      "Miscomputing the cycle entry point after the first meeting",
    ],
    timeComplexity: "O(n)",
    spaceComplexity: "O(1)",
    templates: [
      {
        language: "PYTHON",
        explanation: "Floyd's cycle detection.",
        code: `def has_cycle(head):
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
        if slow is fast:
            return True
    return False`,
      },
    ],
    exampleWalkthrough:
      "In 1 -> 2 -> 3 -> 4 -> 2: slow=(1,2,3,4), fast=(1,3,2,4) -> meet at node 4.",
    prerequisites: ["two-pointers", "linked-lists"],
    orderIndex: 5,
  },
  {
    slug: "binary-search",
    name: "Binary Search",
    description: "Halve the search space each step on sorted arrays or monotonic answer spaces.",
    icon: "search",
    howItWorks:
      "Pick a midpoint, evaluate a monotonic predicate, and discard the half that cannot contain the answer.",
    whenToUse:
      "Searching sorted arrays, finding boundaries (lower/upper bound), rotated sorted arrays, or minimizing/maximizing a feasible value.",
    recognitionTechniques: [
      "Sorted input or O(log n) time requirement",
      "Monotonic predicate f(x): false...false, true...true (binary search on answer)",
      "Finding first/last occurrence or peak element",
    ],
    commonMistakes: [
      "Infinite loop when mid = (lo + hi) // 2 and setting lo = mid",
      "Integer overflow in `(lo + hi) / 2` in C++/Java (use `lo + (hi - lo) / 2`)",
      "Wrong boundary condition `lo < hi` vs `lo <= hi`",
    ],
    timeComplexity: "O(log n) or O(n log(max - min))",
    spaceComplexity: "O(1)",
    templates: [
      {
        language: "PYTHON",
        explanation: "Lower-bound binary search for first true predicate.",
        code: `def first_true(lo, hi, ok):
    while lo < hi:
        mid = lo + (hi - lo) // 2
        if ok(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo`,
      },
    ],
    exampleWalkthrough: "Searching for 5 in [1, 3, 5, 7, 9]: mid=2 (val 5) matches immediately.",
    prerequisites: ["arrays-and-hashing"],
    orderIndex: 6,
  },
  {
    slug: "linked-lists",
    name: "Linked Lists",
    description:
      "Manipulate node pointers cleanly using dummy heads, reversal, and in-place splicing.",
    icon: "link",
    howItWorks:
      "Use a sentinel dummy node before head to unify edge cases, and carefully save `next` pointers before rewiring.",
    whenToUse:
      "Reversing lists or sublists, merging sorted lists, removing nth node from end, or LRU cache design.",
    recognitionTechniques: [
      "Pointer-based singly or doubly linked node structure",
      "In-place O(1) space node reordering",
    ],
    commonMistakes: [
      "Losing reference to the rest of the list before updating `curr.next`",
      "Null pointer dereference on empty or single-node lists",
      "Forgetting to terminate the tail with `null` (creating an accidental cycle)",
    ],
    timeComplexity: "O(n)",
    spaceComplexity: "O(1) iterative",
    templates: [
      {
        language: "PYTHON",
        explanation: "Iterative in-place reversal.",
        code: `def reverse_list(head):
    prev, curr = None, head
    while curr:
        nxt = curr.next
        curr.next = prev
        prev = curr
        curr = nxt
    return prev`,
      },
    ],
    exampleWalkthrough:
      "1 -> 2 -> 3: step 1 sets 1.next=None, prev=1; step 2 sets 2.next=1, prev=2; step 3 sets 3.next=2, prev=3.",
    prerequisites: [],
    orderIndex: 7,
  },
  {
    slug: "stack",
    name: "Stack",
    description:
      "Use LIFO ordering to match nested structures, evaluate expressions, and track state.",
    icon: "layers",
    howItWorks:
      "Push open/pending items onto a stack and pop when a matching closer or operator resolves them.",
    whenToUse:
      "Balanced parentheses, expression evaluation, undo/backtracking simulation, or decoding nested strings.",
    recognitionTechniques: [
      "Nested structures (brackets, HTML tags, function calls)",
      "Most recently seen unmatched element needs to be resolved first",
    ],
    commonMistakes: [
      "Popping from an empty stack without checking",
      "Forgetting to check that the stack is empty at the end",
    ],
    timeComplexity: "O(n)",
    spaceComplexity: "O(n)",
    templates: [
      {
        language: "PYTHON",
        explanation: "Bracket matching with a stack.",
        code: `def is_balanced(s):
    pairs = {')': '(', ']': '[', '}': '{'}
    st = []
    for ch in s:
        if ch in '([{':
            st.append(ch)
        elif not st or st.pop() != pairs.get(ch):
            return False
    return not st`,
      },
    ],
    exampleWalkthrough:
      "For '([])': push '(', push '[', pop '[' on ']', pop '(' on ')'. Stack empty -> True.",
    prerequisites: ["arrays-and-hashing"],
    orderIndex: 8,
  },
  {
    slug: "monotonic-stack",
    name: "Monotonic Stack",
    description:
      "Maintain a strictly increasing or decreasing stack to find next/previous greater or smaller elements in O(n).",
    icon: "bar-chart",
    howItWorks:
      "Before pushing element i, pop all elements from the stack that violate the monotonic order; each pop resolves the answer for that popped index.",
    whenToUse:
      "Next greater/smaller element, daily temperatures, largest rectangle in histogram, or trapping rain water.",
    recognitionTechniques: [
      "Looking for the nearest element to the left or right that is larger/smaller",
      "Each element is pushed and popped at most once -> amortized O(n)",
    ],
    commonMistakes: [
      "Storing values instead of indices when distance or width is needed",
      "Forgetting sentinel/flush pass at the end for remaining stack items",
    ],
    timeComplexity: "O(n)",
    spaceComplexity: "O(n)",
    templates: [
      {
        language: "PYTHON",
        explanation: "Next greater element to the right.",
        code: `def next_greater(nums):
    ans = [-1] * len(nums)
    st = []
    for i, x in enumerate(nums):
        while st and nums[st[-1]] < x:
            ans[st.pop()] = x
        st.append(i)
    return ans`,
      },
    ],
    exampleWalkthrough:
      "For [2, 1, 5]: push 0 (2), push 1 (1), at 2 (5): pop 1 -> ans[1]=5, pop 0 -> ans[0]=5, push 2.",
    prerequisites: ["stack"],
    orderIndex: 9,
  },
  {
    slug: "queue-and-deque",
    name: "Queue and Deque",
    description:
      "Use FIFO queues for level-order processing and monotonic deques for sliding window extrema.",
    icon: "list-ordered",
    howItWorks:
      "A queue processes items in arrival order; a double-ended queue (deque) lets you pop stale indices from the front and dominated values from the back.",
    whenToUse: "Sliding window maximum/minimum, task scheduling, rate limiters, or BFS traversal.",
    recognitionTechniques: [
      "FIFO ordering or streaming buffer",
      "Need max/min over a fixed-size sliding window in O(n)",
    ],
    commonMistakes: [
      "Using `list.pop(0)` in Python (O(n)) instead of `collections.deque.popleft()` (O(1))",
      "Forgetting to evict indices outside `[i - k + 1, i]` from the front of the deque",
    ],
    timeComplexity: "O(n)",
    spaceComplexity: "O(k)",
    templates: [
      {
        language: "PYTHON",
        explanation: "Sliding window maximum using a monotonic deque.",
        code: `from collections import deque

def max_sliding_window(nums, k):
    dq = deque()
    ans = []
    for i, x in enumerate(nums):
        while dq and dq[0] <= i - k:
            dq.popleft()
        while dq and nums[dq[-1]] <= x:
            dq.pop()
        dq.append(i)
        if i >= k - 1:
            ans.append(nums[dq[0]])
    return ans`,
      },
    ],
    exampleWalkthrough:
      "For [1, 3, -1, -3, 5] with k=3: deque maintains indices of decreasing values, yielding [3, 3, 5].",
    prerequisites: ["sliding-window", "stack"],
    orderIndex: 10,
  },
  {
    slug: "trees-bfs",
    name: "Trees — BFS",
    description:
      "Traverse trees level by level using a queue to compute depths, views, and level aggregates.",
    icon: "git-fork",
    howItWorks:
      "Snapshot `levelSize = len(queue)` at the start of each level so all nodes at depth d are processed before depth d+1.",
    whenToUse:
      "Level-order traversal, zigzag traversal, right-side view, or minimum depth of a binary tree.",
    recognitionTechniques: [
      "Output grouped by tree level or depth",
      "Shortest path / minimum depth from root to a target",
    ],
    commonMistakes: [
      "Not capturing `levelSize` before looping over the level",
      "Pushing null children into the queue",
    ],
    timeComplexity: "O(n)",
    spaceComplexity: "O(w) where w is max tree width",
    templates: [
      {
        language: "PYTHON",
        explanation: "Standard level-order BFS.",
        code: `from collections import deque

def level_order(root):
    if not root:
        return []
    q = deque([root])
    levels = []
    while q:
        level = []
        for _ in range(len(q)):
            node = q.popleft()
            level.append(node.val)
            if node.left: q.append(node.left)
            if node.right: q.append(node.right)
        levels.append(level)
    return levels`,
      },
    ],
    exampleWalkthrough: "Root 3 with children 9, 20: level 0 -> [3], level 1 -> [9, 20].",
    prerequisites: ["queue-and-deque"],
    orderIndex: 11,
  },
  {
    slug: "trees-dfs",
    name: "Trees — DFS",
    description:
      "Solve tree problems recursively using preorder, inorder, or postorder traversals.",
    icon: "network",
    howItWorks:
      "Decompose the problem at a node into results from its left and right subtrees, or pass state downward from parent to child.",
    whenToUse:
      "Tree height/diameter, path sums, lowest common ancestor, subtree checks, or tree serialization.",
    recognitionTechniques: [
      "Property depends on left/right subtree values (postorder)",
      "Root-to-leaf path accumulation (preorder)",
    ],
    commonMistakes: [
      "Confusing global best (e.g., diameter) with the return value passed to parent",
      "Missing base case for `node is None`",
    ],
    timeComplexity: "O(n)",
    spaceComplexity: "O(h) where h is tree height",
    templates: [
      {
        language: "PYTHON",
        explanation: "Bottom-up postorder DFS.",
        code: `def max_depth(root):
    if not root:
        return 0
    return 1 + max(max_depth(root.left), max_depth(root.right))`,
      },
    ],
    exampleWalkthrough:
      "Height of leaf is 1 + max(0, 0) = 1; parent returns 1 + max(leftH, rightH).",
    prerequisites: ["stack"],
    orderIndex: 12,
  },
  {
    slug: "binary-search-trees",
    name: "Binary Search Trees",
    description:
      "Leverage the BST ordering invariant (left < root < right) for O(h) search and sorted inorder traversal.",
    icon: "binary",
    howItWorks:
      "Prune half the tree at each step during search/LCA, or use inorder traversal to visit nodes in sorted order.",
    whenToUse:
      "Validate BST, kth smallest element, BST iterator, or lowest common ancestor in a BST.",
    recognitionTechniques: [
      "Tree satisfies BST ordering property",
      "Sorted order or range queries [low, high] on tree values",
    ],
    commonMistakes: [
      "Validating BST by only checking immediate children instead of (min, max) bounds",
      "Assuming BST is balanced (worst-case height is O(n))",
    ],
    timeComplexity: "O(h) search, O(n) traversal",
    spaceComplexity: "O(h)",
    templates: [
      {
        language: "PYTHON",
        explanation: "Validate BST using (low, high) value bounds.",
        code: `def is_valid_bst(node, low=float("-inf"), high=float("inf")):
    if not node:
        return True
    if not (low < node.val < high):
        return False
    return is_valid_bst(node.left, low, node.val) and is_valid_bst(node.right, node.val, high)`,
      },
    ],
    exampleWalkthrough:
      "At root 5, left subtree must be in (-inf, 5) and right subtree in (5, +inf).",
    prerequisites: ["trees-dfs", "binary-search"],
    orderIndex: 13,
  },
  {
    slug: "heap-and-priority-queue",
    name: "Heap and Priority Queue",
    description:
      "Efficiently track the top-k, smallest/largest elements, or merge k sorted streams in O(n log k).",
    icon: "triangle",
    howItWorks:
      "Maintain a min-heap of size k for k-largest (or max-heap for k-smallest), or two heaps for running median.",
    whenToUse:
      "Top-K frequent elements, Kth largest element, merge K sorted lists, or scheduling with priorities.",
    recognitionTechniques: [
      "Repeatedly need the minimum or maximum element dynamically",
      "Keywords: Kth largest/smallest, top K, median of stream",
    ],
    commonMistakes: [
      "Forgetting Python's `heapq` is a min-heap (negate values for max-heap)",
      "Sorting the entire array O(n log n) when O(n log k) heap suffices",
    ],
    timeComplexity: "O(n log k)",
    spaceComplexity: "O(k)",
    templates: [
      {
        language: "PYTHON",
        explanation: "Kth largest element with a size-k min-heap.",
        code: `import heapq

def kth_largest(nums, k):
    h = []
    for x in nums:
        heapq.heappush(h, x)
        if len(h) > k:
            heapq.heappop(h)
    return h[0]`,
      },
    ],
    exampleWalkthrough: "For [3,2,1,5,6,4], k=2: heap keeps [5, 6] -> root is 5.",
    prerequisites: ["arrays-and-hashing"],
    orderIndex: 14,
  },
  {
    slug: "backtracking",
    name: "Backtracking",
    description:
      "Explore all valid candidate configurations via DFS, pruning invalid branches and undoing choices.",
    icon: "git-branch",
    howItWorks:
      "Build a partial solution step by step, recurse to extend it, and pop/undo the choice upon returning.",
    whenToUse:
      "Subsets, permutations, combinations, N-Queens, Sudoku solver, or word search on a grid.",
    recognitionTechniques: [
      "Asked to return all valid combinations/permutations/partitions",
      "Small input constraints (n <= 20)",
    ],
    commonMistakes: [
      "Appending a reference to the mutable path instead of a copy (`path[:]`)",
      "Not sorting + skipping duplicates when unique combinations are required",
    ],
    timeComplexity: "Exponential (e.g., O(2^n) or O(n!))",
    spaceComplexity: "O(n) recursion depth",
    templates: [
      {
        language: "PYTHON",
        explanation: "Subsets backtracking template.",
        code: `def subsets(nums):
    res = []
    path = []
    def dfs(start):
        res.append(path[:])
        for i in range(start, len(nums)):
            path.append(nums[i])
            dfs(i + 1)
            path.pop()
    dfs(0)
    return res`,
      },
    ],
    exampleWalkthrough: "For [1, 2]: [] -> [1] -> [1, 2] -> backtrack -> [2].",
    prerequisites: ["trees-dfs"],
    orderIndex: 15,
  },
  {
    slug: "graph-traversal",
    name: "Graph Traversal",
    description:
      "Explore connected components, shortest unweighted paths, and grid regions with BFS and DFS.",
    icon: "share-2",
    howItWorks:
      "Represent relationships as an adjacency list or grid, track visited nodes to prevent infinite loops, and traverse with BFS (shortest path) or DFS (reachability).",
    whenToUse:
      "Number of islands, shortest path in unweighted graph/grid, cloning graphs, or bipartiteness.",
    recognitionTechniques: [
      "Explicit edges/nodes or 2D grid with 4/8-directional movement",
      "Reachability, connected components, or minimum steps",
    ],
    commonMistakes: [
      "Marking nodes visited on pop instead of on push in BFS (causes duplicate enqueues)",
      "Forgetting disconnected components in outer loop",
    ],
    timeComplexity: "O(V + E)",
    spaceComplexity: "O(V)",
    templates: [
      {
        language: "PYTHON",
        explanation: "Grid BFS shortest path template.",
        code: `from collections import deque

def grid_bfs(grid, sr, sc):
    R, C = len(grid), len(grid[0])
    q = deque([(sr, sc, 0)])
    seen = {(sr, sc)}
    while q:
        r, c, d = q.popleft()
        for dr, dc in ((1,0), (-1,0), (0,1), (0,-1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < R and 0 <= nc < C and (nr, nc) not in seen and grid[nr][nc] == 0:
                seen.add((nr, nc))
                q.append((nr, nc, d + 1))`,
      },
    ],
    exampleWalkthrough:
      "Start at (0,0) with distance 0, mark neighbors visited as they enter the queue.",
    prerequisites: ["trees-bfs", "trees-dfs"],
    orderIndex: 16,
  },
  {
    slug: "topological-sort",
    name: "Topological Sort",
    description:
      "Order directed acyclic graph (DAG) nodes so every dependency appears before its dependents.",
    icon: "workflow",
    howItWorks:
      "Kahn's algorithm: compute in-degrees, enqueue all 0-in-degree nodes, pop and decrement neighbors' in-degrees.",
    whenToUse:
      "Course prerequisites, build order, task scheduling with dependencies, or cycle detection in directed graphs.",
    recognitionTechniques: [
      "Directed graph with dependency / prerequisite ordering",
      "Detecting if a valid linear ordering exists (no cycle)",
    ],
    commonMistakes: [
      "Forgetting to check `len(order) == numNodes` to detect cycles",
      "Reversing edge direction (prerequisite -> course vs course -> prerequisite)",
    ],
    timeComplexity: "O(V + E)",
    spaceComplexity: "O(V + E)",
    templates: [
      {
        language: "PYTHON",
        explanation: "Kahn's BFS topological sort.",
        code: `from collections import deque

def topo_sort(n, edges):
    adj = [[] for _ in range(n)]
    indeg = [0] * n
    for u, v in edges:
        adj[u].append(v)
        indeg[v] += 1
    q = deque(i for i in range(n) if indeg[i] == 0)
    order = []
    while q:
        u = q.popleft()
        order.append(u)
        for v in adj[u]:
            indeg[v] -= 1
            if indeg[v] == 0:
                q.append(v)
    return order if len(order) == n else []`,
      },
    ],
    exampleWalkthrough: "Edges 0->1, 0->2, 1->3: indeg[0]=0 starts, unlocks 1 and 2, then 3.",
    prerequisites: ["graph-traversal"],
    orderIndex: 17,
  },
  {
    slug: "union-find",
    name: "Union Find",
    description:
      "Maintain disjoint sets with path compression and union by rank for near-O(1) connectivity queries.",
    icon: "link-2",
    howItWorks:
      "Each component has a representative root; `find` flattens paths and `union` merges smaller trees into larger ones.",
    whenToUse:
      "Dynamic connectivity, Kruskal's MST, redundant connection detection, or grouping accounts/components.",
    recognitionTechniques: [
      "Undirected edges arriving dynamically",
      "Checking if two elements belong to the same component or counting components",
    ],
    commonMistakes: [
      "Omitting path compression or union by rank/size",
      "Decrementing component count even when `find(u) == find(v)`",
    ],
    timeComplexity: "O(alpha(n)) amortized per operation",
    spaceComplexity: "O(n)",
    templates: [
      {
        language: "PYTHON",
        explanation: "Disjoint Set Union with path compression and rank.",
        code: `class DSU:
    def __init__(self, n):
        self.p = list(range(n))
        self.r = [0] * n
    def find(self, x):
        while self.p[x] != x:
            self.p[x] = self.p[self.p[x]]
            x = self.p[x]
        return x
    def union(self, a, b):
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return False
        if self.r[ra] < self.r[rb]:
            ra, rb = rb, ra
        self.p[rb] = ra
        if self.r[ra] == self.r[rb]:
            self.r[ra] += 1
        return True`,
      },
    ],
    exampleWalkthrough:
      "Union(0,1), Union(1,2) -> find(0) == find(2). Union(0,2) returns False (cycle).",
    prerequisites: ["graph-traversal"],
    orderIndex: 18,
  },
  {
    slug: "dynamic-programming-1d",
    name: "Dynamic Programming — 1D",
    description:
      "Solve optimization and counting problems over a linear sequence using overlapping subproblems.",
    icon: "trending-up",
    howItWorks:
      "Define dp[i] as the answer for prefix/suffix ending at i, express the recurrence from earlier states, and optimize space to O(1) when possible.",
    whenToUse:
      "Climbing stairs, house robber, coin change, word break, or longest increasing subsequence.",
    recognitionTechniques: [
      "Counting ways or finding min/max over choices along an array",
      "Greedy fails because local choices affect future options",
    ],
    commonMistakes: [
      "Incorrect base cases (dp[0] vs dp[1])",
      "Iterating coin/item loops in wrong order (permutations vs combinations)",
    ],
    timeComplexity: "O(n) or O(n * k)",
    spaceComplexity: "O(n) or O(1)",
    templates: [
      {
        language: "PYTHON",
        explanation: "1D DP with O(1) space (House Robber pattern).",
        code: `def rob(nums):
    prev2 = prev1 = 0
    for x in nums:
        prev2, prev1 = prev1, max(prev1, prev2 + x)
    return prev1`,
      },
    ],
    exampleWalkthrough: "For [2, 7, 9, 3, 1]: dp becomes [2, 7, 11, 11, 12] -> 12.",
    prerequisites: ["arrays-and-hashing"],
    orderIndex: 19,
  },
  {
    slug: "dynamic-programming-2d",
    name: "Dynamic Programming — 2D",
    description:
      "Track two dimensions (two strings, grid coordinates, or index + capacity) in a DP table.",
    icon: "table",
    howItWorks:
      "Define dp[i][j] over two indices (e.g. prefix i of s1 and prefix j of s2, or row i col j) and transition from adjacent cells.",
    whenToUse:
      "Edit distance, longest common subsequence, 0/1 knapsack, unique grid paths, or regex matching.",
    recognitionTechniques: [
      "Comparing or aligning two sequences",
      "2D grid path counting/minimization, or knapsack with item index + remaining capacity",
    ],
    commonMistakes: [
      "Off-by-one table dimensions ((m+1) x (n+1) for empty string base cases)",
      "Wrong iteration order in space-optimized 1D knapsack (must iterate capacity backwards for 0/1)",
    ],
    timeComplexity: "O(m * n)",
    spaceComplexity: "O(m * n) or O(n)",
    templates: [
      {
        language: "PYTHON",
        explanation: "Longest Common Subsequence 2D DP.",
        code: `def lcs(a, b):
    m, n = len(a), len(b)
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if a[i - 1] == b[j - 1]:
                dp[i][j] = 1 + dp[i - 1][j - 1]
            else:
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])
    return dp[m][n]`,
      },
    ],
    exampleWalkthrough: "lcs('abcde', 'ace') builds a 6x4 table and finishes with dp[5][3] = 3.",
    prerequisites: ["dynamic-programming-1d"],
    orderIndex: 20,
  },
  {
    slug: "greedy-algorithms",
    name: "Greedy Algorithms",
    description:
      "Make locally optimal choices at each step when the greedy-choice property guarantees a global optimum.",
    icon: "zap",
    howItWorks:
      "Sort or scan elements and commit to the best immediate choice (e.g., earliest finish time, farthest reach) without backtracking.",
    whenToUse:
      "Jump game, gas station, activity selection, Huffman-style merging, or partition labels.",
    recognitionTechniques: [
      "Optimization problem where sorting reveals an exchange argument",
      "Track running maximum reach or minimum cost without needing full DP state",
    ],
    commonMistakes: [
      "Assuming greedy works without verifying an exchange argument (e.g., coin change with arbitrary denominations)",
      "Sorting by the wrong key (e.g., start time instead of end time for max non-overlapping intervals)",
    ],
    timeComplexity: "O(n) or O(n log n)",
    spaceComplexity: "O(1)",
    templates: [
      {
        language: "PYTHON",
        explanation: "Greedy farthest reach (Jump Game).",
        code: `def can_jump(nums):
    reach = 0
    for i, jump in enumerate(nums):
        if i > reach:
            return False
        reach = max(reach, i + jump)
    return True`,
      },
    ],
    exampleWalkthrough: "For [2, 3, 1, 1, 4]: reach grows 2 -> 4 >= last index -> True.",
    prerequisites: ["arrays-and-hashing"],
    orderIndex: 21,
  },
  {
    slug: "intervals",
    name: "Intervals",
    description:
      "Sort intervals by start or end time to merge overlaps, insert ranges, and count concurrent events.",
    icon: "calendar-range",
    howItWorks:
      "Sort intervals, then compare the current interval's start with the previous interval's end to decide whether to merge or start a new group.",
    whenToUse:
      "Merge intervals, insert interval, meeting rooms, or minimum arrows to burst balloons.",
    recognitionTechniques: [
      "Input consists of [start, end] pairs",
      "Overlap condition: a.start <= b.end and b.start <= a.end",
    ],
    commonMistakes: [
      "Forgetting to sort intervals before scanning",
      "Using `<` instead of `<=` when touching endpoints count as overlapping (or vice versa)",
    ],
    timeComplexity: "O(n log n)",
    spaceComplexity: "O(n)",
    templates: [
      {
        language: "PYTHON",
        explanation: "Merge overlapping intervals.",
        code: `def merge_intervals(intervals):
    intervals.sort(key=lambda x: x[0])
    merged = []
    for s, e in intervals:
        if not merged or merged[-1][1] < s:
            merged.append([s, e])
        else:
            merged[-1][1] = max(merged[-1][1], e)
    return merged`,
      },
    ],
    exampleWalkthrough: "[[1,3],[2,6],[8,10]] -> [1,3] merges with [2,6] to [1,6], then [8,10].",
    prerequisites: ["greedy-algorithms"],
    orderIndex: 22,
  },
  {
    slug: "trie",
    name: "Trie",
    description:
      "Index strings by character prefixes in a tree for O(L) prefix search and autocomplete.",
    icon: "folder-tree",
    howItWorks:
      "Each edge represents a character and each node marks whether a complete word ends there.",
    whenToUse:
      "Autocomplete, word dictionary with wildcards, word search II on a board, or longest common prefix.",
    recognitionTechniques: [
      "Many prefix queries across a dictionary of strings",
      "Pruning grid DFS early when a prefix does not exist",
    ],
    commonMistakes: [
      "Forgetting `isEnd` flag (returning true for a prefix that is not a complete word)",
      "Allocating 26-element arrays when a dictionary saves memory for sparse alphabets",
    ],
    timeComplexity: "O(L) per insert/search where L is word length",
    spaceComplexity: "O(total characters)",
    templates: [
      {
        language: "PYTHON",
        explanation: "Trie node and insert/search.",
        code: `class TrieNode:
    def __init__(self):
        self.children = {}
        self.end = False

class Trie:
    def __init__(self):
        self.root = TrieNode()
    def insert(self, word):
        cur = self.root
        for ch in word:
            cur = cur.children.setdefault(ch, TrieNode())
        cur.end = True
    def search(self, word):
        cur = self.root
        for ch in word:
            if ch not in cur.children:
                return False
            cur = cur.children[ch]
        return cur.end`,
      },
    ],
    exampleWalkthrough:
      "Insert 'app' and 'apple': shared 'a->p->p' path, 'p' has end=True, 'e' has end=True.",
    prerequisites: ["trees-dfs", "arrays-and-hashing"],
    orderIndex: 23,
  },
  {
    slug: "bit-manipulation",
    name: "Bit Manipulation",
    description:
      "Exploit bitwise operators (XOR, AND, OR, shifts) for O(1) space state and parity tricks.",
    icon: "cpu",
    howItWorks:
      "Use `x ^ x = 0` to cancel pairs, `x & (x - 1)` to clear the lowest set bit, and bitmasks to represent small subsets.",
    whenToUse: "Single number problems, counting set bits, power-of-two checks, or bitmask DP.",
    recognitionTechniques: [
      "O(1) space requirement on integer arrays with duplicates",
      "Subset representation for n <= 20",
    ],
    commonMistakes: [
      "Operator precedence bugs (always parenthesize `(x & 1) == 0`)",
      "Signed vs unsigned right shift in Java/JS (`>>` vs `>>>`)",
    ],
    timeComplexity: "O(n) or O(number of bits)",
    spaceComplexity: "O(1)",
    templates: [
      {
        language: "PYTHON",
        explanation: "Brian Kernighan's set-bit counter.",
        code: `def count_bits(n):
    count = 0
    while n:
        n &= n - 1
        count += 1
    return count`,
      },
    ],
    exampleWalkthrough: "n=13 (1101): 1101 -> 1100 -> 1000 -> 0000 (3 set bits).",
    prerequisites: [],
    orderIndex: 24,
  },
  {
    slug: "mathematics",
    name: "Mathematics",
    description:
      "Apply number theory, modular arithmetic, GCD, primes, and combinatorics for exact O(log n) or O(sqrt(n)) solutions.",
    icon: "calculator",
    howItWorks:
      "Use Euclidean GCD, fast modular exponentiation, Sieve of Eratosthenes, or algebraic identities instead of brute force.",
    whenToUse:
      "Prime generation, modular power, GCD/LCM, combinatorics, or matrix/digit manipulation.",
    recognitionTechniques: [
      "Large constraints (n up to 10^9 or 10^18) where O(n) is too slow",
      "Output modulo 10^9 + 7",
    ],
    commonMistakes: [
      "Forgetting to take modulo at intermediate multiplications",
      "Using floating-point math where exact integer division is needed",
    ],
    timeComplexity: "O(log n) or O(n log log n) for sieve",
    spaceComplexity: "O(1) or O(n)",
    templates: [
      {
        language: "PYTHON",
        explanation: "Euclidean GCD and modular exponentiation.",
        code: `def gcd(a, b):
    while b:
        a, b = b, a % b
    return a

def mod_pow(base, exp, mod):
    res = 1
    base %= mod
    while exp > 0:
        if exp & 1:
            res = (res * base) % mod
        base = (base * base) % mod
        exp >>= 1
    return res`,
      },
    ],
    exampleWalkthrough: "gcd(48, 18) -> gcd(18, 12) -> gcd(12, 6) -> gcd(6, 0) = 6.",
    prerequisites: [],
    orderIndex: 25,
  },
];
