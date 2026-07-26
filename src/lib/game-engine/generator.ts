// ============================================================
// GamifyGate - AI Game Generation Engine
// Uses procedural generation + intelligent parameter selection
// to create unique, varied game configurations every time.
//
// This is the core AI component: an intelligent system that:
// 1. Selects game types based on player history
// 2. Generates unique parameters using procedural algorithms
// 3. Scales difficulty based on cumulative player progress
// 4. Creates varied, replayable game experiences
//
// Built as part of the AI Builders Challenge with IBM Bob
// ============================================================

import { GameConfig, GameType2D, GameType3D, GameColors, LevelConfig, Dimension, GameManual } from "./types";

// Color palettes for generated games - each game gets unique colors
const COLOR_PALETTES: GameColors[] = [
  { primary: "#6C5CE7", secondary: "#00CEC9", accent: "#FD79A8", background: "#0F0F23", foreground: "#E8E8F0" },
  { primary: "#00B894", secondary: "#FDCB6E", accent: "#E17055", background: "#1A1A2E", foreground: "#F0F0F5" },
  { primary: "#E84393", secondary: "#0984E3", accent: "#00CEC9", background: "#16213E", foreground: "#EAEAEA" },
  { primary: "#F39C12", secondary: "#2ECC71", accent: "#E74C3C", background: "#2C3E50", foreground: "#ECF0F1" },
  { primary: "#1ABC9C", secondary: "#9B59B6", accent: "#F1C40F", background: "#0D1117", foreground: "#F5F5F5" },
  { primary: "#FF6B6B", secondary: "#4ECDC4", accent: "#FFE66D", background: "#1E1E2F", foreground: "#FAFAFA" },
  { primary: "#A29BFE", secondary: "#55EFC4", accent: "#FFEAA7", background: "#0C0C1D", foreground: "#EDEDF0" },
  { primary: "#FD79A8", secondary: "#74B9FF", accent: "#55EFC4", background: "#191932", foreground: "#F8F8FC" },
];

// Game name components for procedural naming
const GAME_NAME_PREFIXES = [
  "Cosmic", "Neon", "Crystal", "Shadow", "Thunder", "Mystic", "Quantum", "Pixel",
  "Cyber", "Astro", "Ember", "Frost", "Nova", "Prism", "Sonic", "Vortex"
];
const GAME_NAME_SUFFIXES = [
  "Runner", "Quest", "Chase", "Dash", "Blitz", "Surge", "Drift", "Rush",
  "Odyssey", "Voyage", "Storm", "Pulse", "Spark", "Wave", "Flux", "Realm"
];

// Procedural random number generator with seed (for reproducible games)
class SeededRandom {
  private seed: number;
  constructor(seed: number) {
    this.seed = seed;
  }
  next(): number {
    this.seed = (this.seed * 16807 + 0) % 2147483647;
    return (this.seed - 1) / 2147483646;
  }
  nextInt(min: number, max: number): number {
    return Math.floor(this.next() * (max - min + 1)) + min;
  }
  pick<T>(arr: T[]): T {
    return arr[this.nextInt(0, arr.length - 1)];
  }
}

/**
 * Generate a unique game name using procedural generation
 */
function generateGameName(rng: SeededRandom, type: string): string {
  const prefix = rng.pick(GAME_NAME_PREFIXES);
  const suffix = rng.pick(GAME_NAME_SUFFIXES);
  return `${prefix} ${suffix}`;
}

/**
 * Calculate difficulty level based on games played
 * Difficulty ranges from 1-10, increasing every 2 games
 */
export function calculateDifficulty(gamesPlayed: number): number {
  return Math.min(10, Math.floor(gamesPlayed / 2) + 1);
}

/**
 * Generate level configurations for a specific game type and base difficulty
 */
function generateLevels(
  gameType: string,
  baseDifficulty: number,
  rng: SeededRandom
): LevelConfig[] {
  const levels: LevelConfig[] = [];
  const labels = ["Beginner", "Easy", "Medium", "Hard"];

  for (let i = 0; i < 4; i++) {
    const levelNum = i + 1;
    const difficultyModifier = baseDifficulty + (levelNum * 0.5);
    const effectiveDifficulty = Math.min(10, Math.round(difficultyModifier));

    let config: LevelConfig;

    switch (gameType) {
      case "maze":
        config = {
          level: levelNum,
          label: labels[i],
          gridSize: Math.min(20, 6 + effectiveDifficulty + levelNum * 2),
          timeLimit: Math.max(30, 120 - effectiveDifficulty * 8 - levelNum * 10),
          obstacleCount: Math.min(15, Math.floor(effectiveDifficulty * 0.8) + levelNum),
          description: `Navigate through a ${6 + effectiveDifficulty + levelNum * 2}x${6 + effectiveDifficulty + levelNum * 2} maze`
        };
        break;

      case "memory":
        config = {
          level: levelNum,
          label: labels[i],
          gridSize: Math.min(8, 3 + Math.floor(effectiveDifficulty / 2) + levelNum),
          timeLimit: Math.max(20, 90 - effectiveDifficulty * 5 - levelNum * 8),
          description: `Match pairs in a grid with ${(3 + Math.floor(effectiveDifficulty / 2) + levelNum) * 2} cards`
        };
        break;

      case "snake":
        config = {
          level: levelNum,
          label: labels[i],
          speed: Math.min(10, 2 + Math.floor(effectiveDifficulty * 0.6) + levelNum),
          obstacleCount: Math.min(20, Math.floor(effectiveDifficulty * 1.2) + levelNum * 2),
          targetScore: Math.min(50, 5 + effectiveDifficulty + levelNum * 3),
          description: `Score ${5 + effectiveDifficulty + levelNum * 3} points with increasing speed`
        };
        break;

      case "catcher_2d":
        config = {
          level: levelNum,
          label: labels[i],
          speed: Math.min(10, 1.5 + effectiveDifficulty * 0.3 + levelNum * 0.5),
          targetScore: Math.min(30, 5 + effectiveDifficulty + levelNum * 2),
          description: `Catch ${5 + effectiveDifficulty + levelNum * 2} items with increasing speed`
        };
        break;

      case "catcher_3d":
        config = {
          level: levelNum,
          label: labels[i],
          speed: Math.min(10, 1 + effectiveDifficulty * 0.3 + levelNum * 0.4),
          targetScore: Math.min(25, 4 + effectiveDifficulty + levelNum * 2),
          description: `Catch ${4 + effectiveDifficulty + levelNum * 2} shapes in 3D space`
        };
        break;

      case "navigator_3d":
        config = {
          level: levelNum,
          label: labels[i],
          speed: Math.min(10, 2 + effectiveDifficulty * 0.4 + levelNum * 0.5),
          timeLimit: Math.max(20, 90 - effectiveDifficulty * 5 - levelNum * 10),
          description: `Navigate the corridor for ${Math.max(20, 90 - effectiveDifficulty * 5 - levelNum * 10)} seconds`
        };
        break;

      default:
        config = {
          level: levelNum,
          label: labels[i],
          description: `Level ${levelNum} - ${labels[i]}`
        };
    }

    levels.push(config);
  }

  return levels;
}

/**
 * Generate game manual/instructions for each game type
 */
function generateManual(gameType: string, gameName: string): GameManual {
  const manuals: Record<string, GameManual> = {
    maze: {
      objective: `Navigate your character through the procedurally generated maze to reach the exit. Collect bonus items along the way for extra points!`,
      controls: [
        "Arrow keys or WASD to move your character",
        "Stay on the highlighted path",
        "Reach the green exit marker to complete the level"
      ],
      rules: [
        "Complete all 4 levels to earn your completion badge",
        "Each level increases maze size and adds obstacles",
        "Bonus items appear randomly - grab them for extra points",
        "Time limits get shorter as difficulty increases"
      ],
      tips: [
        "Plan your route before moving - look ahead!",
        "Memorize dead ends to avoid them",
        "Collect bonus items first, then head to the exit",
        "Higher difficulty = bigger mazes, so be patient"
      ]
    },
    memory: {
      objective: `Flip cards to find matching pairs. Clear the entire board by matching all pairs before time runs out!`,
      controls: [
        "Click or tap a card to flip it over",
        "Flip a second card to check for a match",
        "Matched pairs stay face-up"
      ],
      rules: [
        "Match all pairs to complete a level",
        "Grid size increases with each level",
        "Time limit decreases as difficulty increases",
        "Fewer moves = higher score"
      ],
      tips: [
        "Start from corners and work systematically",
        "Try to remember card positions after each flip",
        "Focus on finding unmatched cards first",
        "Speed bonus for completing with time remaining"
      ]
    },
    snake: {
      objective: `Guide your snake to eat food and grow longer. Avoid hitting walls, obstacles, and your own tail!`,
      controls: [
        "Arrow keys or WASD to change snake direction",
        "Snake moves continuously in the current direction",
        "Eat the glowing food items to grow"
      ],
      rules: [
        "Each food item gives points and increases snake length",
        "Speed increases with each level",
        "Obstacles appear in higher levels",
        "Hitting walls, obstacles, or your tail ends the game"
      ],
      tips: [
        "Stay near the center of the playing field",
        "Plan turns ahead - tight spaces are dangerous",
        "Don't chase food into corners",
        "Use obstacles as barriers to create patterns"
      ]
    },
    catcher_2d: {
      objective: `Move the paddle to catch falling colored items. Catch the right colors and avoid the wrong ones!`,
      controls: [
        "Mouse or arrow keys to move the catcher left/right",
        "Catch falling items with the paddle",
        "Avoid red hazard items"
      ],
      rules: [
        "Catch target-colored items for points",
        "Catching hazards or wrong colors costs a life",
        "You have 3 lives per level",
        "Speed and variety increase with each level"
      ],
      tips: [
        "Focus on items directly above the paddle",
        "Don't chase distant items - prioritize near ones",
        "Learn the pattern of item drops",
        "Hazard items are always red - avoid them!"
      ]
    },
    catcher_3d: {
      objective: `Move the platform in 3D space to catch falling geometric shapes. Match the target shape to earn bonus points!`,
      controls: [
        "Mouse to move the platform left/right",
        "Click to move platform forward/backward",
        "Catch shapes as they fall"
      ],
      rules: [
        "Catch target shapes for bonus points",
        "All catches give base points",
        "Missing 5 shapes ends the level",
        "Speed increases with each level"
      ],
      tips: [
        "Watch the shadow to predict landing position",
        "Focus on target shapes for maximum score",
        "Stay centered to cover more area",
        "Use the depth control to reach far shapes"
      ]
    },
    navigator_3d: {
      objective: `Pilot your ship through an endless 3D corridor. Dodge obstacles and survive as long as possible!`,
      controls: [
        "Mouse to steer your ship left/right/up/down",
        "Ship auto-accelerates forward",
        "Avoid all obstacles in your path"
      ],
      rules: [
        "Survive for the target time to complete the level",
        "Hitting obstacles damages your shields",
        "3 shield hits = level failed",
        "Speed increases with each level"
      ],
      tips: [
        "Look ahead to anticipate obstacle patterns",
        "Smooth, small movements are better than sharp turns",
        "Stay in the center corridor when possible",
        "Higher levels add moving obstacles - watch for them"
      ]
    }
  };

  return manuals[gameType] || manuals.maze;
}

/**
 * AI GAME GENERATOR - Core function
 *
 * This is the heart of GamifyGate's AI system. It uses procedural generation
 * algorithms combined with intelligent parameter selection to create unique,
 * varied game configurations every time a player generates a new game.
 *
 * The AI considers:
 * - Player's cumulative difficulty (based on games completed)
 * - Random seed for unique procedural generation
 * - Game type variety (avoids repeating same type consecutively)
 * - Balanced difficulty scaling
 */
export function generateGame(
  dimension: Dimension,
  gamesPlayed: number,
  playerName: string,
  previousGameType?: string
): GameConfig {
  const seed = Date.now() + Math.floor(Math.random() * 1000000) + Math.floor(Math.random() * 999999);
  const rng = new SeededRandom(seed);
  const baseDifficulty = calculateDifficulty(gamesPlayed);

  // Select game type - AI avoids repeating the same type
  let gameType: string;
  if (dimension === "2d") {
    const types2d: GameType2D[] = ["maze", "memory", "snake", "catcher_2d"];
    const available = types2d.filter(t => t !== previousGameType);
    gameType = rng.pick(available.length > 0 ? available : types2d);
  } else {
    const types3d: GameType3D[] = ["catcher_3d", "navigator_3d"];
    const available = types3d.filter(t => t !== previousGameType);
    gameType = rng.pick(available.length > 0 ? available : types3d);
  }

  // Generate unique game name
  const gameName = generateGameName(rng, gameType);

  // Generate levels with progressive difficulty
  const levels = generateLevels(gameType, baseDifficulty, rng);

  // Pick unique color palette
  const colors = rng.pick(COLOR_PALETTES);

  // Generate manual
  const manual = generateManual(gameType, gameName);

  return {
    id: `game_${seed}_${gameType}`,
    name: gameName,
    type: gameType as GameConfig["type"],
    dimension,
    description: getGameDescription(gameType, gameName, dimension),
    manual,
    levels,
    colors,
    difficulty: baseDifficulty,
    seed,
  };
}

function getGameDescription(type: string, name: string, dim: Dimension): string {
  const descriptions: Record<string, string> = {
    maze: `${name} is a procedurally generated maze adventure. Navigate through increasingly complex mazes, collect bonus items, and race against the clock to reach the exit.`,
    memory: `${name} tests your memory and pattern recognition. Flip cards to find matching pairs on increasingly large grids with shrinking time limits.`,
    snake: `${name} is a modern take on the classic snake game. Guide your growing snake through obstacle-filled arenas at increasing speeds.`,
    catcher_2d: `${name} challenges your reflexes. Catch the right colored items while avoiding hazards in this fast-paced arcade experience.`,
    catcher_3d: `${name} brings the catching challenge into 3D space. Move your platform to catch falling geometric shapes with depth perception.`,
    navigator_3d: `${name} puts you in the cockpit of a spaceship. Navigate through a 3D corridor at breakneck speed, dodging obstacles to survive.`,
  };
  return descriptions[type] || `${name} - An AI-generated ${dim.toUpperCase()} game experience.`;
}

// ============================================================
// Share Code Helpers
// ============================================================

// Maps full game type names to short 3–6 char tags used in the share code
const TYPE_TAG: Record<string, string> = {
  maze:         "MAZE",
  memory:       "MEM",
  snake:        "SNAKE",
  catcher_2d:   "C2D",
  catcher_3d:   "C3D",
  navigator_3d: "NAV3D",
};

const TAG_TYPE: Record<string, string> = Object.fromEntries(
  Object.entries(TYPE_TAG).map(([k, v]) => [v, k])
);

/**
 * Encode a seed + game type into a human-readable share code.
 * Format: GG-<TYPE_TAG>-<SEED_BASE36>
 * Example: GG-MAZE-1Z3K5
 */
export function encodeShareCode(seed: number, gameType: string): string {
  const tag = TYPE_TAG[gameType] ?? gameType.toUpperCase();
  const seedStr = seed.toString(36).toUpperCase();
  return `GG-${tag}-${seedStr}`;
}

/**
 * Decode a share code back to { seed, gameType }.
 * Returns null if the code is invalid.
 */
export function decodeShareCode(code: string): { seed: number; gameType: string } | null {
  const clean = code.trim().toUpperCase();
  const match = clean.match(/^GG-([A-Z0-9]+)-([A-Z0-9]+)$/);
  if (!match) return null;
  const [, tag, seedStr] = match;
  const gameType = TAG_TYPE[tag];
  if (!gameType) return null;
  const seed = parseInt(seedStr, 36);
  if (isNaN(seed) || seed <= 0) return null;
  return { seed, gameType };
}

/**
 * Derive the dimension from a game type string.
 */
export function dimensionFromType(gameType: string): Dimension {
  const types3d: string[] = ["catcher_3d", "navigator_3d"];
  return types3d.includes(gameType) ? "3d" : "2d";
}

/**
 * Regenerate the exact same game from a seed + type (for share / replay).
 */
export function generateGameFromSeed(
  seed: number,
  gameType: string,
  gamesPlayed: number
): GameConfig {
  const rng = new SeededRandom(seed);
  const baseDifficulty = calculateDifficulty(gamesPlayed);
  const dimension = dimensionFromType(gameType);
  const gameName = generateGameName(rng, gameType);
  const levels = generateLevels(gameType, baseDifficulty, rng);
  const colors = rng.pick(COLOR_PALETTES);
  const manual = generateManual(gameType, gameName);

  return {
    id: `game_${seed}_${gameType}`,
    name: gameName,
    type: gameType as GameConfig["type"],
    dimension,
    description: getGameDescription(gameType, gameName, dimension),
    manual,
    levels,
    colors,
    difficulty: baseDifficulty,
    seed,
  };
}

// Export for API use
export { SeededRandom };
