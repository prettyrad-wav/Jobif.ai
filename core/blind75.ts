// The Blind 75 problem list, grouped and ordered the way NeetCode's Blind 75 page groups them.
// Slugs are NeetCode's own (they often differ from LeetCode's), checked against neetcode.io/sitemap.xml.

export interface Blind75Category {
  name: string;
  problems: { slug: string; title: string }[];
}

export const BLIND_75: readonly Blind75Category[] = [
  {
    name: "Arrays & Hashing",
    problems: [
      { slug: "duplicate-integer", title: "Contains Duplicate" },
      { slug: "is-anagram", title: "Valid Anagram" },
      { slug: "two-integer-sum", title: "Two Sum" },
      { slug: "anagram-groups", title: "Group Anagrams" },
      { slug: "top-k-elements-in-list", title: "Top K Frequent Elements" },
      { slug: "string-encode-and-decode", title: "Encode and Decode Strings" },
      { slug: "products-of-array-discluding-self", title: "Product of Array Except Self" },
      { slug: "longest-consecutive-sequence", title: "Longest Consecutive Sequence" },
    ],
  },
  {
    name: "Two Pointers",
    problems: [
      { slug: "is-palindrome", title: "Valid Palindrome" },
      { slug: "three-integer-sum", title: "3Sum" },
      { slug: "max-water-container", title: "Container With Most Water" },
    ],
  },
  {
    name: "Sliding Window",
    problems: [
      { slug: "buy-and-sell-crypto", title: "Best Time to Buy and Sell Stock" },
      { slug: "longest-substring-without-duplicates", title: "Longest Substring Without Repeating Characters" },
      { slug: "longest-repeating-substring-with-replacement", title: "Longest Repeating Character Replacement" },
      { slug: "minimum-window-with-characters", title: "Minimum Window Substring" },
    ],
  },
  {
    name: "Stack",
    problems: [{ slug: "validate-parentheses", title: "Valid Parentheses" }],
  },
  {
    name: "Binary Search",
    problems: [
      { slug: "find-minimum-in-rotated-sorted-array", title: "Find Minimum in Rotated Sorted Array" },
      { slug: "find-target-in-rotated-sorted-array", title: "Search in Rotated Sorted Array" },
    ],
  },
  {
    name: "Linked List",
    problems: [
      { slug: "reverse-a-linked-list", title: "Reverse Linked List" },
      { slug: "merge-two-sorted-linked-lists", title: "Merge Two Sorted Lists" },
      { slug: "linked-list-cycle-detection", title: "Linked List Cycle" },
      { slug: "reorder-linked-list", title: "Reorder List" },
      { slug: "remove-node-from-end-of-linked-list", title: "Remove Nth Node From End of List" },
      { slug: "merge-k-sorted-linked-lists", title: "Merge K Sorted Lists" },
    ],
  },
  {
    name: "Trees",
    problems: [
      { slug: "invert-a-binary-tree", title: "Invert Binary Tree" },
      { slug: "depth-of-binary-tree", title: "Maximum Depth of Binary Tree" },
      { slug: "same-binary-tree", title: "Same Tree" },
      { slug: "subtree-of-a-binary-tree", title: "Subtree of Another Tree" },
      { slug: "lowest-common-ancestor-in-binary-search-tree", title: "Lowest Common Ancestor of a Binary Search Tree" },
      { slug: "level-order-traversal-of-binary-tree", title: "Binary Tree Level Order Traversal" },
      { slug: "valid-binary-search-tree", title: "Validate Binary Search Tree" },
      { slug: "kth-smallest-integer-in-bst", title: "Kth Smallest Element in a BST" },
      { slug: "binary-tree-from-preorder-and-inorder-traversal", title: "Construct Binary Tree from Preorder and Inorder Traversal" },
      { slug: "binary-tree-maximum-path-sum", title: "Binary Tree Maximum Path Sum" },
      { slug: "serialize-and-deserialize-binary-tree", title: "Serialize and Deserialize Binary Tree" },
    ],
  },
  {
    name: "Heap / Priority Queue",
    problems: [{ slug: "find-median-in-a-data-stream", title: "Find Median from Data Stream" }],
  },
  {
    name: "Backtracking",
    problems: [
      { slug: "combination-target-sum", title: "Combination Sum" },
      { slug: "search-for-word", title: "Word Search" },
    ],
  },
  {
    name: "Tries",
    problems: [
      { slug: "implement-prefix-tree", title: "Implement Trie (Prefix Tree)" },
      { slug: "design-word-search-data-structure", title: "Design Add and Search Words Data Structure" },
      { slug: "search-for-word-ii", title: "Word Search II" },
    ],
  },
  {
    name: "Graphs",
    problems: [
      { slug: "count-number-of-islands", title: "Number of Islands" },
      { slug: "clone-graph", title: "Clone Graph" },
      { slug: "pacific-atlantic-water-flow", title: "Pacific Atlantic Water Flow" },
      { slug: "course-schedule", title: "Course Schedule" },
      { slug: "valid-tree", title: "Graph Valid Tree" },
      { slug: "count-connected-components", title: "Number of Connected Components in an Undirected Graph" },
    ],
  },
  {
    name: "Advanced Graphs",
    problems: [{ slug: "foreign-dictionary", title: "Alien Dictionary" }],
  },
  {
    name: "1-D Dynamic Programming",
    problems: [
      { slug: "climbing-stairs", title: "Climbing Stairs" },
      { slug: "house-robber", title: "House Robber" },
      { slug: "house-robber-ii", title: "House Robber II" },
      { slug: "longest-palindromic-substring", title: "Longest Palindromic Substring" },
      { slug: "palindromic-substrings", title: "Palindromic Substrings" },
      { slug: "decode-ways", title: "Decode Ways" },
      { slug: "coin-change", title: "Coin Change" },
      { slug: "maximum-product-subarray", title: "Maximum Product Subarray" },
      { slug: "word-break", title: "Word Break" },
      { slug: "longest-increasing-subsequence", title: "Longest Increasing Subsequence" },
    ],
  },
  {
    name: "2-D Dynamic Programming",
    problems: [
      { slug: "count-paths", title: "Unique Paths" },
      { slug: "longest-common-subsequence", title: "Longest Common Subsequence" },
    ],
  },
  {
    name: "Greedy",
    problems: [
      { slug: "maximum-subarray", title: "Maximum Subarray" },
      { slug: "jump-game", title: "Jump Game" },
    ],
  },
  {
    name: "Intervals",
    problems: [
      { slug: "insert-new-interval", title: "Insert Interval" },
      { slug: "merge-intervals", title: "Merge Intervals" },
      { slug: "non-overlapping-intervals", title: "Non-overlapping Intervals" },
      { slug: "meeting-schedule", title: "Meeting Rooms" },
      { slug: "meeting-schedule-ii", title: "Meeting Rooms II" },
    ],
  },
  {
    name: "Math & Geometry",
    problems: [
      { slug: "rotate-matrix", title: "Rotate Image" },
      { slug: "spiral-matrix", title: "Spiral Matrix" },
      { slug: "set-zeroes-in-matrix", title: "Set Matrix Zeroes" },
    ],
  },
  {
    name: "Bit Manipulation",
    problems: [
      { slug: "number-of-one-bits", title: "Number of 1 Bits" },
      { slug: "counting-bits", title: "Counting Bits" },
      { slug: "reverse-bits", title: "Reverse Bits" },
      { slug: "missing-number", title: "Missing Number" },
      { slug: "sum-of-two-integers", title: "Sum of Two Integers" },
    ],
  },
];

export function isBlind75Problem(slug: string): boolean {
  return BLIND_75.some((category) => category.problems.some((p) => p.slug === slug));
}

export function neetCodeUrl(slug: string): string {
  return `https://neetcode.io/problems/${slug}/question`;
}
