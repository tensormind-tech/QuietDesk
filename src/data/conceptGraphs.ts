export interface ConceptNode {
  id: string;
  label: string;
  shortDesc: string;
  timestampSeconds: number;
  prerequisites: string[];
  dooQuestion: string;
  keywords: string[];
  col: number; // 0..3 horizontal tier in DAG layout
  row: number; // 0..1 vertical lane in DAG layout
}

export interface SmartCheckpoint {
  id: string;
  seconds: number;
  conceptId: string;
  prompt: string;
}

export interface LessonConceptGraph {
  isCustomFallback?: boolean;
  nodes: ConceptNode[];
  checkpoints: SmartCheckpoint[];
}

const FLAGSHIP_GRAPHS: Record<string, LessonConceptGraph> = {
  // Python Closures (Corey Schafer)
  swU3c34d2NQ: {
    nodes: [
      {
        id: "scope",
        label: "Local Scope",
        shortDesc: "Variables created inside a function normally disappear when it returns.",
        timestampSeconds: 50,
        prerequisites: [],
        dooQuestion:
          "Wait — when a Python function finishes running, what normally happens to the variables inside it?",
        keywords: ["scope", "local", "free variable", "outer"],
        col: 0,
        row: 0,
      },
      {
        id: "first_class",
        label: "First-Class Funcs",
        shortDesc: "Functions can be stored in variables, passed, and returned without calling them.",
        timestampSeconds: 105,
        prerequisites: [],
        dooQuestion:
          "Why does returning `inner_func` (without parentheses) behave completely differently from `inner_func()`?",
        keywords: ["first-class", "return", "parentheses", "call", "invoke"],
        col: 0,
        row: 1,
      },
      {
        id: "nested",
        label: "Nested Functions",
        shortDesc: "A function defined inside another function can read enclosing variables.",
        timestampSeconds: 165,
        prerequisites: ["scope", "first_class"],
        dooQuestion:
          "How is `inner_func` even allowed to see `message` when `message` wasn't passed as a parameter?",
        keywords: ["nested", "inner", "enclosing", "message"],
        col: 1,
        row: 0.5,
      },
      {
        id: "closure",
        label: "Closures (Cell)",
        shortDesc: "The returned function keeps a live reference to its enclosing environment.",
        timestampSeconds: 235,
        prerequisites: ["nested"],
        dooQuestion:
          "I thought Python deletes `message` once `outer_func()` ends! How does `my_func()` still print `'Hi'` later?",
        keywords: ["closure", "remember", "enclosing", "cell", "environment"],
        col: 2,
        row: 0.5,
      },
      {
        id: "reuse",
        label: "Factory / Decorators",
        shortDesc: "Each outer call creates an independent closure — powering decorators & factories.",
        timestampSeconds: 365,
        prerequisites: ["closure"],
        dooQuestion:
          "If I create `hi_func = outer_func('Hi')` and `bye_func = outer_func('Bye')`, why don't they overwrite each other?",
        keywords: ["decorator", "factory", "independent", "logger", "html_tag"],
        col: 3,
        row: 0.5,
      },
    ],
    checkpoints: [
      {
        id: "cp-closures-1",
        seconds: 185,
        conceptId: "nested",
        prompt: "Quick check: Can you explain why `outer_func` returns `inner_func` without `()`?",
      },
      {
        id: "cp-closures-2",
        seconds: 310,
        conceptId: "closure",
        prompt: "Pause & teach Doo: How does a closure still remember `x` after the outer function ended?",
      },
    ],
  },

  // Python for Beginners (Mosh)
  kqtD5dpn9C8: {
    nodes: [
      {
        id: "vars",
        label: "Variables & Types",
        shortDesc: "Storing ints, floats, booleans, and strings in named memory labels.",
        timestampSeconds: 360,
        prerequisites: [],
        dooQuestion: "Why does Python care whether `20` is stored as an `int` or `'20'` as a `str`?",
        keywords: ["variable", "type", "int", "float", "string", "bool"],
        col: 0,
        row: 0.5,
      },
      {
        id: "input",
        label: "Input & Casting",
        shortDesc: "`input()` always yields a string, so math requires `int()` or `float()` conversion.",
        timestampSeconds: 780,
        prerequisites: ["vars"],
        dooQuestion: "Why does `input()` sometimes crash with a `TypeError` when I try to subtract a birth year?",
        keywords: ["input", "typeerror", "str", "cast", "convert"],
        col: 1,
        row: 0,
      },
      {
        id: "conditions",
        label: "If / Logic Flow",
        shortDesc: "Branching code cleanly using comparisons, `and`/`or`/`not`, and indentation.",
        timestampSeconds: 1560,
        prerequisites: ["vars"],
        dooQuestion: "What's the difference between using `if / elif` vs. writing three separate `if` statements?",
        keywords: ["if", "elif", "else", "condition", "boolean"],
        col: 1,
        row: 1,
      },
      {
        id: "loops",
        label: "While & For Loops",
        shortDesc: "Repeating actions efficiently over ranges or until a condition flips.",
        timestampSeconds: 2150,
        prerequisites: ["conditions"],
        dooQuestion: "When would you pick a `while` loop instead of a `for` loop in real code?",
        keywords: ["loop", "while", "for", "range", "repeat"],
        col: 2,
        row: 0.5,
      },
      {
        id: "lists",
        label: "Lists & Methods",
        shortDesc: "Ordered mutable collections supporting indexing, slicing, and iteration.",
        timestampSeconds: 2650,
        prerequisites: ["loops", "input"],
        dooQuestion: "Why do Python lists start at index `0`, and what does a negative index like `-1` mean?",
        keywords: ["list", "index", "append", "slice", "collection"],
        col: 3,
        row: 0.5,
      },
    ],
    checkpoints: [
      {
        id: "cp-mosh-1",
        seconds: 820,
        conceptId: "input",
        prompt: "Quick check: Why does `input()` cause a `TypeError` during math?",
      },
    ],
  },

  // freeCodeCamp Python Full Course
  rfscVS0vtbw: {
    nodes: [
      {
        id: "types",
        label: "Strings & Numbers",
        shortDesc: "Core data types, slicing, and arithmetic operations.",
        timestampSeconds: 900,
        prerequisites: [],
        dooQuestion: "Why can you index a string like `'Python'[0]`, and what makes strings immutable?",
        keywords: ["string", "number", "variable", "data"],
        col: 0,
        row: 0.5,
      },
      {
        id: "lists_tuples",
        label: "Lists vs Tuples",
        shortDesc: "Mutable lists vs immutable tuples for fixed structured values.",
        timestampSeconds: 3600,
        prerequisites: ["types"],
        dooQuestion: "Why would anyone ever choose a tuple if a list can do everything a tuple does?",
        keywords: ["list", "tuple", "immutable", "mutable"],
        col: 1,
        row: 0,
      },
      {
        id: "functions",
        label: "Functions & Return",
        shortDesc: "Packaging reusable logic and passing computed values back with `return`.",
        timestampSeconds: 5050,
        prerequisites: ["types"],
        dooQuestion: "What's the big difference between `print(x)` and `return x` inside a function?",
        keywords: ["function", "return", "print", "parameter"],
        col: 1,
        row: 1,
      },
      {
        id: "dicts",
        label: "Dictionaries & Flow",
        shortDesc: "Key-value lookups in constant time combined with conditionals and loops.",
        timestampSeconds: 7800,
        prerequisites: ["lists_tuples", "functions"],
        dooQuestion: "When is a dictionary way better than searching through a list?",
        keywords: ["dictionary", "dict", "key", "value", "loop"],
        col: 2,
        row: 0.5,
      },
      {
        id: "oop",
        label: "Classes & Objects",
        shortDesc: "Bundling state and behavior into custom types.",
        timestampSeconds: 11800,
        prerequisites: ["dicts"],
        dooQuestion: "What problem do classes and objects solve that plain variables and functions struggle with?",
        keywords: ["class", "object", "oop", "self", "init"],
        col: 3,
        row: 0.5,
      },
    ],
    checkpoints: [],
  },

  // Algorithms & Data Structures Full Course
  "8hly31xKli0": {
    nodes: [
      {
        id: "bigo",
        label: "Big-O Growth",
        shortDesc: "Measuring how steps grow with input size `n` rather than clock time.",
        timestampSeconds: 900,
        prerequisites: [],
        dooQuestion: "Why do engineers compare algorithms with Big-O instead of just timing them with a stopwatch?",
        keywords: ["big-o", "time", "complexity", "growth"],
        col: 0,
        row: 0.5,
      },
      {
        id: "linear_vs_bin",
        label: "Binary Search",
        shortDesc: "Halving the search space each step for O(log n) lookup on sorted data.",
        timestampSeconds: 2100,
        prerequisites: ["bigo"],
        dooQuestion: "Why does Binary Search completely break if the list isn't sorted first?",
        keywords: ["binary", "search", "log", "sorted"],
        col: 1,
        row: 0,
      },
      {
        id: "arrays_lists",
        label: "Arrays vs Linked",
        shortDesc: "Contiguous O(1) indexing vs pointer-based O(1) front insertion.",
        timestampSeconds: 5100,
        prerequisites: ["bigo"],
        dooQuestion: "Why is reading index 500 instant in an array, yet slow in a linked list?",
        keywords: ["array", "linked", "node", "pointer", "index"],
        col: 1,
        row: 1,
      },
      {
        id: "recursion",
        label: "Recursion / Divide",
        shortDesc: "Solving problems by splitting them into smaller identical subproblems + base case.",
        timestampSeconds: 8200,
        prerequisites: ["linear_vs_bin", "arrays_lists"],
        dooQuestion: "What happens if a recursive function forgets its base case?",
        keywords: ["recursion", "divide", "base case", "merge"],
        col: 2,
        row: 0.5,
      },
      {
        id: "mergesort",
        label: "Merge Sort",
        shortDesc: "Splitting in half and merging sorted halves in guaranteed O(n log n).",
        timestampSeconds: 11200,
        prerequisites: ["recursion"],
        dooQuestion: "How does Merge Sort achieve `O(n log n)` instead of `O(n²)`?",
        keywords: ["merge sort", "sort", "n log n"],
        col: 3,
        row: 0.5,
      },
    ],
    checkpoints: [
      {
        id: "cp-dsa-1",
        seconds: 2200,
        conceptId: "linear_vs_bin",
        prompt: "Quick teach-back: Why does binary search require sorted input?",
      },
    ],
  },

  // Two Sum (NeetCode)
  KLlXCFG5TnA: {
    nodes: [
      {
        id: "brute",
        label: "Brute Force O(n²)",
        shortDesc: "Checking every pair of indices takes quadratic time.",
        timestampSeconds: 45,
        prerequisites: [],
        dooQuestion: "Why does the nested-loop solution waste work checking pairs?",
        keywords: ["brute", "nested", "n^2", "pair"],
        col: 0,
        row: 0.5,
      },
      {
        id: "complement",
        label: "Target Complement",
        shortDesc: "Instead of searching for a pair, ask: have we seen `target - num`?",
        timestampSeconds: 140,
        prerequisites: ["brute"],
        dooQuestion: "How does rewriting `a + b = target` into `target - b` change the whole search problem?",
        keywords: ["complement", "diff", "target", "subtract"],
        col: 1,
        row: 0.5,
      },
      {
        id: "hashmap",
        label: "Hash Map Lookup",
        shortDesc: "Mapping `value -> index` gives O(1) average complement checks.",
        timestampSeconds: 225,
        prerequisites: ["complement"],
        dooQuestion: "Why do we store `value → index` as the key/value instead of `index → value`?",
        keywords: ["hash", "map", "lookup", "o(1)", "index"],
        col: 2,
        row: 0.5,
      },
      {
        id: "onepass",
        label: "One-Pass Order",
        shortDesc: "Check before inserting so an element never pairs with itself.",
        timestampSeconds: 300,
        prerequisites: ["hashmap"],
        dooQuestion: "Why must we check the hash map *before* adding the current number into it?",
        keywords: ["one-pass", "same element", "duplicate", "before"],
        col: 3,
        row: 0.5,
      },
    ],
    checkpoints: [
      {
        id: "cp-twosum-1",
        seconds: 260,
        conceptId: "hashmap",
        prompt: "Quick check: Why store `value -> index` instead of `index -> value`?",
      },
    ],
  },

  // Essence of Calculus (3Blue1Brown)
  WUvTyaaNkzM: {
    nodes: [
      {
        id: "area_problem",
        label: "Area of a Circle",
        shortDesc: "Slicing a curved shape into simple concentric rings we know how to sum.",
        timestampSeconds: 120,
        prerequisites: [],
        dooQuestion: "How can slicing a circle into tiny rings help us figure out its area without memorizing πr²?",
        keywords: ["circle", "ring", "slice", "area", "dr"],
        col: 0,
        row: 0.5,
      },
      {
        id: "unroll",
        label: "Unrolled Rectangles",
        shortDesc: "Each thin ring unrolls into a nearly rectangular strip of width `dr` and height `2πr`.",
        timestampSeconds: 270,
        prerequisites: ["area_problem"],
        dooQuestion: "Why is unrolling a thin ring into a rectangle 'wrong' at first, yet exact in the limit?",
        keywords: ["rectangle", "strip", "approx", "2πr", "unroll"],
        col: 1,
        row: 0.5,
      },
      {
        id: "limit",
        label: "Shrinking `dr → 0`",
        shortDesc: "As ring thickness approaches zero, the tiny triangle error vanishes completely.",
        timestampSeconds: 470,
        prerequisites: ["unroll"],
        dooQuestion: "What happens to the sum of the ring areas as `dr` shrinks closer and closer to zero?",
        keywords: ["limit", "zero", "smaller", "integral", "sum"],
        col: 2,
        row: 0.5,
      },
      {
        id: "ftc",
        label: "Inverse Relationship",
        shortDesc: "Accumulated area (integral) and rate of change (derivative) undo each other.",
        timestampSeconds: 760,
        prerequisites: ["limit"],
        dooQuestion: "How are finding a slope (derivative) and finding an area (integral) secretly opposites?",
        keywords: ["derivative", "integral", "opposite", "slope", "fundamental"],
        col: 3,
        row: 0.5,
      },
    ],
    checkpoints: [
      {
        id: "cp-calc-1",
        seconds: 480,
        conceptId: "limit",
        prompt: "Teach Doo: Why does shrinking `dr` make the rectangle approximation exact?",
      },
    ],
  },

  // Neural Networks Ch.1 (3Blue1Brown)
  aircAruvnKk: {
    nodes: [
      {
        id: "pixels",
        label: "Inputs as Numbers",
        shortDesc: "784 grayscale pixel intensities form the input layer vector.",
        timestampSeconds: 180,
        prerequisites: [],
        dooQuestion: "How do we turn a handwritten digit image into numbers a neural network can actually process?",
        keywords: ["pixel", "input", "784", "vector", "neuron"],
        col: 0,
        row: 0.5,
      },
      {
        id: "weighted_sum",
        label: "Weights & Bias",
        shortDesc: "Weights decide what pattern excites a neuron; bias sets its activation threshold.",
        timestampSeconds: 510,
        prerequisites: ["pixels"],
        dooQuestion: "If weights already measure feature importance, what extra job does the `bias` term do?",
        keywords: ["weight", "bias", "threshold", "sum"],
        col: 1,
        row: 0.5,
      },
      {
        id: "activation",
        label: "Non-linear Activation",
        shortDesc: "Sigmoid / ReLU squashes activations and unlocks complex layered features.",
        timestampSeconds: 615,
        prerequisites: ["weighted_sum"],
        dooQuestion: "What does squashing a neuron's output with sigmoid or ReLU accomplish?",
        keywords: ["sigmoid", "relu", "activation", "squash"],
        col: 2,
        row: 0,
      },
      {
        id: "hidden",
        label: "Hidden Layer Edges",
        shortDesc: "Middle layers combine pixels into edges, loops, and recognizable sub-parts.",
        timestampSeconds: 780,
        prerequisites: ["weighted_sum"],
        dooQuestion: "Why stack multiple hidden layers instead of connecting pixels straight to digits 0–9?",
        keywords: ["layer", "hidden", "edge", "loop", "hierarchy"],
        col: 2,
        row: 1,
      },
      {
        id: "matrix",
        label: "Matrix View",
        shortDesc: "Every layer transition is simply `σ(W·a + b)` — compact and GPU-fast.",
        timestampSeconds: 980,
        prerequisites: ["activation", "hidden"],
        dooQuestion: "How does rewriting all those neuron arrows into a matrix multiply help computers?",
        keywords: ["matrix", "vector", "gpu", "compact"],
        col: 3,
        row: 0.5,
      },
    ],
    checkpoints: [
      {
        id: "cp-nn-1",
        seconds: 630,
        conceptId: "weighted_sum",
        prompt: "Quick teach-back: What's the difference between a weight and a bias?",
      },
    ],
  },

  // Gradient Descent (3Blue1Brown)
  "IHZwWFHWa-w": {
    nodes: [
      {
        id: "cost",
        label: "Cost Function",
        shortDesc: "A single score measuring how badly the network's predictions miss the truth.",
        timestampSeconds: 180,
        prerequisites: [],
        dooQuestion: "Why do we collapse all those prediction errors into one single `cost` number?",
        keywords: ["cost", "loss", "error", "score"],
        col: 0,
        row: 0.5,
      },
      {
        id: "gradient",
        label: "The Gradient Vector",
        shortDesc: "Points in the direction of steepest *increase* of the cost surface.",
        timestampSeconds: 480,
        prerequisites: ["cost"],
        dooQuestion: "Wait — if the gradient points *uphill*, why do we subtract it during training?",
        keywords: ["gradient", "steepest", "uphill", "negative", "slope"],
        col: 1,
        row: 0.5,
      },
      {
        id: "step_size",
        label: "Learning Rate",
        shortDesc: "Controls how big a step downhill we take — too huge overshoots, too tiny crawls.",
        timestampSeconds: 690,
        prerequisites: ["gradient"],
        dooQuestion: "What goes wrong if the step size (learning rate) is way too big?",
        keywords: ["learning rate", "step", "overshoot", "local min"],
        col: 2,
        row: 0.5,
      },
      {
        id: "minima",
        label: "Local Minima",
        shortDesc: "Iterative small nudges settle the weights into low-cost valleys.",
        timestampSeconds: 950,
        prerequisites: ["step_size"],
        dooQuestion: "Why isn't gradient descent guaranteed to find the single lowest point on Earth?",
        keywords: ["local", "minimum", "valley", "converge"],
        col: 3,
        row: 0.5,
      },
    ],
    checkpoints: [],
  },

  // React Tutorial (Mosh)
  SqcY0GlETPk: {
    nodes: [
      {
        id: "components",
        label: "Components & JSX",
        shortDesc: "Functions returning UI markup that react to data changes.",
        timestampSeconds: 480,
        prerequisites: [],
        dooQuestion: "How is a React component different from just pasting HTML into a page?",
        keywords: ["component", "jsx", "virtual dom", "function"],
        col: 0,
        row: 0.5,
      },
      {
        id: "props",
        label: "Props (Read-Only)",
        shortDesc: "Inputs passed from parent to child — children must never mutate props.",
        timestampSeconds: 1800,
        prerequisites: ["components"],
        dooQuestion: "Why shouldn't a child component directly overwrite the props it receives?",
        keywords: ["props", "parent", "child", "immutable", "read-only"],
        col: 1,
        row: 0,
      },
      {
        id: "state",
        label: "State (`useState`)",
        shortDesc: "Component-owned memory that triggers a re-render whenever updated.",
        timestampSeconds: 1450,
        prerequisites: ["components"],
        dooQuestion: "Why doesn't changing a normal `let count = 0` variable update the screen in React?",
        keywords: ["state", "usestate", "rerender", "update", "render"],
        col: 1,
        row: 1,
      },
      {
        id: "events",
        label: "Events & Callbacks",
        shortDesc: "Children notify parents upward via callback props to keep state in sync.",
        timestampSeconds: 2650,
        prerequisites: ["props", "state"],
        dooQuestion: "If data flows down with props, how does a button click in a child update the parent?",
        keywords: ["event", "callback", "onclick", "lift", "handler"],
        col: 2,
        row: 0.5,
      },
      {
        id: "keys",
        label: "Dynamic Lists & Keys",
        shortDesc: "Unique `key` props let React diff list items accurately without mixing state.",
        timestampSeconds: 3200,
        prerequisites: ["events"],
        dooQuestion: "Why does React warn you when rendering `.map()` items without a unique `key`?",
        keywords: ["key", "map", "list", "reconcile"],
        col: 3,
        row: 0.5,
      },
    ],
    checkpoints: [
      {
        id: "cp-react-1",
        seconds: 1520,
        conceptId: "state",
        prompt: "Teach Doo: Why won't a regular `let count` update the React UI?",
      },
    ],
  },

  // Vectors (3Blue1Brown)
  fNk_zzaMoSs: {
    nodes: [
      {
        id: "views",
        label: "Three Views of Vector",
        shortDesc: "Physics arrow, CS ordered list of numbers, and math coordinate displacement.",
        timestampSeconds: 100,
        prerequisites: [],
        dooQuestion: "Why is it so useful to think of a vector as both an arrow and a list of numbers?",
        keywords: ["arrow", "list", "physics", "coordinate"],
        col: 0,
        row: 0.5,
      },
      {
        id: "add",
        label: "Tip-to-Tail Addition",
        shortDesc: "Combining two movements sequentially equals adding components pairwise.",
        timestampSeconds: 280,
        prerequisites: ["views"],
        dooQuestion: "Why do we line vectors tip-to-tail when adding them visually?",
        keywords: ["add", "tip", "tail", "sum", "movement"],
        col: 1,
        row: 0.5,
      },
      {
        id: "scale",
        label: "Scalar Scaling",
        shortDesc: "Multiplying a vector by a number stretches, shrinks, or flips its length.",
        timestampSeconds: 410,
        prerequisites: ["views"],
        dooQuestion: "What does multiplying a vector by `-2` do to both its length and direction?",
        keywords: ["scale", "scalar", "flip", "stretch", "multiply"],
        col: 2,
        row: 0,
      },
      {
        id: "combo",
        label: "Linear Combinations",
        shortDesc: "Adding scaled vectors together traces out spans, planes, and spaces.",
        timestampSeconds: 520,
        prerequisites: ["add", "scale"],
        dooQuestion: "What geometric idea pops out when you mix scaling and adding together?",
        keywords: ["linear", "combination", "span", "plane"],
        col: 3,
        row: 0.5,
      },
    ],
    checkpoints: [],
  },
};

export function getConceptGraphForVideo(
  videoId: string,
  videoTitle: string
): LessonConceptGraph {
  if (FLAGSHIP_GRAPHS[videoId]) {
    return FLAGSHIP_GRAPHS[videoId];
  }
  const shortTitle = videoTitle.length > 26 ? `${videoTitle.slice(0, 24)}…` : videoTitle;
  return {
    isCustomFallback: true,
    nodes: [
      {
        id: "foundation",
        label: "Core Foundation",
        shortDesc: `Key prerequisite vocabulary introduced early in "${shortTitle}".`,
        timestampSeconds: 60,
        prerequisites: [],
        dooQuestion: `In simple words, what problem is "${videoTitle}" trying to solve right from the start?`,
        keywords: ["basic", "intro", "foundation", "start"],
        col: 0,
        row: 0.5,
      },
      {
        id: "mechanism",
        label: "How It Works",
        shortDesc: "The central rule, formula, or pattern explained in the middle section.",
        timestampSeconds: 240,
        prerequisites: ["foundation"],
        dooQuestion: `Explain the main mechanism in "${videoTitle}" as if you were teaching a beginner friend.`,
        keywords: ["how", "why", "rule", "mechanism", "pattern"],
        col: 1,
        row: 0.5,
      },
      {
        id: "edge_case",
        label: "Tricky Edge Case",
        shortDesc: "The subtle mistake most learners stumble on during practice.",
        timestampSeconds: 420,
        prerequisites: ["mechanism"],
        dooQuestion: `What is one common mistake or tricky detail someone could easily misunderstand in "${videoTitle}"?`,
        keywords: ["mistake", "error", "edge", "confused", "but"],
        col: 2,
        row: 0.5,
      },
      {
        id: "apply",
        label: "Real Application",
        shortDesc: "How you would actually use or recognize this idea outside the video.",
        timestampSeconds: 560,
        prerequisites: ["edge_case"],
        dooQuestion: `Give one concrete real-world example of where you'd use what "${videoTitle}" just taught.`,
        keywords: ["example", "use", "apply", "project"],
        col: 3,
        row: 0.5,
      },
    ],
    checkpoints: [],
  };
}
