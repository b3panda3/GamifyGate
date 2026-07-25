// ============================================================
// GamifyGate - Type Definitions
// AI Builders Challenge with IBM Bob
// July 2026 - Reimagine Creative Industries with AI
// ============================================================

export type Dimension = "2d" | "3d";

export type GameType2D = "maze" | "memory" | "snake" | "catcher_2d";
export type GameType3D = "catcher_3d" | "navigator_3d";
export type GameType = GameType2D | GameType3D;

export interface LevelConfig {
  level: number;          // 1-4
  label: string;          // "Beginner", "Easy", "Medium", "Hard"
  timeLimit?: number;     // seconds, optional
  gridSize?: number;      // for grid-based games
  speed?: number;         // 1-10 multiplier
  obstacleCount?: number;
  targetScore?: number;
  description: string;
}

export interface GameConfig {
  id: string;
  name: string;
  type: GameType;
  dimension: Dimension;
  description: string;
  manual: GameManual;
  levels: LevelConfig[];
  colors: GameColors;
  difficulty: number;     // 1-10, based on player progress
  seed: number;           // random seed for procedural generation
}

export interface GameColors {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  foreground: string;
}

export interface GameManual {
  objective: string;
  controls: string[];
  rules: string[];
  tips: string[];
}

export interface GeneratedGame extends GameConfig {
  createdAt: string;
  playerName: string;
}

export interface GameScore {
  score: number;
  level: number;
  completed: boolean;
  timeTaken: number; // seconds
}

export interface Badge {
  id: string;
  playerName: string;
  gameType: GameType;
  gameName: string;
  gameId: string;
  badgeType: "completion" | "perfect" | "speed_demon" | "explorer";
  earnedAt: string;
  label: string;
  icon: string;
  color: string;
}

export interface PlayerProgress {
  playerName: string;
  games2DPlayed: number;
  games3DPlayed: number;
  totalBadges: number;
  gameHistory: GameHistoryEntry[];
  badges: Badge[];
  currentDifficulty2D: number;
  currentDifficulty3D: number;
}

export interface GameHistoryEntry {
  gameId: string;
  gameName: string;
  gameType: GameType;
  dimension: Dimension;
  score: number;
  completed: boolean;
  completedAt: string;
}

export type AppView = "landing" | "generator" | "playing" | "dashboard";
