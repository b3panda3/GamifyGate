// ============================================================
// GamifyGate - Zustand State Store
// Manages all client-side state with localStorage persistence
// Built as part of the AI Builders Challenge with IBM Bob
// ============================================================

import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  AppView,
  GameConfig,
  GameScore,
  Badge,
  GameHistoryEntry,
  GameType,
  PlayerProgress,
} from "@/lib/game-engine/types";

export interface GamifyGateState {
  // Navigation
  currentView: AppView;
  setView: (view: AppView) => void;

  // Player
  playerName: string;
  setPlayerName: (name: string) => void;

  // Current Game
  currentGame: GameConfig | null;
  setCurrentGame: (game: GameConfig | null) => void;
  currentLevel: number;
  setCurrentLevel: (level: number) => void;

  // Game Scores
  levelScores: GameScore[];
  addLevelScore: (score: GameScore) => void;
  resetLevelScores: () => void;

  // Player Progress
  games2DPlayed: number;
  games3DPlayed: number;
  incrementGames2D: () => void;
  incrementGames3D: () => void;
  currentDifficulty2D: number;
  currentDifficulty3D: number;

  // Game History
  gameHistory: GameHistoryEntry[];
  addGameToHistory: (entry: GameHistoryEntry) => void;

  // Badges
  badges: Badge[];
  addBadge: (badge: Badge) => void;

  // Previous game type (for AI to avoid repeats)
  lastGameType2D: GameType | null;
  lastGameType3D: GameType | null;
  setLastGameType2D: (type: GameType | null) => void;
  setLastGameType3D: (type: GameType | null) => void;

  // Stats
  getPlayerProgress: () => PlayerProgress;
}

export const useGamifyGateStore = create<GamifyGateState>()(
  persist(
    (set, get) => ({
      // Navigation
      currentView: "landing",
      setView: (view) => set({ currentView: view }),

      // Player
      playerName: "",
      setPlayerName: (name) => set({ playerName: name }),

      // Current Game
      currentGame: null,
      setCurrentGame: (game) => set({ currentGame: game, currentLevel: 0, levelScores: [] }),
      currentLevel: 0,
      setCurrentLevel: (level) => set({ currentLevel: level }),

      // Game Scores
      levelScores: [],
      addLevelScore: (score) =>
        set((state) => ({ levelScores: [...state.levelScores, score] })),
      resetLevelScores: () => set({ levelScores: [] }),

      // Player Progress
      games2DPlayed: 0,
      games3DPlayed: 0,
      incrementGames2D: () =>
        set((state) => ({
          games2DPlayed: state.games2DPlayed + 1,
          currentDifficulty2D: Math.min(10, Math.floor((state.games2DPlayed + 1) / 2) + 1),
        })),
      incrementGames3D: () =>
        set((state) => ({
          games3DPlayed: state.games3DPlayed + 1,
          currentDifficulty3D: Math.min(10, Math.floor((state.games3DPlayed + 1) / 2) + 1),
        })),
      currentDifficulty2D: 1,
      currentDifficulty3D: 1,

      // Game History
      gameHistory: [],
      addGameToHistory: (entry) =>
        set((state) => ({
          gameHistory: [entry, ...state.gameHistory].slice(0, 50),
        })),

      // Badges
      badges: [],
      addBadge: (badge) =>
        set((state) => ({
          badges: [...state.badges, badge],
        })),

      // Previous game types
      lastGameType2D: null,
      lastGameType3D: null,
      setLastGameType2D: (type) => set({ lastGameType2D: type }),
      setLastGameType3D: (type) => set({ lastGameType3D: type }),

      // Stats getter
      getPlayerProgress: () => {
        const state = get();
        return {
          playerName: state.playerName,
          games2DPlayed: state.games2DPlayed,
          games3DPlayed: state.games3DPlayed,
          totalBadges: state.badges.length,
          gameHistory: state.gameHistory,
          badges: state.badges,
          currentDifficulty2D: state.currentDifficulty2D,
          currentDifficulty3D: state.currentDifficulty3D,
        };
      },
    }),
    {
      name: "gamifygate-storage",
      partialize: (state) => ({
        playerName: state.playerName,
        games2DPlayed: state.games2DPlayed,
        games3DPlayed: state.games3DPlayed,
        currentDifficulty2D: state.currentDifficulty2D,
        currentDifficulty3D: state.currentDifficulty3D,
        gameHistory: state.gameHistory,
        badges: state.badges,
        lastGameType2D: state.lastGameType2D,
        lastGameType3D: state.lastGameType3D,
      }),
    }
  )
);
