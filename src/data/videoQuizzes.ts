export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  hintSeconds: number;
}

export const BUILTIN_VIDEO_QUIZZES: Record<string, QuizQuestion[]> = {
  // Corey Schafer — Python Closures
  swU3c34d2NQ: [
    {
      question: "What makes a nested function a closure in Python?",
      options: [
        "It uses a global variable directly",
        "It remembers variables from its enclosing scope even after the outer function finishes",
        "It can only return integers or strings",
        "It runs automatically without being called",
      ],
      correctIndex: 1,
      explanation:
        "A closure closes over free variables from its enclosing function's scope and keeps a reference to them in a cell even after the outer call returns.",
      hintSeconds: 185,
    },
    {
      question: "In `return inner_func` vs `return inner_func()`, what is the difference?",
      options: [
        "They are completely identical in Python",
        "`return inner_func` returns the function object to call later; adding `()` executes it right away",
        "`return inner_func` deletes the outer scope",
        "`return inner_func()` always creates a decorator",
      ],
      correctIndex: 1,
      explanation:
        "Omitting parentheses passes the function itself as a first-class object so callers can invoke it later with the remembered enclosing variables.",
      hintSeconds: 290,
    },
    {
      question: "Where is a classic real-world place closures shine?",
      options: [
        "Replacing every `for` loop in a program",
        "Avoiding all function parameters",
        "Building configured helpers like loggers or decorators without global state",
        "Making syntax errors invisible",
      ],
      correctIndex: 2,
      explanation:
        "Closures let you bind configuration (like a log prefix or target function) cleanly inside a returned function without polluting global variables.",
      hintSeconds: 510,
    },
  ],

  // Python Tutorial for Beginners (Mosh)
  kqtD5dpn9C8: [
    {
      question: "Why does `input()` sometimes cause a TypeError when doing math?",
      options: [
        "Because `input()` always returns a string (`str`), not a number",
        "Because Python cannot subtract numbers",
        "Because `input()` only accepts one character",
        "Because variables must be uppercase",
      ],
      correctIndex: 0,
      explanation:
        "Wrap `input()` with `int()` or `float()` before arithmetic so Python treats it as a numeric type instead of text.",
      hintSeconds: 780,
    },
    {
      question: "Which Python structure keeps items ordered AND mutable?",
      options: ["Tuple `()`", "List `[]`", "Set `{}`", "Integer"],
      correctIndex: 1,
      explanation:
        "Lists (`[]`) preserve order and allow inserting, updating, or removing items, whereas tuples (`()`) are immutable.",
      hintSeconds: 2350,
    },
    {
      question: "What does `range(1, 5)` generate in Python?",
      options: ["1, 2, 3, 4, 5", "0, 1, 2, 3, 4", "1, 2, 3, 4", "2, 3, 4, 5"],
      correctIndex: 2,
      explanation:
        "`range(start, stop)` includes `start` and excludes `stop`, so `range(1, 5)` yields 1 through 4.",
      hintSeconds: 2940,
    },
  ],

  // freeCodeCamp — Python Full Course
  rfscVS0vtbw: [
    {
      question: "Why use a dictionary (`dict`) instead of a list for key-value data?",
      options: [
        "Dictionaries sort everything alphabetically by default",
        "They let you look up values directly by unique keys instead of scanning indexes",
        "Lists cannot hold strings",
        "Dictionaries use zero memory",
      ],
      correctIndex: 1,
      explanation:
        "Dictionaries map unique keys to values with fast hash-based lookups, making code clearer and much faster for named records.",
      hintSeconds: 7600,
    },
    {
      question: "What happens if an `if` / `try` block catches an exception with `except ValueError:`?",
      options: [
        "The program always crashes anyway",
        "It handles invalid value conversions gracefully instead of halting the script",
        "It skips all future functions",
        "It converts the error into a syntax error",
      ],
      correctIndex: 1,
      explanation:
        "Catching specific exceptions like `ValueError` keeps your program resilient without hiding unrelated bugs.",
      hintSeconds: 10900,
    },
    {
      question: "Why do `return` statements matter inside Python functions?",
      options: [
        "They print output to the terminal automatically",
        "They hand a computed result back to the caller and exit the function",
        "They make loops run twice",
        "They define a new class",
      ],
      correctIndex: 1,
      explanation:
        "`print()` only displays text on screen; `return` passes the actual value back so the rest of your program can reuse it.",
      hintSeconds: 5000,
    },
  ],

  // DSA — freeCodeCamp
  "8hly31xKli0": [
    {
      question: "Why does binary search beat linear search on large sorted arrays?",
      options: [
        "It checks every second item instead of every item",
        "It cuts the remaining search space in half each step (O(log n))",
        "It only works on strings",
        "It modifies the array first",
      ],
      correctIndex: 1,
      explanation:
        "Halving the search range each step means 1,000,000 sorted items take at most ~20 comparisons instead of 1,000,000.",
      hintSeconds: 2600,
    },
    {
      question: "What is the key requirement before running binary search?",
      options: [
        "The array must be empty",
        "All elements must be negative",
        "The data must already be sorted",
        "Every item must be a prime number",
      ],
      correctIndex: 2,
      explanation:
        "Without sorted order, discarding half the array could throw away the target element.",
      hintSeconds: 2450,
    },
    {
      question: "What makes inserting at the head of a linked list O(1)?",
      options: [
        "You just point the new node at the old head without shifting other elements",
        "Linked lists store everything in one contiguous block",
        "Linked lists automatically sort on insert",
        "The CPU skips pointer updates",
      ],
      correctIndex: 0,
      explanation:
        "Arrays must shift every subsequent element right on a head insert; linked lists only update a pointer.",
      hintSeconds: 7400,
    },
  ],

  // NeetCode — Two Sum
  KLlXCFG5TnA: [
    {
      question: "Why does the HashMap solution solve Two Sum in O(n) time?",
      options: [
        "It sorts the array twice",
        "For each number `n`, checking if `target - n` was already seen takes O(1) average lookup",
        "It skips odd indices",
        "It uses recursion instead of loops",
      ],
      correctIndex: 1,
      explanation:
        "Storing previously visited values mapped to their index lets you detect the complement immediately in a single pass.",
      hintSeconds: 195,
    },
    {
      question: "Why should we check the HashMap BEFORE inserting the current number?",
      options: [
        "To avoid pairing an element with itself",
        "Because Python dictionaries are read-only",
        "To make memory usage zero",
        "It makes the loop run backwards",
      ],
      correctIndex: 0,
      explanation:
        "Checking first ensures you only match two distinct indices (e.g., if `target` is 6 and `nums[i]` is 3, you won't reuse `i`).",
      hintSeconds: 310,
    },
    {
      question: "What is the trade-off moving from brute force to the HashMap approach?",
      options: [
        "Time worsens from O(n) to O(n²)",
        "Extra space rises from O(1) to O(n) to gain O(n) speed",
        "The output order is lost forever",
        "It fails on negative numbers",
      ],
      correctIndex: 1,
      explanation:
        " classic time-space trade-off: storing up to n seen values in memory eliminates the nested inner loop.",
      hintSeconds: 390,
    },
  ],

  // 3Blue1Brown — Essence of Calculus
  WUvTyaaNkzM: [
    {
      question: "In the circle-unwrapping visual, what does the derivative of area `A(r)` represent?",
      options: [
        "The diameter squared",
        "The circumference `2πr` of the thin outer ring added as `r` grows by `dr`",
        "Always zero",
        "The radius minus one",
      ],
      correctIndex: 1,
      explanation:
        "A tiny bump `dr` adds a thin ring of length `2πr` and width `dr`, so `dA/dr = 2πr` — pure geometric intuition!",
      hintSeconds: 260,
    },
    {
      question: "What is the core idea connecting integrals and derivatives?",
      options: [
        "An integral sums tiny slices (`dA`) back into the total accumulated quantity (`A`)",
        "They are unrelated branches of geometry",
        "Integrals only work for straight lines",
        "Derivatives ignore rate of change",
      ],
      correctIndex: 0,
      explanation:
        "The Fundamental Theorem of Calculus pairs slicing up a whole (differentiation) with adding the slices back together (integration).",
      hintSeconds: 780,
    },
    {
      question: "Why does `dr` approach zero instead of actually equaling zero?",
      options: [
        "Because dividing `0 / 0` gives no meaningful slope, while shrinking `dr` reveals the exact limit",
        "Because circles disappear at `dr = 0`",
        "Just as a notation tradition with no meaning",
        "To keep answers rounded to integers",
      ],
      correctIndex: 0,
      explanation:
        "Taking the limit captures the exact instantaneous rate of change without ever dividing by zero.",
      hintSeconds: 560,
    },
  ],

  // 3Blue1Brown — Neural Networks #1
  aircAruvnKk: [
    {
      question: "What do the weights and biases inside a neuron actually control?",
      options: [
        "The screen resolution of the training data",
        "Which input pattern fires the neuron and how strong the activation threshold is",
        "How fast your Wi-Fi downloads the dataset",
        "The programming language syntax",
      ],
      correctIndex: 1,
      explanation:
        "Weights scale how strongly each input matters (e.g. bright vs dark pixels), while the bias shifts how easily the neuron activates.",
      hintSeconds: 450,
    },
    {
      question: "Why do neural networks use multiple hidden layers?",
      options: [
        "To compose simple pieces (edges) into richer concepts (loops, shapes, digits)",
        "Because one layer cannot hold numbers",
        "Purely to make the diagram look complex",
        "To skip multiplication",
      ],
      correctIndex: 0,
      explanation:
        "Hierarchical layers break hard recognition tasks into manageable abstractions stacked one level at a time.",
      hintSeconds: 290,
    },
    {
      question: "What does a neural network's output activation vector represent for digit recognition?",
      options: [
        "The exact pixel coordinates of the image",
        "How confident the network is that the image matches each digit (0–9)",
        "The file size in bytes",
        "A random color palette",
      ],
      correctIndex: 1,
      explanation:
        "The brightest output neuron corresponds to the model's highest-confidence prediction.",
      hintSeconds: 180,
    },
  ],

  // 3Blue1Brown — Gradient Descent
  "IHZwWFHWa-w": [
    {
      question: "What does a negative gradient tell a neural network during training?",
      options: [
        "The direction to nudge weights so the cost (error) drops steepest",
        "Which training images to delete",
        "To freeze every weight permanently",
        "How many layers to add",
      ],
      correctIndex: 0,
      explanation:
        "Stepping opposite the gradient moves downhill on the high-dimensional cost surface toward lower error.",
      hintSeconds: 320,
    },
    {
      question: "Why do we care about the cost function being a single scalar number?",
      options: [
        "So we can measure how badly the entire network performs and minimize it consistently",
        "Because computers cannot store arrays",
        "To ignore wrong predictions",
        "To avoid training data",
      ],
      correctIndex: 0,
      explanation:
        "Averaging squared errors across examples turns messy prediction mistakes into one smooth score to push down.",
      hintSeconds: 165,
    },
    {
      question: "Why is it called 'stochastic' gradient descent when training in mini-batches?",
      options: [
        "It estimates the downhill direction from random small batches for much faster updates",
        "It guesses completely random final answers",
        "It only runs once per decade",
        "It deletes weights every epoch",
      ],
      correctIndex: 0,
      explanation:
        "Computing the exact gradient over all examples every step is expensive; mini-batches take fast, noisy-but-effective steps downhill.",
      hintSeconds: 1020,
    },
  ],

  // React for Beginners (Mosh)
  SqcY0GlETPk: [
    {
      question: "What is the key difference between `props` and `state` in React?",
      options: [
        "`props` are passed into a component (read-only); `state` is internal data that triggers re-renders when changed",
        "`state` can only hold booleans",
        "`props` cannot be passed to child components",
        "They are interchangeable aliases",
      ],
      correctIndex: 0,
      explanation:
        "Keep inputs immutable via `props` and drive dynamic UI updates through `state` (`useState`).",
      hintSeconds: 2650,
    },
    {
      question: "Why does React require a unique `key` prop when rendering a list with `.map()`?",
      options: [
        "To style every row with a different color",
        "So React can accurately track which items were added, changed, or removed",
        "To sort the array automatically",
        "To hide items from screen readers",
      ],
      correctIndex: 1,
      explanation:
        "Stable `key` values help React update only the changed DOM nodes cleanly instead of recreating the whole list.",
      hintSeconds: 1320,
    },
    {
      question: "Why should you never mutate React state objects directly?",
      options: [
        "React relies on new object/array references to detect changes and re-render the UI",
        "JavaScript throws an error on all assignments",
        "Mutating state reloads the entire browser tab",
        "Direct mutation deletes CSS files",
      ],
      correctIndex: 0,
      explanation:
        "Always return a fresh copy (e.g., spread syntax or `.filter()`/`.map()`) to your state setter so React knows to update the screen.",
      hintSeconds: 3100,
    },
  ],

  // Vectors — Linear Algebra
  fNk_zzaMoSs: [
    {
      question: "How does a computer scientist typically think of a vector compared to a physicist?",
      options: [
        "As an ordered list of numbers (like house features `[sqft, price]`)",
        "As an empty string",
        "Only as a curved arc",
        "As an unchangeable constant `π`",
      ],
      correctIndex: 0,
      explanation:
        "Physicists picture arrows with length & direction; CS thinks in ordered arrays; linear algebra unifies both!",
      hintSeconds: 110,
    },
    {
      question: "What happens geometrically when you multiply a vector by a scalar `-2`?",
      options: [
        "It shrinks to zero",
        "It flips to the opposite direction and stretches to twice its length",
        "It rotates 90 degrees counterclockwise",
        "Nothing changes",
      ],
      correctIndex: 1,
      explanation:
        "The negative sign reverses direction, while `2` scales the vector's magnitude by two.",
      hintSeconds: 380,
    },
    {
      question: "How do you add two vectors visually using tip-to-tail?",
      options: [
        "Place the tail of the second vector at the tip of the first, then draw from start to final tip",
        "Multiply their lengths together",
        "Overlap both tips at the origin and erase one",
        "Reflect them across the x-axis",
      ],
      correctIndex: 0,
      explanation:
        "Tip-to-tail addition mirrors taking one displacement step followed immediately by the second.",
      hintSeconds: 265,
    },
  ],
};

export function getBuiltinQuiz(videoId: string): QuizQuestion[] | null {
  return BUILTIN_VIDEO_QUIZZES[videoId] ?? null;
}
