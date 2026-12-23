// The NeetCode 150 problem list, grouped the way NeetCode groups it. Slugs and titles are
// LeetCode's, because that's where most problems link.

export interface NeetCode150Problem {
  /** LeetCode's slug, which also identifies the problem when it's checked off. */
  slug: string;
  title: string;
  /** NeetCode's slug, only on problems that need a paid LeetCode subscription. They link to NeetCode's free version. */
  freeNeetCodeSlug?: string;
}

export interface NeetCode150Category {
  name: string;
  problems: NeetCode150Problem[];
}

export const NEETCODE_150: readonly NeetCode150Category[] = [
  {
    name: "Arrays & Hashing",
    problems: [
      { slug: "contains-duplicate", title: "Contains Duplicate" },
      { slug: "valid-anagram", title: "Valid Anagram" },
      { slug: "two-sum", title: "Two Sum" },
      { slug: "group-anagrams", title: "Group Anagrams" },
      { slug: "top-k-frequent-elements", title: "Top K Frequent Elements" },
      { slug: "product-of-array-except-self", title: "Product of Array Except Self" },
      { slug: "valid-sudoku", title: "Valid Sudoku" },
      { slug: "encode-and-decode-strings", title: "Encode and Decode Strings", freeNeetCodeSlug: "string-encode-and-decode" },
      { slug: "longest-consecutive-sequence", title: "Longest Consecutive Sequence" },
    ],
  },
  {
    name: "Two Pointers",
    problems: [
      { slug: "valid-palindrome", title: "Valid Palindrome" },
      { slug: "two-sum-ii-input-array-is-sorted", title: "Two Sum II - Input Array Is Sorted" },
      { slug: "3sum", title: "3Sum" },
      { slug: "container-with-most-water", title: "Container With Most Water" },
      { slug: "trapping-rain-water", title: "Trapping Rain Water" },
    ],
  },
  {
    name: "Sliding Window",
    problems: [
      { slug: "best-time-to-buy-and-sell-stock", title: "Best Time to Buy and Sell Stock" },
      { slug: "longest-substring-without-repeating-characters", title: "Longest Substring Without Repeating Characters" },
      { slug: "longest-repeating-character-replacement", title: "Longest Repeating Character Replacement" },
      { slug: "permutation-in-string", title: "Permutation in String" },
      { slug: "minimum-window-substring", title: "Minimum Window Substring" },
      { slug: "sliding-window-maximum", title: "Sliding Window Maximum" },
    ],
  },
  {
    name: "Stack",
    problems: [
      { slug: "valid-parentheses", title: "Valid Parentheses" },
      { slug: "min-stack", title: "Min Stack" },
      { slug: "evaluate-reverse-polish-notation", title: "Evaluate Reverse Polish Notation" },
      { slug: "generate-parentheses", title: "Generate Parentheses" },
      { slug: "daily-temperatures", title: "Daily Temperatures" },
      { slug: "car-fleet", title: "Car Fleet" },
      { slug: "largest-rectangle-in-histogram", title: "Largest Rectangle in Histogram" },
    ],
  },
  {
    name: "Binary Search",
    problems: [
      { slug: "binary-search", title: "Binary Search" },
      { slug: "search-a-2d-matrix", title: "Search a 2D Matrix" },
      { slug: "koko-eating-bananas", title: "Koko Eating Bananas" },
      { slug: "find-minimum-in-rotated-sorted-array", title: "Find Minimum in Rotated Sorted Array" },
      { slug: "search-in-rotated-sorted-array", title: "Search in Rotated Sorted Array" },
      { slug: "time-based-key-value-store", title: "Time Based Key-Value Store" },
      { slug: "median-of-two-sorted-arrays", title: "Median of Two Sorted Arrays" },
    ],
  },
  {
    name: "Linked List",
    problems: [
      { slug: "reverse-linked-list", title: "Reverse Linked List" },
      { slug: "merge-two-sorted-lists", title: "Merge Two Sorted Lists" },
      { slug: "reorder-list", title: "Reorder List" },
      { slug: "remove-nth-node-from-end-of-list", title: "Remove Nth Node From End of List" },
      { slug: "copy-list-with-random-pointer", title: "Copy List with Random Pointer" },
      { slug: "add-two-numbers", title: "Add Two Numbers" },
      { slug: "linked-list-cycle", title: "Linked List Cycle" },
      { slug: "find-the-duplicate-number", title: "Find the Duplicate Number" },
      { slug: "lru-cache", title: "LRU Cache" },
      { slug: "merge-k-sorted-lists", title: "Merge k Sorted Lists" },
      { slug: "reverse-nodes-in-k-group", title: "Reverse Nodes in k-Group" },
    ],
  },
  {
    name: "Trees",
    problems: [
      { slug: "invert-binary-tree", title: "Invert Binary Tree" },
      { slug: "maximum-depth-of-binary-tree", title: "Maximum Depth of Binary Tree" },
      { slug: "diameter-of-binary-tree", title: "Diameter of Binary Tree" },
      { slug: "balanced-binary-tree", title: "Balanced Binary Tree" },
      { slug: "same-tree", title: "Same Tree" },
      { slug: "subtree-of-another-tree", title: "Subtree of Another Tree" },
      { slug: "lowest-common-ancestor-of-a-binary-search-tree", title: "Lowest Common Ancestor of a Binary Search Tree" },
      { slug: "binary-tree-level-order-traversal", title: "Binary Tree Level Order Traversal" },
      { slug: "binary-tree-right-side-view", title: "Binary Tree Right Side View" },
      { slug: "count-good-nodes-in-binary-tree", title: "Count Good Nodes in Binary Tree" },
      { slug: "validate-binary-search-tree", title: "Validate Binary Search Tree" },
      { slug: "kth-smallest-element-in-a-bst", title: "Kth Smallest Element in a BST" },
      { slug: "construct-binary-tree-from-preorder-and-inorder-traversal", title: "Construct Binary Tree from Preorder and Inorder Traversal" },
      { slug: "binary-tree-maximum-path-sum", title: "Binary Tree Maximum Path Sum" },
      { slug: "serialize-and-deserialize-binary-tree", title: "Serialize and Deserialize Binary Tree" },
    ],
  },
  {
    name: "Heap / Priority Queue",
    problems: [
      { slug: "kth-largest-element-in-a-stream", title: "Kth Largest Element in a Stream" },
      { slug: "last-stone-weight", title: "Last Stone Weight" },
      { slug: "k-closest-points-to-origin", title: "K Closest Points to Origin" },
      { slug: "kth-largest-element-in-an-array", title: "Kth Largest Element in an Array" },
      { slug: "task-scheduler", title: "Task Scheduler" },
      { slug: "design-twitter", title: "Design Twitter" },
      { slug: "find-median-from-data-stream", title: "Find Median from Data Stream" },
    ],
  },
  {
    name: "Backtracking",
    problems: [
      { slug: "subsets", title: "Subsets" },
      { slug: "combination-sum", title: "Combination Sum" },
      { slug: "permutations", title: "Permutations" },
      { slug: "subsets-ii", title: "Subsets II" },
      { slug: "combination-sum-ii", title: "Combination Sum II" },
      { slug: "word-search", title: "Word Search" },
      { slug: "palindrome-partitioning", title: "Palindrome Partitioning" },
      { slug: "letter-combinations-of-a-phone-number", title: "Letter Combinations of a Phone Number" },
      { slug: "n-queens", title: "N-Queens" },
    ],
  },
  {
    name: "Tries",
    problems: [
      { slug: "implement-trie-prefix-tree", title: "Implement Trie (Prefix Tree)" },
      { slug: "design-add-and-search-words-data-structure", title: "Design Add and Search Words Data Structure" },
      { slug: "word-search-ii", title: "Word Search II" },
    ],
  },
  {
    name: "Graphs",
    problems: [
      { slug: "number-of-islands", title: "Number of Islands" },
      { slug: "clone-graph", title: "Clone Graph" },
      { slug: "max-area-of-island", title: "Max Area of Island" },
      { slug: "pacific-atlantic-water-flow", title: "Pacific Atlantic Water Flow" },
      { slug: "surrounded-regions", title: "Surrounded Regions" },
      { slug: "rotting-oranges", title: "Rotting Oranges" },
      { slug: "walls-and-gates", title: "Walls and Gates", freeNeetCodeSlug: "islands-and-treasure" },
      { slug: "course-schedule", title: "Course Schedule" },
      { slug: "course-schedule-ii", title: "Course Schedule II" },
      { slug: "redundant-connection", title: "Redundant Connection" },
      { slug: "number-of-connected-components-in-an-undirected-graph", title: "Number of Connected Components in an Undirected Graph", freeNeetCodeSlug: "count-connected-components" },
      { slug: "graph-valid-tree", title: "Graph Valid Tree", freeNeetCodeSlug: "valid-tree" },
      { slug: "word-ladder", title: "Word Ladder" },
    ],
  },
  {
    name: "Advanced Graphs",
    problems: [
      { slug: "reconstruct-itinerary", title: "Reconstruct Itinerary" },
      { slug: "min-cost-to-connect-all-points", title: "Min Cost to Connect All Points" },
      { slug: "network-delay-time", title: "Network Delay Time" },
      { slug: "swim-in-rising-water", title: "Swim in Rising Water" },
      { slug: "alien-dictionary", title: "Alien Dictionary", freeNeetCodeSlug: "foreign-dictionary" },
      { slug: "cheapest-flights-within-k-stops", title: "Cheapest Flights Within K Stops" },
    ],
  },
  {
    name: "1-D Dynamic Programming",
    problems: [
      { slug: "climbing-stairs", title: "Climbing Stairs" },
      { slug: "min-cost-climbing-stairs", title: "Min Cost Climbing Stairs" },
      { slug: "house-robber", title: "House Robber" },
      { slug: "house-robber-ii", title: "House Robber II" },
      { slug: "longest-palindromic-substring", title: "Longest Palindromic Substring" },
      { slug: "palindromic-substrings", title: "Palindromic Substrings" },
      { slug: "decode-ways", title: "Decode Ways" },
      { slug: "coin-change", title: "Coin Change" },
      { slug: "maximum-product-subarray", title: "Maximum Product Subarray" },
      { slug: "word-break", title: "Word Break" },
      { slug: "longest-increasing-subsequence", title: "Longest Increasing Subsequence" },
      { slug: "partition-equal-subset-sum", title: "Partition Equal Subset Sum" },
    ],
  },
  {
    name: "2-D Dynamic Programming",
    problems: [
      { slug: "unique-paths", title: "Unique Paths" },
      { slug: "longest-common-subsequence", title: "Longest Common Subsequence" },
      { slug: "best-time-to-buy-and-sell-stock-with-cooldown", title: "Best Time to Buy and Sell Stock with Cooldown" },
      { slug: "coin-change-ii", title: "Coin Change II" },
      { slug: "target-sum", title: "Target Sum" },
      { slug: "interleaving-string", title: "Interleaving String" },
      { slug: "longest-increasing-path-in-a-matrix", title: "Longest Increasing Path in a Matrix" },
      { slug: "distinct-subsequences", title: "Distinct Subsequences" },
      { slug: "edit-distance", title: "Edit Distance" },
      { slug: "burst-balloons", title: "Burst Balloons" },
      { slug: "regular-expression-matching", title: "Regular Expression Matching" },
    ],
  },
  {
    name: "Greedy",
    problems: [
      { slug: "maximum-subarray", title: "Maximum Subarray" },
      { slug: "jump-game", title: "Jump Game" },
      { slug: "jump-game-ii", title: "Jump Game II" },
      { slug: "gas-station", title: "Gas Station" },
      { slug: "hand-of-straights", title: "Hand of Straights" },
      { slug: "merge-triplets-to-form-target-triplet", title: "Merge Triplets to Form Target Triplet" },
      { slug: "partition-labels", title: "Partition Labels" },
      { slug: "valid-parenthesis-string", title: "Valid Parenthesis String" },
    ],
  },
  {
    name: "Intervals",
    problems: [
      { slug: "insert-interval", title: "Insert Interval" },
      { slug: "merge-intervals", title: "Merge Intervals" },
      { slug: "non-overlapping-intervals", title: "Non-overlapping Intervals" },
      { slug: "meeting-rooms", title: "Meeting Rooms", freeNeetCodeSlug: "meeting-schedule" },
      { slug: "meeting-rooms-ii", title: "Meeting Rooms II", freeNeetCodeSlug: "meeting-schedule-ii" },
      { slug: "minimum-interval-to-include-each-query", title: "Minimum Interval to Include Each Query" },
    ],
  },
  {
    name: "Math & Geometry",
    problems: [
      { slug: "rotate-image", title: "Rotate Image" },
      { slug: "spiral-matrix", title: "Spiral Matrix" },
      { slug: "set-matrix-zeroes", title: "Set Matrix Zeroes" },
      { slug: "happy-number", title: "Happy Number" },
      { slug: "plus-one", title: "Plus One" },
      { slug: "powx-n", title: "Pow(x, n)" },
      { slug: "multiply-strings", title: "Multiply Strings" },
      { slug: "detect-squares", title: "Detect Squares" },
    ],
  },
  {
    name: "Bit Manipulation",
    problems: [
      { slug: "single-number", title: "Single Number" },
      { slug: "number-of-1-bits", title: "Number of 1 Bits" },
      { slug: "counting-bits", title: "Counting Bits" },
      { slug: "reverse-bits", title: "Reverse Bits" },
      { slug: "missing-number", title: "Missing Number" },
      { slug: "sum-of-two-integers", title: "Sum of Two Integers" },
      { slug: "reverse-integer", title: "Reverse Integer" },
    ],
  },
];

export function isNeetCode150Problem(slug: string): boolean {
  return NEETCODE_150.some((category) => category.problems.some((p) => p.slug === slug));
}

/** Where to practise a problem for free: LeetCode, or NeetCode if LeetCode's version is paid. */
export function problemUrl({ slug, freeNeetCodeSlug }: NeetCode150Problem): string {
  return freeNeetCodeSlug
    ? `https://neetcode.io/problems/${freeNeetCodeSlug}/question`
    : `https://leetcode.com/problems/${slug}/`;
}
