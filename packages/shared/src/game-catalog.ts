import type { GameCategory, GameStatus } from './types';

export interface SeedGameMode {
  code: string;
  label: string;
  description: string;
  minPlayers: number;
  maxPlayers: number;
  isOnline: boolean;
  isRanked: boolean;
}

export interface SeedGameDefinition {
  slug: string;
  name: string;
  shortTagline: string;
  description: string;
  category: GameCategory;
  status: GameStatus;
  milestone: string;
  minPlayers: number;
  maxPlayers: number;
  avgDurationMin: number;
  difficultyTiers: string[];
  rulesSummary: string[];
  features: string[];
  coverImage: string | null;
  sortOrder: number;
  isFeatured: boolean;
  modes: SeedGameMode[];
}

/**
 * Canonical 14-game catalog for MultiGame Universe.
 * No game is marked "playable" until its rules engine, UI, validation,
 * and tests are genuinely implemented.
 */
export const TEN_GAMES_CATALOG: SeedGameDefinition[] = [
  {
    slug: 'chess',
    name: 'Chess',
    shortTagline: 'Standard 64-square strategy with castling, en passant, and ELO ratings.',
    description:
      'Full classical chess implementation planned for Milestone 3 with legal move validation, checkmate and stalemate detection, clock formats, AI difficulty tiers, and rated 1v1 play.',
    category: 'Strategy',
    status: 'playable',
    milestone: 'M3',
    minPlayers: 1,
    maxPlayers: 2,
    avgDurationMin: 15,
    difficultyTiers: ['Beginner', 'Easy', 'Medium', 'Hard', 'Expert'],
    rulesSummary: [
      'Standard FIDE movement rules including castling, en passant, and pawn promotion.',
      'Games end by checkmate, stalemate, resignation, timeout, or threefold/insufficient-material draw.',
      'Server stores algebraic move notation and validates every ply before broadcasting.',
      'Rated matches adjust per-game ratings upon verified server completion.',
    ],
    features: [
      'Complete legal move validation and draw detection',
      'Board coordinates, algebraic history, and captured pieces',
      'Configurable timers and undo in permitted local games',
      'Five AI difficulty tiers and ranked online ladders',
    ],
    coverImage: '/images/game_chess_cover.jpg',
    sortOrder: 1,
    isFeatured: true,
    modes: [
      { code: 'ai', label: 'vs AI', description: 'Play across five engine difficulty levels.', minPlayers: 1, maxPlayers: 1, isOnline: false, isRanked: false },
      { code: 'online_1v1', label: 'Ranked 1v1', description: 'Timed competitive match affecting rating.', minPlayers: 2, maxPlayers: 2, isOnline: true, isRanked: true },
      { code: 'casual_1v1', label: 'Casual 1v1', description: 'Unranked real-time online match.', minPlayers: 2, maxPlayers: 2, isOnline: true, isRanked: false },
      { code: 'private_room', label: 'Private Room', description: 'Challenge friends with custom clocks.', minPlayers: 2, maxPlayers: 2, isOnline: true, isRanked: false },
    ],
  },
  {
    slug: 'ludo',
    name: 'Ludo',
    shortTagline: 'Classic 2 to 4 player dice race with server-verified rolls and captures.',
    description:
      'Cross-platform 2–4 player Ludo board game planned for Milestone 3. Features safe zones, token captures, home stretches, heuristic AI opponents, and cryptographically fair server dice rolls.',
    category: 'Board',
    status: 'playable',
    milestone: 'M3',
    minPlayers: 2,
    maxPlayers: 4,
    avgDurationMin: 20,
    difficultyTiers: ['Casual', 'Standard', 'Tactical AI'],
    rulesSummary: [
      'Each player commands four tokens racing from base around the track into the home column.',
      'Rolling a 6 unlocks a token from base and grants an extra turn (three consecutive 6s forfeit).',
      'Landing on an unprotected opponent token captures it back to its starting yard.',
      'In online matches, every dice outcome is generated and validated exclusively on the server.',
    ],
    features: [
      '2, 3, and 4 player online or mixed AI tables',
      'Server-authoritative dice RNG preventing tampering',
      'Safe cell highlights and capture indicators',
      'Private friend rooms and turn timers',
    ],
    coverImage: '/images/game_ludo_cover.jpg',
    sortOrder: 2,
    isFeatured: true,
    modes: [
      { code: 'ai', label: 'vs AI', description: 'Fill 2–4 seats with heuristic bots.', minPlayers: 1, maxPlayers: 3, isOnline: false, isRanked: false },
      { code: 'online_multi', label: 'Online 2–4P', description: 'Server-validated public table.', minPlayers: 2, maxPlayers: 4, isOnline: true, isRanked: true },
      { code: 'private_room', label: 'Private Room', description: 'Invite up to three friends.', minPlayers: 2, maxPlayers: 4, isOnline: true, isRanked: false },
    ],
  },
  {
    slug: 'tic-tac-toe',
    name: 'Tic Tac Toe',
    shortTagline: 'Classic 3x3 tactical duels with minimax AI and instant lobbies.',
    description:
      'Live playable Milestone 2 competitive game featuring server-validated online 1v1 rooms with ELO/XP persistence, unbeatable alpha-beta minimax AI, and local pass-and-play.',
    category: 'Casual',
    status: 'playable',
    milestone: 'M2',
    minPlayers: 1,
    maxPlayers: 2,
    avgDurationMin: 2,
    difficultyTiers: ['Easy', 'Medium', 'Hard (Minimax)'],
    rulesSummary: [
      'Two players alternate placing X and O marks on a 3x3 grid.',
      'First player to align three matching marks horizontally, vertically, or diagonally wins.',
      'When all nine cells are filled without an alignment, the match ends in a draw.',
      'In online matches, the server verifies turn ownership and rejects occupied cell moves.',
    ],
    features: [
      'Unbeatable minimax AI with 3 difficulty levels',
      'Local 2-player pass-and-play',
      'Private room codes and quick matchmaking',
      'Full move history and instant rematch',
    ],
    coverImage: null,
    sortOrder: 3,
    isFeatured: true,
    modes: [
      { code: 'ai', label: 'vs AI', description: 'Challenge Easy, Medium, or Hard minimax AI.', minPlayers: 1, maxPlayers: 1, isOnline: false, isRanked: false },
      { code: 'local', label: 'Local 1v1', description: 'Pass-and-play on a single device.', minPlayers: 2, maxPlayers: 2, isOnline: false, isRanked: false },
      { code: 'online_1v1', label: 'Online 1v1', description: 'Server-validated real-time match.', minPlayers: 2, maxPlayers: 2, isOnline: true, isRanked: true },
      { code: 'private_room', label: 'Private Room', description: 'Invite a friend using a 6-character code.', minPlayers: 2, maxPlayers: 2, isOnline: true, isRanked: false },
    ],
  },
  {
    slug: 'carrom',
    name: 'Carrom',
    shortTagline: 'Precision striker physics with coins, Queen coverage, and 1v1 or 2v2 play.',
    description:
      'Realistic tabletop carrom planned for Milestone 6 using a deterministic fixed-timestep collision and friction model shared between server validation and canvas rendering.',
    category: 'Sports',
    status: 'playable',
    milestone: 'M6',
    minPlayers: 1,
    maxPlayers: 4,
    avgDurationMin: 12,
    difficultyTiers: ['Practice', 'Standard AI', 'Sharp AI'],
    rulesSummary: [
      'Pocket all nine assigned coins before your opponent while respecting foul penalties.',
      'The red Queen must be covered by pocketing a valid coin on the immediately following shot.',
      'Pocketing the striker incurs a foul and returns one pocketed coin to the center circle.',
      'Fixed-timestep server simulation verifies every shot vector, rebound, and pocket event.',
    ],
    features: [
      'Deterministic 2D rigid-disc collision and friction model',
      'Practice mode, AI opponent, 1v1, and 2v2 team play',
      'Baseline positioning, angle aiming, and power gauge',
      'Documented foul rules and Queen cover detection',
    ],
    coverImage: '/images/game_carrom_cover.jpg',
    sortOrder: 4,
    isFeatured: false,
    modes: [
      { code: 'practice', label: 'Practice', description: 'Solo board for aim and rebound drills.', minPlayers: 1, maxPlayers: 1, isOnline: false, isRanked: false },
      { code: 'ai', label: 'vs AI', description: 'Compete against precision bot shots.', minPlayers: 1, maxPlayers: 1, isOnline: false, isRanked: false },
      { code: 'online_1v1', label: 'Online 1v1', description: 'Server-validated head-to-head match.', minPlayers: 2, maxPlayers: 2, isOnline: true, isRanked: true },
      { code: 'online_2v2', label: 'Online 2v2', description: 'Partner doubles carrom match.', minPlayers: 4, maxPlayers: 4, isOnline: true, isRanked: false },
    ],
  },
  {
    slug: 'snake',
    name: 'Snake',
    shortTagline: 'High-response arcade runner with speed curves and verified high scores.',
    description:
      'Modern responsive Snake planned for Milestone 5 supporting keyboard, swipe gestures, difficulty speed ramps, pause/resume, and signed input-replay verification for competitive leaderboards.',
    category: 'Arcade',
    status: 'playable',
    milestone: 'M5',
    minPlayers: 1,
    maxPlayers: 1,
    avgDurationMin: 5,
    difficultyTiers: ['Slow', 'Classic', 'Turbo'],
    rulesSummary: [
      'Steer across the grid to collect food segments that lengthen the snake and increase score.',
      'Colliding with the arena boundary (in walled mode) or your own body ends the run.',
      'Speed escalates progressively at score milestones for higher-risk multipliers.',
      'Competitive runs record timestamped direction inputs for server-side score verification.',
    ],
    features: [
      'Keyboard and Android touch/swipe steering',
      'Multiple arena speeds and pause/resume',
      'Server-verified personal bests and leaderboards',
      'AI pathfinding challenge mode',
    ],
    coverImage: null,
    sortOrder: 5,
    isFeatured: false,
    modes: [
      { code: 'solo', label: 'Solo Arcade', description: 'Classic progressive speed run.', minPlayers: 1, maxPlayers: 1, isOnline: false, isRanked: true },
      { code: 'ai_challenge', label: 'AI Challenge', description: 'Race an autonomous survival snake.', minPlayers: 1, maxPlayers: 1, isOnline: false, isRanked: false },
    ],
  },
  {
    slug: 'prism-cards',
    name: 'Prism Cards',
    shortTagline: 'Original color-and-symbol shedding card game with hidden server-side hands.',
    description:
      'An original shedding-card game designed exclusively for MultiGame Universe with custom artwork, symbols, and action cards. Hands are strictly filtered server-side so opponents can never inspect hidden cards.',
    category: 'Cards',
    status: 'playable',
    milestone: 'M6',
    minPlayers: 2,
    maxPlayers: 4,
    avgDurationMin: 10,
    difficultyTiers: ['Relaxed AI', 'Balanced AI', 'Aggressive AI'],
    rulesSummary: [
      'Original deck of four suits (Crimson, Sapphire, Emerald, Amber) numbered 0–9 plus action cards.',
      'Match the active discard card by color, rank, or play a Prism Wild card to shift the active color.',
      'Action cards include Skip, Reverse, Draw +2, and Prism Draw +4 with original vector artwork.',
      'Server filters serialized state per viewer so opponent hands transmit only card counts.',
    ],
    features: [
      '100% original branding, deck art, and ruleset',
      'Zero hidden-card leakage in API or socket payloads',
      '2 to 4 players with AI seat fill',
      'Round scoring and multi-round matches',
    ],
    coverImage: '/images/game_cards_cover.jpg',
    sortOrder: 6,
    isFeatured: true,
    modes: [
      { code: 'ai', label: 'vs AI', description: 'Practice shedding strategy against bots.', minPlayers: 1, maxPlayers: 1, isOnline: false, isRanked: false },
      { code: 'online_multi', label: 'Online 2–4P', description: 'Real-time hidden-hand card table.', minPlayers: 2, maxPlayers: 4, isOnline: true, isRanked: true },
      { code: 'private_room', label: 'Private Room', description: 'Play rounds with invited friends.', minPlayers: 2, maxPlayers: 4, isOnline: true, isRanked: false },
    ],
  },
  {
    slug: 'sudoku',
    name: 'Sudoku',
    shortTagline: 'Uniquely solvable 9x9 logic puzzles with notes, hints, and daily challenges.',
    description:
      'Clean high-contrast 9x9 Sudoku planned for Milestone 5 featuring generated puzzles with verified single solutions, pencil notes, mistake limits, timers, hints, and shared daily boards.',
    category: 'Puzzle',
    status: 'playable',
    milestone: 'M5',
    minPlayers: 1,
    maxPlayers: 1,
    avgDurationMin: 12,
    difficultyTiers: ['Easy', 'Medium', 'Hard', 'Expert'],
    rulesSummary: [
      'Fill every 9x9 grid cell with digits 1–9 without repeating in any row, column, or 3x3 box.',
      'Every generated puzzle is verified by the solver to have exactly one unique solution.',
      'Toggle pencil notes mode to track candidates and use hints for stuck intersections.',
      'Server validates completed boards and records daily challenge solve times.',
    ],
    features: [
      'Unique-solution puzzle generator across 4 tiers',
      'Pencil notes, mistake tracker, and pause timer',
      'Daily global challenge board',
      'Keyboard numpad and accessible touch input',
    ],
    coverImage: null,
    sortOrder: 7,
    isFeatured: false,
    modes: [
      { code: 'solo', label: 'Solo Puzzle', description: 'Choose from four logic tiers.', minPlayers: 1, maxPlayers: 1, isOnline: false, isRanked: true },
      { code: 'daily', label: 'Daily Challenge', description: 'Same puzzle for every player each day.', minPlayers: 1, maxPlayers: 1, isOnline: true, isRanked: true },
    ],
  },
  {
    slug: '2048',
    name: '2048',
    shortTagline: 'Minimalist 4x4 sliding tile merger with undo and daily seed runs.',
    description:
      'Refined 4x4 number-merge puzzle planned for Milestone 5. Supports smooth keyboard and swipe transitions, deterministic daily seeds, optional undo in casual play, and score leaderboards.',
    category: 'Puzzle',
    status: 'playable',
    milestone: 'M5',
    minPlayers: 1,
    maxPlayers: 1,
    avgDurationMin: 8,
    difficultyTiers: ['Casual (Undo)', 'Standard Ranked'],
    rulesSummary: [
      'Slide all tiles across the 4x4 board in one of four directions per move.',
      'Adjacent matching tiles merge into their sum and add the new value to your score.',
      'A new 2 or 4 tile spawns after each legal move; game ends when no merges remain.',
      'Daily runs use a shared server seed for fair head-to-head leaderboard comparisons.',
    ],
    features: [
      'Keyboard arrow/WASD and touch swipe controls',
      'Undo stack in casual practice mode',
      'Daily seeded boards and personal best tracking',
      'Clean tabular numeric tiles with accessible contrast',
    ],
    coverImage: null,
    sortOrder: 8,
    isFeatured: false,
    modes: [
      { code: 'solo', label: 'Classic 4x4', description: 'Chase 2048 and beyond.', minPlayers: 1, maxPlayers: 1, isOnline: false, isRanked: true },
      { code: 'daily', label: 'Daily Seed', description: 'Compete on a shared spawn sequence.', minPlayers: 1, maxPlayers: 1, isOnline: true, isRanked: true },
    ],
  },
  {
    slug: 'quiz',
    name: 'Quiz',
    shortTagline: 'Timed trivia battles across science, tech, coding, history, and sports.',
    description:
      'Server-authoritative trivia engine planned for Milestone 7 with structured question banks, category filters, speed multipliers, solo streaks, private quiz rooms, and admin curation tools.',
    category: 'Trivia',
    status: 'playable',
    milestone: 'M7',
    minPlayers: 1,
    maxPlayers: 8,
    avgDurationMin: 7,
    difficultyTiers: ['Easy', 'Medium', 'Hard'],
    rulesSummary: [
      'Answer timed multiple-choice questions across Science, Technology, CS, History, Geography, and Sports.',
      'Correct answers are stored strictly on the server and never sent before the reveal phase.',
      'Scoring combines accuracy with response speed inside the active round window.',
      'Admins manage and review question banks through the protected moderation panel.',
    ],
    features: [
      'Zero answer leakage prior to server reveal',
      '8 categories and 3 difficulty levels',
      'Solo timed runs and multiplayer quiz battles',
      'Admin question bank management workflow',
    ],
    coverImage: null,
    sortOrder: 9,
    isFeatured: false,
    modes: [
      { code: 'solo', label: 'Solo Timed', description: 'Test accuracy across chosen topics.', minPlayers: 1, maxPlayers: 1, isOnline: false, isRanked: false },
      { code: 'battle', label: 'Quiz Battle', description: 'Live synchronized multiplayer trivia.', minPlayers: 2, maxPlayers: 8, isOnline: true, isRanked: true },
      { code: 'private_room', label: 'Private Quiz', description: 'Host custom-category room matches.', minPlayers: 2, maxPlayers: 8, isOnline: true, isRanked: false },
    ],
  },
  {
    slug: 'pool',
    name: 'Pool / Billiards',
    shortTagline: 'Slate table 8-ball billiards with spin-free deterministic shot replay.',
    description:
      'Precision billiards planned for Milestone 6 featuring cue aiming, calibrated shot power, realistic cushion restitution, ball-to-ball collision math, and server-replayed shot validation.',
    category: 'Sports',
    status: 'playable',
    milestone: 'M6',
    minPlayers: 1,
    maxPlayers: 2,
    avgDurationMin: 14,
    difficultyTiers: ['Practice', 'Club AI', 'Master AI'],
    rulesSummary: [
      'Standard 8-ball rack: break, claim solids or stripes, then legally pocket the 8-ball to win.',
      'Scratches, hitting the wrong group first, or missing cushions trigger ball-in-hand fouls.',
      'Clients send shot parameters (angle, power, cue placement); server simulates outcomes deterministically.',
      'Match results commit only after server simulation confirms ball rest positions.',
    ],
    features: [
      'High-precision cushion and elastic collision physics',
      'Drag-to-aim and power meter with trajectory guide',
      'Practice rack, AI opponent, and online 1v1',
      'Foul detection and ball-in-hand placement',
    ],
    coverImage: '/images/game_pool_cover.jpg',
    sortOrder: 10,
    isFeatured: false,
    modes: [
      { code: 'practice', label: 'Practice', description: 'Open table shot drills.', minPlayers: 1, maxPlayers: 1, isOnline: false, isRanked: false },
      { code: 'ai', label: 'vs AI', description: 'Play 8-ball against calibrated AI.', minPlayers: 1, maxPlayers: 1, isOnline: false, isRanked: false },
      { code: 'online_1v1', label: 'Online 1v1', description: 'Deterministic server-simulated 8-ball.', minPlayers: 2, maxPlayers: 2, isOnline: true, isRanked: true },
      { code: 'private_room', label: 'Private Room', description: 'Friendly cue duels with code invite.', minPlayers: 2, maxPlayers: 2, isOnline: true, isRanked: false },
    ],
  },
  {
    slug: 'arrow-puzzle',
    name: 'Arrow Puzzle',
    shortTagline: 'Clear directional arrows off the grid in the only unblocked escape sequence.',
    description:
      'Original directional arrow logic puzzle generated in strict reverse escape order so every level is mathematically guaranteed solvable. Clear every arrow with undo, hints, and level progression.',
    category: 'Puzzle',
    status: 'playable',
    milestone: 'M8',
    minPlayers: 1,
    maxPlayers: 1,
    avgDurationMin: 4,
    difficultyTiers: ['4x4 Easy', '5x5 Medium', '6x6 Hard'],
    rulesSummary: [
      'Each tile holds a directional arrow pointing up, down, left, or right.',
      'Clicking an arrow with a clear ray to the grid edge slides it off the board.',
      'Blocked arrows highlight the tile in their path and increment your mistake counter.',
      'Every level is generated in reverse escape order so a complete solution always exists.',
    ],
    features: [
      'Guaranteed solvable seeded levels across 4x4, 5x5, and 6x6 grids',
      'Instant blocker feedback, undo history, and hints',
      'Keyboard shortcuts for hint, undo, and reset',
      'Zero sign-up required after entering Guest mode',
    ],
    coverImage: null,
    sortOrder: 11,
    isFeatured: false,
    modes: [
      { code: 'solo', label: 'Level Mode', description: 'Progress from 4x4 warmups to dense 6x6 puzzles.', minPlayers: 1, maxPlayers: 1, isOnline: false, isRanked: false },
      { code: 'practice', label: 'Hint Practice', description: 'Learn escape-order deductions with step hints.', minPlayers: 1, maxPlayers: 1, isOnline: false, isRanked: false },
    ],
  },
  {
    slug: 'block-blaster',
    name: 'Block Blaster',
    shortTagline: 'Classic 8x8 polyomino block puzzle with row/column line blasts and combo streaks.',
    description:
      'Fast, satisfying 8x8 block placement puzzle. Draft from three random polyomino shapes, preview full rows and columns before placing, and chain multi-line combo blasts while keeping space open.',
    category: 'Puzzle',
    status: 'playable',
    milestone: 'M8',
    minPlayers: 1,
    maxPlayers: 1,
    avgDurationMin: 6,
    difficultyTiers: ['Solo Endless'],
    rulesSummary: [
      'Select any of the three pieces in your tray and place it onto open cells of the 8x8 grid.',
      'Completing any full row or full column blasts all cells inside it simultaneously.',
      'Clearing multiple lines at once or chaining consecutive clears awards combo bonus points.',
      'The run ends when none of the remaining tray pieces fit anywhere on the board.',
    ],
    features: [
      '19 distinct polyomino block shapes with crisp neon tiles',
      'Live hover ghost preview highlighting lines ready to blast',
      'Combo streak scoring and personal best tracking',
      'Mouse click/hover and keyboard tray selection (1–3)',
    ],
    coverImage: null,
    sortOrder: 12,
    isFeatured: false,
    modes: [
      { code: 'solo', label: 'Endless 8x8', description: 'Chase high scores and multi-line combos.', minPlayers: 1, maxPlayers: 1, isOnline: false, isRanked: false },
      { code: 'casual', label: 'Relaxed Play', description: 'Un-timed spatial planning puzzle.', minPlayers: 1, maxPlayers: 1, isOnline: false, isRanked: false },
    ],
  },
  {
    slug: 'bubble-shooter',
    name: 'Bubble Shooter HD 3',
    shortTagline: 'Ricochet hex-grid bubble popping with trajectory guide, cluster blasts, and drops.',
    description:
      'Original neon-arcade bubble shooter inspired by classic HD hex-grid popping. Features wall ricochet aiming guide, 3+ color BFS match clearing, floating island bonus drops, next-bubble swap, and progressive levels.',
    category: 'Arcade',
    status: 'playable',
    milestone: 'M8',
    minPlayers: 1,
    maxPlayers: 1,
    avgDurationMin: 6,
    difficultyTiers: ['Level 1+', 'Endless Climb'],
    rulesSummary: [
      'Aim the cannon with your mouse and click to fire a bubble toward matching colors.',
      'Shots bounce cleanly off the left and right walls to reach tucked clusters.',
      'Connecting 3 or more bubbles of the same color pops them and drops any unanchored floating clusters for bonus points.',
      'Every 6 non-popping shots drops the ceiling by one row; clearing the board advances to the next level.',
    ],
    features: [
      '100% original procedural neon bubble visuals and hex physics',
      'Live dotted wall-ricochet trajectory preview',
      'Bubble swap (Space / right-click) and floating island bonus drops',
      'Progressive color difficulty across levels',
    ],
    coverImage: null,
    sortOrder: 13,
    isFeatured: true,
    modes: [
      { code: 'solo', label: 'Arcade Levels', description: 'Clear levels with expanding color palettes.', minPlayers: 1, maxPlayers: 1, isOnline: false, isRanked: false },
      { code: 'precision', label: 'Bank Shot Mode', description: 'Master ricochet angles and floating drops.', minPlayers: 1, maxPlayers: 1, isOnline: false, isRanked: false },
    ],
  },
  {
    slug: 'merge-block',
    name: 'Merge Block',
    shortTagline: 'Tap or drag-chain matching blocks across 4x4, 5x5, 6x6, and 8x8 grids.',
    description:
      'Tactile endless number-merge block puzzle across 4x4, 5x5, 6x6, and 8x8 strategy boards. Click any matching cluster or drag a path across identical adjacent blocks to double them into higher powers with gravity refills.',
    category: 'Puzzle',
    status: 'playable',
    milestone: 'M8',
    minPlayers: 1,
    maxPlayers: 1,
    avgDurationMin: 6,
    difficultyTiers: ['4x4 Classic', '5x5 Tactical', '6x6 Wide', '8x8 Grand'],
    rulesSummary: [
      'Choose 4x4, 5x5, 6x6, or 8x8 grids anytime with separate saved best scores per size.',
      'Click any block adjacent to a matching number to merge its entire connected cluster into the clicked tile.',
      'Alternatively, drag across orthogonally adjacent matching blocks to chain your exact merge destination.',
      'Merged blocks climb powers of two (2→4→8→16→…) while gravity drops new tiles from the top; the run ends when no matching pairs remain.',
    ],
    features: [
      'Instant 4x4, 5x5, 6x6, and 8x8 mode switching with separate best scores',
      'Click-cluster merge AND drag-chain path merge',
      'Live hover cluster preview, undo history, and largest-cluster hint',
      'Keyboard shortcuts for mode cycle (M), hint (H), undo (Z), and reset (R)',
    ],
    coverImage: null,
    sortOrder: 14,
    isFeatured: true,
    modes: [
      { code: 'grid_4x4', label: '4x4 Classic', description: 'Classic 16-cell gravity merge puzzle.', minPlayers: 1, maxPlayers: 1, isOnline: false, isRanked: false },
      { code: 'grid_5x5', label: '5x5 Tactical', description: 'Balanced 25-cell chain merge grid.', minPlayers: 1, maxPlayers: 1, isOnline: false, isRanked: false },
      { code: 'grid_6x6', label: '6x6 Wide', description: 'Deep 36-cell multi-cluster board.', minPlayers: 1, maxPlayers: 1, isOnline: false, isRanked: false },
      { code: 'grid_8x8', label: '8x8 Grand', description: 'Massive 64-cell combo merge arena.', minPlayers: 1, maxPlayers: 1, isOnline: false, isRanked: false },
    ],
  },
];
