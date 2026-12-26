import type { SkillLevel } from "./firebase";

export interface TopicMeta {
  id: string;
  label: string;
  track: string;
}

export interface CatalogCourse {
  id: string;
  topic: string;
  track: string;
  title: string;
  channel: string;
  duration: string;
  summary: string;
  levels: SkillLevel[];
  videoId: string;
}

export interface CourseSeriesMeta {
  track: string;
  topic: string;
  shortLabel: string;
  title: string;
  provider: string;
  subtitle: string;
  modules: string[];
}

export const COURSE_SERIES: CourseSeriesMeta[] = [
  {
    track: "cs50",
    topic: "cs50",
    shortLabel: "CS50x 2025",
    title: "CS50x 2025: Introduction to Computer Science",
    provider: "Harvard University · CS50",
    subtitle:
      "Harvard's flagship full CS curriculum — from Scratch and C memory to algorithms, Python, SQL, and web apps.",
    modules: ["Scratch & C", "Arrays", "Algorithms", "Memory", "Data Structures", "Python & SQL", "Web & Flask"],
  },
  {
    track: "cs50p",
    topic: "cs50p",
    shortLabel: "CS50P Python",
    title: "CS50P: Programming with Python",
    provider: "Harvard University · CS50",
    subtitle:
      "Master Python deeply across functions, loops, exceptions, unit tests, file I/O, regex, and OOP.",
    modules: ["Functions", "Conditionals", "Loops", "Exceptions", "Unit Tests", "File I/O", "Regex & OOP"],
  },
  {
    track: "cs50ai",
    topic: "cs50ai",
    shortLabel: "CS50AI",
    title: "CS50AI: Artificial Intelligence with Python",
    provider: "Harvard University · CS50",
    subtitle:
      "Build core AI intuition: graph search, logic, probability, optimization, ML, neural nets, and NLP.",
    modules: ["Search", "Knowledge", "Uncertainty", "Optimization", "Learning", "Neural Nets", "Language"],
  },
  {
    track: "cs50cyber",
    topic: "cs50cyber",
    shortLabel: "CS50 Cybersecurity",
    title: "CS50's Introduction to Cybersecurity",
    provider: "Harvard University · CS50",
    subtitle:
      "Learn practical security fundamentals across accounts, cryptography, systems, software, and privacy.",
    modules: ["Accounts", "Data & Crypto", "Systems", "Software", "Privacy"],
  },
];

export const SERIES_TOPICS = new Set(COURSE_SERIES.map((s) => s.topic));

export const TOPIC_LIST: TopicMeta[] = [
  { id: "python", label: "Python", track: "python" },
  { id: "dsa", label: "DSA", track: "dsa" },
  { id: "math", label: "Math", track: "calculus" },
  { id: "webdev", label: "Web Development", track: "webdev" },
  { id: "physics", label: "Physics", track: "calculus" },
  { id: "calculus", label: "Calculus", track: "calculus" },
  { id: "ml", label: "Machine Learning", track: "python" },
  { id: "arch", label: "Computer Architecture", track: "dsa" },
  { id: "other", label: "Other", track: "python" },
];

export const COURSE_CATALOG: CatalogCourse[] = [
  // Python
  {
    id: "py-fcc",
    topic: "python",
    track: "python",
    title: "Python Full Course (for Beginners)",
    channel: "freeCodeCamp.org",
    duration: "4:26:52",
    summary: "Variables, loops, functions, files, and OOP explained clearly from scratch.",
    levels: ["beginner", "intermediate"],
    videoId: "rfscVS0vtbw",
  },
  {
    id: "py-mosh",
    topic: "python",
    track: "python",
    title: "Python Tutorial for Beginners (1 Hour)",
    channel: "Programming with Mosh",
    duration: "1:00:06",
    summary: "A tight, zero-fluff crash course to start writing real Python scripts fast.",
    levels: ["beginner"],
    videoId: "kqtD5dpn9C8",
  },
  {
    id: "py-corey",
    topic: "python",
    track: "python",
    title: "Python Closures & First-Class Functions",
    channel: "Corey Schafer",
    duration: "21:44",
    summary: "Deep intuition on nested scopes, closures, and how Python captures variables.",
    levels: ["intermediate", "advanced"],
    videoId: "swU3c34d2NQ",
  },
  {
    id: "py-decorators",
    topic: "python",
    track: "python",
    title: "Python Decorators — Alter Functions Dynamically",
    channel: "Corey Schafer",
    duration: "30:06",
    summary: "Build cleanly on closures to understand `@decorators`, wrappers, and logging.",
    levels: ["intermediate", "advanced"],
    videoId: "FsAPt_9Bf3U",
  },
  {
    id: "py-oop-corey",
    topic: "python",
    track: "python",
    title: "Python OOP — Classes and Instances",
    channel: "Corey Schafer",
    duration: "15:24",
    summary: "Learn how classes, `__init__`, `self`, and methods really work under the hood.",
    levels: ["beginner", "intermediate"],
    videoId: "ZDa-Z5JzLYM",
  },
  {
    id: "py-inter",
    topic: "python",
    track: "python",
    title: "Intermediate Python Programming Course",
    channel: "freeCodeCamp.org",
    duration: "5:55:46",
    summary: "Generators, itertools, exceptions, threading, and real Python idioms.",
    levels: ["intermediate", "advanced"],
    videoId: "HGOBQPFzWKo",
  },
  {
    id: "py-oop-full",
    topic: "python",
    track: "python",
    title: "Object Oriented Programming with Python",
    channel: "freeCodeCamp.org",
    duration: "2:12:35",
    summary: "Encapsulation, inheritance, polymorphism, and clean class design.",
    levels: ["beginner", "intermediate"],
    videoId: "Ej_02ICOIgs",
  },

  // DSA
  {
    id: "dsa-fcc",
    topic: "dsa",
    track: "dsa",
    title: "Data Structures & Algorithms Course",
    channel: "freeCodeCamp.org",
    duration: "5:22:09",
    summary: "Big-O notation, arrays, linked lists, recursion, sorting, and search algorithms.",
    levels: ["beginner", "intermediate"],
    videoId: "8hly31xKli0",
  },
  {
    id: "dsa-twosum",
    topic: "dsa",
    track: "dsa",
    title: "Two Sum — HashMap Pattern (LeetCode 1)",
    channel: "NeetCode",
    duration: "8:16",
    summary: "Trade O(n²) loops for O(n) lookup intuition using a single-pass hash map.",
    levels: ["beginner", "intermediate"],
    videoId: "KLlXCFG5TnA",
  },
  {
    id: "dsa-graphs",
    topic: "dsa",
    track: "dsa",
    title: "Graph Algorithms for Technical Interviews",
    channel: "freeCodeCamp.org",
    duration: "2:11:36",
    summary: "BFS, DFS, shortest path, connected components, and island problems.",
    levels: ["intermediate", "advanced"],
    videoId: "tWVWeAqZ0WU",
  },
  {
    id: "dsa-trees",
    topic: "dsa",
    track: "dsa",
    title: "Dynamic Programming — Learn to Solve Problems",
    channel: "freeCodeCamp.org",
    duration: "5:10:01",
    summary: "Memoization and tabulation patterns for classic interview and contest problems.",
    levels: ["intermediate", "advanced"],
    videoId: "oBt53YbR9Kk",
  },

  // Calculus
  {
    id: "calc-3b1b",
    topic: "calculus",
    track: "calculus",
    title: "The Essence of Calculus",
    channel: "3Blue1Brown",
    duration: "17:04",
    summary: "Visual intuition behind derivatives, integrals, and the fundamental theorem.",
    levels: ["beginner", "intermediate", "advanced"],
    videoId: "WUvTyaaNkzM",
  },
  {
    id: "calc-chain",
    topic: "calculus",
    track: "calculus",
    title: "Visualizing the Chain Rule & Product Rule",
    channel: "3Blue1Brown",
    duration: "16:52",
    summary: "See why differentiation rules actually work instead of just memorizing them.",
    levels: ["intermediate", "advanced"],
    videoId: "YG15m2VwSjA",
  },
  {
    id: "calc-fourier-series",
    topic: "calculus",
    track: "calculus",
    title: "But What Is a Fourier Series?",
    channel: "3Blue1Brown",
    duration: "24:46",
    summary: "From heat flow equations to drawing intricate shapes with spinning circles.",
    levels: ["intermediate", "advanced"],
    videoId: "r6sGWTCMz2k",
  },

  // Math
  {
    id: "math-linalg",
    topic: "math",
    track: "calculus",
    title: "Vectors — Essence of Linear Algebra",
    channel: "3Blue1Brown",
    duration: "9:52",
    summary: "Bridge physics and CS perspectives on vectors, spans, and linear spaces.",
    levels: ["beginner", "intermediate", "advanced"],
    videoId: "fNk_zzaMoSs",
  },
  {
    id: "math-eigen",
    topic: "math",
    track: "calculus",
    title: "Eigenvectors & Eigenvalues Visually",
    channel: "3Blue1Brown",
    duration: "17:16",
    summary: "Geometric meaning of eigenvectors in transformations and machine learning.",
    levels: ["intermediate", "advanced"],
    videoId: "PFDu9oVAE-g",
  },
  {
    id: "math-fourier",
    topic: "math",
    track: "calculus",
    title: "But What Is the Fourier Transform?",
    channel: "3Blue1Brown",
    duration: "20:57",
    summary: "Unpack frequencies visually using winding graphs and centers of mass.",
    levels: ["intermediate", "advanced"],
    videoId: "spUNpyF58BY",
  },
  {
    id: "math-pi-blocks",
    topic: "math",
    track: "calculus",
    title: "The Most Unexpected Answer to a Counting Puzzle",
    channel: "3Blue1Brown",
    duration: "4:16",
    summary: "Why colliding blocks mysteriously count out the digits of π.",
    levels: ["beginner", "intermediate", "advanced"],
    videoId: "HEfHFsfGXjs",
  },

  // Web Development
  {
    id: "web-react",
    topic: "webdev",
    track: "webdev",
    title: "React Tutorial for Beginners",
    channel: "Programming with Mosh",
    duration: "1:20:03",
    summary: "Components, state, props, and modern TypeScript React patterns.",
    levels: ["beginner", "intermediate"],
    videoId: "SqcY0GlETPk",
  },
  {
    id: "web-htmlcss",
    topic: "webdev",
    track: "webdev",
    title: "HTML & CSS Full Course — Beginner to Pro",
    channel: "SuperSimpleDev",
    duration: "6:31:23",
    summary: "Hands-on layout fundamentals: Flexbox, Grid, responsive design, and polish.",
    levels: ["beginner"],
    videoId: "G3e-cpL7ofc",
  },
  {
    id: "web-js-fcc",
    topic: "webdev",
    track: "webdev",
    title: "Learn JavaScript — Full Course for Beginners",
    channel: "freeCodeCamp.org",
    duration: "3:26:43",
    summary: "Core JS fundamentals: variables, arrays, objects, loops, and ES6 syntax.",
    levels: ["beginner"],
    videoId: "PkZNo7MFNFg",
  },
  {
    id: "web-js-bro",
    topic: "webdev",
    track: "webdev",
    title: "JavaScript Full Course (DOM & Projects)",
    channel: "Bro Code",
    duration: "12:00:00",
    summary: "Deep hands-on practice with DOM events, async/await, and mini web apps.",
    levels: ["beginner", "intermediate"],
    videoId: "8dWL3wF_OMw",
  },
  {
    id: "web-bootcamp",
    topic: "webdev",
    track: "webdev",
    title: "Frontend Web Development Bootcamp Course",
    channel: "freeCodeCamp.org",
    duration: "21:14:42",
    summary: "Complete HTML, CSS, and JavaScript path with real responsive projects.",
    levels: ["beginner", "intermediate"],
    videoId: "zJSY8tbf_ys",
  },
  {
    id: "web-react-fcc",
    topic: "webdev",
    track: "webdev",
    title: "React Course — Beginner's Tutorial",
    channel: "freeCodeCamp.org",
    duration: "11:55:27",
    summary: "Build 8 real React apps while mastering hooks, props, and conditional UI.",
    levels: ["intermediate", "advanced"],
    videoId: "bMknfKXIFA8",
  },

  // Machine Learning
  {
    id: "ml-3b1b",
    topic: "ml",
    track: "python",
    title: "But What Is a Neural Network?",
    channel: "3Blue1Brown",
    duration: "18:40",
    summary: "A crystal-clear visual introduction to weights, biases, and layers.",
    levels: ["beginner", "intermediate"],
    videoId: "aircAruvnKk",
  },
  {
    id: "ml-grad",
    topic: "ml",
    track: "python",
    title: "Gradient Descent — How Neural Networks Learn",
    channel: "3Blue1Brown",
    duration: "21:00",
    summary: "See cost functions as hills and learn how models step down to lower loss.",
    levels: ["beginner", "intermediate", "advanced"],
    videoId: "IHZwWFHWa-w",
  },
  {
    id: "ml-backprop",
    topic: "ml",
    track: "python",
    title: "Backpropagation, Intuitively",
    channel: "3Blue1Brown",
    duration: "13:53",
    summary: "Understand how nudges flow backward through every weight in a network.",
    levels: ["intermediate", "advanced"],
    videoId: "Ilg3gGewQ5U",
  },
  {
    id: "ml-karpathy",
    topic: "ml",
    track: "python",
    title: "The Spelled-Out Intro to Neural Networks",
    channel: "Andrej Karpathy",
    duration: "2:25:47",
    summary: "Build backpropagation and micrograd from scratch in plain Python.",
    levels: ["intermediate", "advanced"],
    videoId: "VMj-3S1tku0",
  },
  {
    id: "ml-llm-intro",
    topic: "ml",
    track: "python",
    title: "Intro to Large Language Models (1hr Talk)",
    channel: "Andrej Karpathy",
    duration: "59:47",
    summary: "How LLMs are trained, fine-tuned, aligned, and reasoned about as OS kernels.",
    levels: ["beginner", "intermediate", "advanced"],
    videoId: "zjkBMFhNj_g",
  },
  {
    id: "ml-gpt-scratch",
    topic: "ml",
    track: "python",
    title: "Let's Build GPT From Scratch, in Code",
    channel: "Andrej Karpathy",
    duration: "1:56:20",
    summary: "Write a real Transformer & self-attention loop step by step in PyTorch.",
    levels: ["advanced"],
    videoId: "kCc8FmEb1nY",
  },

  // Physics
  {
    id: "phys-mit",
    topic: "physics",
    track: "calculus",
    title: "Classical Mechanics — Lecture 1",
    channel: "MIT OpenCourseWare",
    duration: "49:02",
    summary: "Units, dimensional analysis, and how physicists model the real world.",
    levels: ["beginner", "intermediate", "advanced"],
    videoId: "wWnfJ0-xXRE",
  },
  {
    id: "phys-motion",
    topic: "physics",
    track: "calculus",
    title: "Motion in a Straight Line — Physics #1",
    channel: "CrashCourse",
    duration: "10:40",
    summary: "Velocity, acceleration, and kinematic graphs made crisp and visual.",
    levels: ["beginner"],
    videoId: "ZM8ECpBuQYE",
  },
  {
    id: "phys-newton",
    topic: "physics",
    track: "calculus",
    title: "Newton's Laws — Physics #5",
    channel: "CrashCourse",
    duration: "11:04",
    summary: "Force, mass, inertia, and free-body diagrams explained intuitively.",
    levels: ["beginner", "intermediate"],
    videoId: "kKKM8Y-u7ds",
  },

  // Computer Architecture
  {
    id: "arch-early",
    topic: "arch",
    track: "dsa",
    title: "Early Computing — Computer Science #1",
    channel: "CrashCourse",
    duration: "11:53",
    summary: "From abacuses to analytical engines and the first general-purpose machines.",
    levels: ["beginner"],
    videoId: "O5nskjZ_GoI",
  },
  {
    id: "arch-logic",
    topic: "arch",
    track: "dsa",
    title: "Boolean Logic & Logic Gates — CS #3",
    channel: "CrashCourse",
    duration: "10:07",
    summary: "How transistors form AND, OR, NOT, and XOR gates to compute anything.",
    levels: ["beginner", "intermediate"],
    videoId: "gI-qXk7XojA",
  },
  {
    id: "arch-alu",
    topic: "arch",
    track: "dsa",
    title: "How Computers Calculate — the ALU",
    channel: "CrashCourse",
    duration: "11:09",
    summary: "From binary logic gates to arithmetic circuits inside every CPU.",
    levels: ["beginner", "intermediate", "advanced"],
    videoId: "1I5ZMmrOfnA",
  },
  {
    id: "arch-cpu",
    topic: "arch",
    track: "dsa",
    title: "The Central Processing Unit (CPU)",
    channel: "CrashCourse",
    duration: "11:16",
    summary: "Fetch, decode, execute cycles, registers, and clock speeds demystified.",
    levels: ["beginner", "intermediate"],
    videoId: "FZGugASHd60",
  },

  // Harvard CS50x 2025 Official Lecture Playlist (Weeks 0–10, oEmbed-verified)
  {
    id: "cs50-2025-w0",
    topic: "cs50",
    track: "cs50",
    title: "CS50x 2025 - Lecture 0 - Scratch",
    channel: "CS50",
    duration: "Week 0",
    summary: "Computational thinking, binary, algorithms, abstraction, and your first Scratch project.",
    levels: ["beginner", "intermediate", "advanced"],
    videoId: "2WtPyqwTLKM",
  },
  {
    id: "cs50-2025-w1",
    topic: "cs50",
    track: "cs50",
    title: "CS50x 2025 - Lecture 1 - C",
    channel: "CS50",
    duration: "Week 1",
    summary: "Source code, compilers, variables, conditionals, loops, and functions in C.",
    levels: ["beginner", "intermediate"],
    videoId: "89cbCbWrM4U",
  },
  {
    id: "cs50-2025-w2",
    topic: "cs50",
    track: "cs50",
    title: "CS50x 2025 - Lecture 2 - Arrays",
    channel: "CS50",
    duration: "Week 2",
    summary: "Compiling, debugging, memory layout, arrays, strings, and command-line arguments.",
    levels: ["beginner", "intermediate"],
    videoId: "Y8qnryVy5sQ",
  },
  {
    id: "cs50-2025-w3",
    topic: "cs50",
    track: "cs50",
    title: "CS50x 2025 - Lecture 3 - Algorithms",
    channel: "CS50",
    duration: "Week 3",
    summary: "Linear vs binary search, Big-O notation, sorting algorithms, structs, and recursion.",
    levels: ["beginner", "intermediate", "advanced"],
    videoId: "iCx3zwK8Ms8",
  },
  {
    id: "cs50-2025-w4",
    topic: "cs50",
    track: "cs50",
    title: "CS50x 2025 - Lecture 4 - Memory",
    channel: "CS50",
    duration: "Week 4",
    summary: "Hexadecimal, pointers, dynamic allocation (`malloc`/`free`), stack vs heap, and file I/O.",
    levels: ["intermediate", "advanced"],
    videoId: "kcRdFGbzR1I",
  },
  {
    id: "cs50-2025-w5",
    topic: "cs50",
    track: "cs50",
    title: "CS50x 2025 - Lecture 5 - Data Structures",
    channel: "CS50",
    duration: "Week 5",
    summary: "Linked lists, hash tables, tries, stacks, queues, and binary search trees in C.",
    levels: ["intermediate", "advanced"],
    videoId: "aV8LlSmd1E8",
  },
  {
    id: "cs50-2025-w6",
    topic: "cs50",
    track: "cs50",
    title: "CS50x 2025 - Lecture 6 - Python",
    channel: "CS50",
    duration: "Week 6",
    summary: "Translating C intuition into clean, expressive Python syntax, libraries, and dictionaries.",
    levels: ["beginner", "intermediate"],
    videoId: "0eNc5lJfZFM",
  },
  {
    id: "cs50-2025-w7",
    topic: "cs50",
    track: "cs50",
    title: "CS50x 2025 - Lecture 7 - SQL",
    channel: "CS50",
    duration: "Week 7",
    summary: "Relational databases, schemas, joins, indexes, SQLite, and preventing SQL injection.",
    levels: ["beginner", "intermediate", "advanced"],
    videoId: "ZA25WHO62ZA",
  },
  {
    id: "cs50-2025-w8",
    topic: "cs50",
    track: "cs50",
    title: "CS50x 2025 - Lecture 8 - HTML, CSS, JavaScript",
    channel: "CS50",
    duration: "Week 8",
    summary: "How the internet works, HTTP, semantic HTML, modern CSS styling, and DOM scripting.",
    levels: ["beginner", "intermediate"],
    videoId: "xiWUL3M9D8c",
  },
  {
    id: "cs50-2025-w9",
    topic: "cs50",
    track: "cs50",
    title: "CS50x 2025 - Lecture 9 - Flask",
    channel: "CS50",
    duration: "Week 9",
    summary: "Full-stack web apps with Flask routes, Jinja templates, forms, sessions, and APIs.",
    levels: ["intermediate", "advanced"],
    videoId: "1r-dFbPQ7Z8",
  },
  // Harvard CS50x 2025 Lecture 10
  {
    id: "cs50-2025-w10",
    topic: "cs50",
    track: "cs50",
    title: "CS50x 2025 - Lecture 10 - The End",
    channel: "CS50",
    duration: "Week 10",
    summary: "Course wrap-up, AI context, real-world engineering next steps, and final project inspiration.",
    levels: ["beginner", "intermediate", "advanced"],
    videoId: "WGEy-Bu5Hos",
  },

  // Harvard CS50P — Introduction to Programming with Python (Weeks 0–9, oEmbed-verified)
  {
    id: "cs50p-w0",
    topic: "cs50p",
    track: "cs50p",
    title: "CS50P - Lecture 0 - Functions, Variables",
    channel: "CS50",
    duration: "Week 0",
    summary: "Variables, strings, integers, floats, return values, and defining your own functions in Python.",
    levels: ["beginner"],
    videoId: "JP7ITIXGpHk",
  },
  {
    id: "cs50p-w1",
    topic: "cs50p",
    track: "cs50p",
    title: "CS50P - Lecture 1 - Conditionals",
    channel: "CS50",
    duration: "Week 1",
    summary: "Booleans, `if`/`elif`/`else`, `match`, logical operators, and clean branching.",
    levels: ["beginner"],
    videoId: "_b6NgY_pMdw",
  },
  {
    id: "cs50p-w2",
    topic: "cs50p",
    track: "cs50p",
    title: "CS50P - Lecture 2 - Loops",
    channel: "CS50",
    duration: "Week 2",
    summary: "`while`, `for`, `range`, lists, dictionaries, and nested iteration patterns.",
    levels: ["beginner"],
    videoId: "-7xg8pGcP6w",
  },
  {
    id: "cs50p-w3",
    topic: "cs50p",
    track: "cs50p",
    title: "CS50P - Lecture 3 - Exceptions",
    channel: "CS50",
    duration: "Week 3",
    summary: "Catching runtime errors cleanly with `try`, `except`, `else`, and defensive input loops.",
    levels: ["beginner", "intermediate"],
    videoId: "LW7g1169v7w",
  },
  {
    id: "cs50p-w4",
    topic: "cs50p",
    track: "cs50p",
    title: "CS50P - Lecture 4 - Libraries",
    channel: "CS50",
    duration: "Week 4",
    summary: "Standard modules, `pip` packages, command-line arguments, APIs, and custom modules.",
    levels: ["beginner", "intermediate"],
    videoId: "MztLZWibctI",
  },
  {
    id: "cs50p-w5",
    topic: "cs50p",
    track: "cs50p",
    title: "CS50P - Lecture 5 - Unit Tests",
    channel: "CS50",
    duration: "Week 5",
    summary: "Assertions, `pytest`, edge-case coverage, and organizing testable Python code.",
    levels: ["intermediate"],
    videoId: "tIrcxwLqzjQ",
  },
  {
    id: "cs50p-w6",
    topic: "cs50p",
    track: "cs50p",
    title: "CS50P - Lecture 6 - File I/O",
    channel: "CS50",
    duration: "Week 6",
    summary: "Reading and writing text files, CSVs, context managers (`with`), and binary media.",
    levels: ["intermediate"],
    videoId: "KD-Yoel6EVQ",
  },
  {
    id: "cs50p-w7",
    topic: "cs50p",
    track: "cs50p",
    title: "CS50P - Lecture 7 - Regular Expressions",
    channel: "CS50",
    duration: "Week 7",
    summary: "Pattern matching, validation, capture groups, and cleaning real-world text with `re`.",
    levels: ["intermediate", "advanced"],
    videoId: "hy3sd9MOAcc",
  },
  {
    id: "cs50p-w8",
    topic: "cs50p",
    track: "cs50p",
    title: "CS50P - Lecture 8 - Object-Oriented Programming",
    channel: "CS50",
    duration: "Week 8",
    summary: "Classes, properties, dunder methods, inheritance, and clean object design in Python.",
    levels: ["intermediate", "advanced"],
    videoId: "e4fwY9ZsxPw",
  },
  {
    id: "cs50p-w9",
    topic: "cs50p",
    track: "cs50p",
    title: "CS50P - Lecture 9 - Et Cetera",
    channel: "CS50",
    duration: "Week 9",
    summary: "Sets, type hints, docstrings, unpacking, generators, `map`/`filter`, and Pythonic polish.",
    levels: ["intermediate", "advanced"],
    videoId: "6pgodt1mezg",
  },

  // Harvard CS50AI — Artificial Intelligence with Python (Weeks 0–6, oEmbed-verified)
  {
    id: "cs50ai-w0",
    topic: "cs50ai",
    track: "cs50ai",
    title: "CS50AI - Lecture 0 - Search",
    channel: "CS50",
    duration: "Week 0",
    summary: "DFS, BFS, greedy best-first, A*, minimax, and alpha-beta pruning for intelligent agents.",
    levels: ["intermediate", "advanced"],
    videoId: "WbzNRTTrX0g",
  },
  {
    id: "cs50ai-w1",
    topic: "cs50ai",
    track: "cs50ai",
    title: "CS50AI - Lecture 1 - Knowledge",
    channel: "CS50",
    duration: "Week 1",
    summary: "Propositional logic, entailment, model checking, inference rules, and resolution.",
    levels: ["intermediate", "advanced"],
    videoId: "HWQLez87vqM",
  },
  {
    id: "cs50ai-w2",
    topic: "cs50ai",
    track: "cs50ai",
    title: "CS50AI - Lecture 2 - Uncertainty",
    channel: "CS50",
    duration: "Week 2",
    summary: "Probability, Bayes' rule, Bayesian networks, sampling, and Markov models.",
    levels: ["intermediate", "advanced"],
    videoId: "D8RRq3TbtHU",
  },
  {
    id: "cs50ai-w3",
    topic: "cs50ai",
    track: "cs50ai",
    title: "CS50AI - Lecture 3 - Optimization",
    channel: "CS50",
    duration: "Week 3",
    summary: "Local search, hill climbing, simulated annealing, linear programming, and CSPs.",
    levels: ["intermediate", "advanced"],
    videoId: "qK46ET1xk2A",
  },
  {
    id: "cs50ai-w4",
    topic: "cs50ai",
    track: "cs50ai",
    title: "CS50AI - Lecture 4 - Learning",
    channel: "CS50",
    duration: "Week 4",
    summary: "Supervised learning, k-NN, perceptrons, SVMs, overfitting, and reinforcement learning.",
    levels: ["intermediate", "advanced"],
    videoId: "-g0iJjnO2_w",
  },
  {
    id: "cs50ai-w5",
    topic: "cs50ai",
    track: "cs50ai",
    title: "CS50AI - Lecture 5 - Neural Networks",
    channel: "CS50",
    duration: "Week 5",
    summary: "Gradient descent, backpropagation, CNNs, pooling, dropout, and RNN intuition.",
    levels: ["advanced"],
    videoId: "J1QD9hLDEDY",
  },
  {
    id: "cs50ai-w6",
    topic: "cs50ai",
    track: "cs50ai",
    title: "CS50AI - Lecture 6 - Language",
    channel: "CS50",
    duration: "Week 6",
    summary: "Syntax, n-grams, word embeddings, attention, transformers, and modern LLMs.",
    levels: ["intermediate", "advanced"],
    videoId: "QAZc9xsQNjQ",
  },

  // Harvard CS50 Cybersecurity (Weeks 0–4, oEmbed-verified)
  {
    id: "cs50cyber-w0",
    topic: "cs50cyber",
    track: "cs50cyber",
    title: "CS50 Cybersecurity - Lecture 0 - Securing Accounts",
    channel: "CS50",
    duration: "Week 0",
    summary: "Passwords, brute force, phishing, passkeys, MFA, and account defense.",
    levels: ["beginner", "intermediate"],
    videoId: "fJYdAN4Vh5c",
  },
  {
    id: "cs50cyber-w1",
    topic: "cs50cyber",
    track: "cs50cyber",
    title: "CS50 Cybersecurity - Lecture 1 - Securing Data",
    channel: "CS50",
    duration: "Week 1",
    summary: "Hashing, salting, symmetric vs asymmetric encryption, TLS/HTTPS, and digital signatures.",
    levels: ["beginner", "intermediate"],
    videoId: "X3DVaMnl5n8",
  },
  {
    id: "cs50cyber-w2",
    topic: "cs50cyber",
    track: "cs50cyber",
    title: "CS50 Cybersecurity - Lecture 2 - Securing Systems",
    channel: "CS50",
    duration: "Week 2",
    summary: "Network threats, malware, firewalls, DoS/DDoS, VPNs, and OS hardening.",
    levels: ["beginner", "intermediate", "advanced"],
    videoId: "9phdZjF8qOk",
  },
  {
    id: "cs50cyber-w3",
    topic: "cs50cyber",
    track: "cs50cyber",
    title: "CS50 Cybersecurity - Lecture 3 - Securing Software",
    channel: "CS50",
    duration: "Week 3",
    summary: "Injection attacks, XSS, CSRF, buffer overflows, secure coding, and audits.",
    levels: ["intermediate", "advanced"],
    videoId: "5rsKrTh3fAo",
  },
  {
    id: "cs50cyber-w4",
    topic: "cs50cyber",
    track: "cs50cyber",
    title: "CS50 Cybersecurity - Lecture 4 - Preserving Privacy",
    channel: "CS50",
    duration: "Week 4",
    summary: "Cookies, tracking, browser fingerprinting, anonymity, Tor, and privacy trade-offs.",
    levels: ["beginner", "intermediate", "advanced"],
    videoId: "6IeqJtudKnk",
  },

  // Other / CS Foundations
  {
    id: "other-learn",
    topic: "other",
    track: "python",
    title: "CS50's Introduction to Programming (Lecture 0)",
    channel: "CS50",
    duration: "1:45:00",
    summary: "Problem-solving mindset, abstraction, and foundational computer science.",
    levels: ["beginner", "intermediate", "advanced"],
    videoId: "8mAITcNt710",
  },
];

export function scoreCourseForUser(
  course: CatalogCourse,
  topics: string[],
  level: SkillLevel
): number {
  const topicMatch = topics.includes(course.topic);
  const levelMatch = course.levels.includes(level);
  if (topicMatch && levelMatch) return 98 - (course.levels[0] === level ? 0 : 2);
  if (topicMatch) return 91;
  if (levelMatch) return 84;
  return 76;
}

export function getPersonalizedFeed(
  topics: string[],
  level: SkillLevel,
  filterTopic = "all"
): (CatalogCourse & { match: number })[] {
  const effectiveTopics = topics.length > 0 ? topics : ["python", "dsa", "calculus"];
  const scored = COURSE_CATALOG.map((course) => ({
    ...course,
    match: scoreCourseForUser(course, effectiveTopics, level),
  })).sort((a, b) => b.match - a.match);

  if (filterTopic === "all") return scored;
  if (SERIES_TOPICS.has(filterTopic)) {
    return COURSE_CATALOG.filter((c) => c.topic === filterTopic).map((course) => ({
      ...course,
      match: scoreCourseForUser(course, effectiveTopics, level),
    }));
  }
  return scored.filter((c) => c.topic === filterTopic);
}

export function getPlaylistCourses(track: string): CatalogCourse[] {
  return COURSE_CATALOG.filter((c) => c.track === track);
}

export function getSeriesByTrack(track: string | undefined): CourseSeriesMeta | undefined {
  if (!track) return undefined;
  return COURSE_SERIES.find((s) => s.track === track);
}

export function stripLecturePrefix(title: string): string {
  return title.replace(/^CS50(?:x 2025|P|AI| Cybersecurity)\s*-\s*Lecture \d+\s*-\s*/i, "");
}

export function getTopicLabel(topicId: string): string {
  return TOPIC_LIST.find((t) => t.id === topicId)?.label ?? topicId;
}

export function getCourseByVideoId(videoId: string): CatalogCourse | undefined {
  return COURSE_CATALOG.find((c) => c.videoId === videoId);
}
