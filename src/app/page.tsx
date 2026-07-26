// ============================================================
// GamifyGate - AI-Powered Game Generation Platform
// Main Application Page
//
// Built for the AI Builders Challenge with IBM Bob
// July 2026 - Reimagine Creative Industries with AI
//
// GamifyGate uses AI-powered procedural generation to create
// unique 2D and 3D games instantly. Each game has 4 levels
// with progressive difficulty, a completion badge system,
// and adaptive difficulty based on player progress.
// ============================================================

"use client";

import { useState, useCallback, useEffect, useRef, Suspense } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Gamepad2, Sparkles, Trophy, ArrowLeft, ArrowRight,
  ChevronRight, BookOpen, Play, BarChart3, Star,
  Lock, Unlock, RotateCcw, Home, Zap, Brain,
  Monitor, Box, Rocket, Target, Swords, Share2, Copy, Check, LogIn, Medal
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge as UIBadge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";

// Game components
import MazeGame from "@/components/games/MazeGame";
import MemoryGame from "@/components/games/MemoryGame";
import SnakeGame from "@/components/games/SnakeGame";
import Catcher2DGame from "@/components/games/Catcher2DGame";
import Catcher3DGame from "@/components/games/Catcher3DGame";
import Navigator3DGame from "@/components/games/Navigator3DGame";

import { WithErrorBoundary } from "@/components/gamifygate/ErrorBoundary";

// Engine & Store
import {
  generateGame, calculateDifficulty,
  encodeShareCode, decodeShareCode, generateGameFromSeed,
} from "@/lib/game-engine/generator";
import { useGamifyGateStore } from "@/lib/store";
import type { GameConfig, GameScore, Badge as BadgeType, AppView } from "@/lib/game-engine/types";
import { playBadgeSound, unlockAudio } from "@/lib/audio-engine";

// ============================================================
// Badge SVG Components
// ============================================================
function BadgeSVG({ type, color, size = 64 }: { type: string; color: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="50" cy="50" r="45" fill={color} opacity="0.2" stroke={color} strokeWidth="3" />
      <circle cx="50" cy="50" r="35" fill={color} opacity="0.4" />
      {type === "completion" && (
        <>
          <path d="M35 52 L45 62 L68 38" stroke="white" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="50" cy="22" r="6" fill={color} stroke="white" strokeWidth="2" />
        </>
      )}
      {type === "explorer" && (
        <>
          <circle cx="50" cy="45" r="15" fill="none" stroke="white" strokeWidth="3" />
          <circle cx="50" cy="45" r="5" fill="white" />
          <path d="M50 30 L50 25 M50 65 L50 70 M35 45 L30 45 M65 45 L70 45" stroke="white" strokeWidth="2" />
        </>
      )}
      {type === "perfect" && (
        <>
          <path d="M50 30 L55 42 L68 42 L58 50 L62 63 L50 55 L38 63 L42 50 L32 42 L45 42 Z" fill="white" />
        </>
      )}
      {type === "speed_demon" && (
        <>
          <path d="M30 55 L50 35 L70 55" stroke="white" strokeWidth="5" strokeLinecap="round" />
          <line x1="50" y1="35" x2="50" y2="70" stroke="white" strokeWidth="5" strokeLinecap="round" />
        </>
      )}
      {/* Ribbon tails */}
      <path d="M35 80 L30 95 L38 90 L46 95 L42 80" fill={color} opacity="0.6" />
      <path d="M58 80 L54 95 L62 90 L70 95 L65 80" fill={color} opacity="0.6" />
    </svg>
  );
}

// ============================================================
// Loading Component for 3D games (needs Suspense)
// ============================================================
function GameLoading() {
  return (
    <div className="flex flex-col items-center justify-center h-[400px] gap-4">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-purple-500 border-t-transparent" />
      <p className="text-muted-foreground">Loading 3D Engine...</p>
    </div>
  );
}

// ============================================================
// Main Application Component
// ============================================================
interface LeaderboardEntry {
  id: string;
  playerName: string;
  gameName: string;
  gameType: string;
  score: number;
  completedAt: string;
}

export default function GamifyGateApp() {
  const store = useGamifyGateStore();
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatingMsg, setGeneratingMsg] = useState("");
  const [currentLevelScore, setCurrentLevelScore] = useState<GameScore | null>(null);
  const [gameCompleted, setGameCompleted] = useState(false);
  const [earnedBadge, setEarnedBadge] = useState<BadgeType | null>(null);
  // Share system
  const [shareCode, setShareCode] = useState<string>("");
  const [shareCopied, setShareCopied] = useState(false);
  const [loadCodeInput, setLoadCodeInput] = useState("");
  const [loadCodeError, setLoadCodeError] = useState("");
  const urlHandledRef = useRef(false);
  // Leaderboard
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);

  // On mount: read ?seed=&type= URL params and auto-load the shared game
  useEffect(() => {
    if (urlHandledRef.current) return;
    urlHandledRef.current = true;
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const seedParam = params.get("seed");
    const typeParam = params.get("type");
    if (!seedParam || !typeParam) return;
    const seed = parseInt(seedParam, 10);
    if (isNaN(seed) || seed <= 0) return;
    const gamesPlayed = store.games2DPlayed + store.games3DPlayed;
    try {
      const game = generateGameFromSeed(seed, typeParam, gamesPlayed);
      store.setCurrentGame(game);
      store.setCurrentLevel(0);
      store.resetLevelScores();
      setGameCompleted(false);
      setEarnedBadge(null);
      store.setView("playing");
      // Clean the URL without reload
      window.history.replaceState({}, "", window.location.pathname);
    } catch (err) {
      console.error("[ShareLoad] Failed to load shared game:", err);
    }
  }, []);

  // Handle game generation
  const handleGenerate = useCallback(async (dimension: "2d" | "3d") => {
    // Unlock audio on this user gesture (Safari/iOS requirement)
    unlockAudio();

    setIsGenerating(true);
    setGeneratingMsg("AI is designing your game...");

    const messages = [
      "Analyzing game parameters...",
      "Generating unique level configurations...",
      "Building game world...",
      "Applying difficulty scaling...",
      "Adding visual effects...",
      "Finalizing your unique game!",
    ];

    for (let i = 0; i < messages.length; i++) {
      await new Promise((r) => setTimeout(r, 300 + Math.random() * 400));
      setGeneratingMsg(messages[i]);
    }

    const gamesPlayed = dimension === "2d" ? store.games2DPlayed : store.games3DPlayed;
    const previousType = dimension === "2d" ? store.lastGameType2D : store.lastGameType3D;

    const game = generateGame(dimension, gamesPlayed, store.playerName || "Player", previousType || undefined);

    store.setCurrentGame(game);
    store.setCurrentLevel(0);
    store.resetLevelScores();

    if (dimension === "2d") {
      store.setLastGameType2D(game.type);
    } else {
      store.setLastGameType3D(game.type);
    }

    setIsGenerating(false);
    setShareCode("");
    store.setView("playing");
  }, [store]);

  // Load a shared game from a GG-TYPE-SEED code
  const handleLoadSharedGame = useCallback(() => {
    setLoadCodeError("");
    const decoded = decodeShareCode(loadCodeInput);
    if (!decoded) {
      setLoadCodeError("Invalid code. Try something like GG-MAZE-1Z3K5");
      return;
    }
    const gamesPlayed = store.games2DPlayed + store.games3DPlayed;
    try {
      const game = generateGameFromSeed(decoded.seed, decoded.gameType, gamesPlayed);
      store.setCurrentGame(game);
      store.setCurrentLevel(0);
      store.resetLevelScores();
      setGameCompleted(false);
      setEarnedBadge(null);
      setLoadCodeInput("");
      store.setView("playing");
    } catch (err) {
      console.error("[ShareLoad]", err);
      setLoadCodeError("Could not load this game. The code may be malformed.");
    }
  }, [loadCodeInput, store]);

  // Copy share code to clipboard
  const handleCopyShareCode = useCallback(async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    } catch {
      // Fallback for environments without clipboard API
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    }
  }, []);

  const fetchLeaderboard = useCallback(async () => {
    setLeaderboardLoading(true);
    try {
      const res = await fetch("/api/leaderboard");
      if (res.ok) setLeaderboard(await res.json());
    } catch (err) {
      console.error("[Leaderboard fetch]", err);
    } finally {
      setLeaderboardLoading(false);
    }
  }, []);

  // Handle level completion
  const handleLevelComplete = useCallback((score: GameScore) => {
    setCurrentLevelScore(score);
    store.addLevelScore(score);

    // Auto-advance to next level after a brief pause
    setTimeout(async () => {
      const nextLevel = store.currentLevel + 1;
      if (nextLevel < 4) {
        store.setCurrentLevel(nextLevel);
        setCurrentLevelScore(null);
      } else {
        // Game completed all 4 levels!
        setGameCompleted(true);

        const game = store.currentGame;
        if (game) {
          setShareCode(encodeShareCode(game.seed, game.type));

          const totalScore = store.levelScores.reduce((sum, s) => sum + s.score, 0) + score.score;

          const badge: BadgeType = {
            id: `badge_${game.id}_${Date.now()}`,
            playerName: store.playerName || "Player",
            gameType: game.type,
            gameName: game.name,
            gameId: game.id,
            badgeType: "completion",
            earnedAt: new Date().toISOString(),
            label: `${game.name} - Completed!`,
            icon: "🏆",
            color: game.colors.accent,
          };
          store.addBadge(badge);
          setEarnedBadge(badge);
          playBadgeSound();

          store.addGameToHistory({
            gameId: game.id,
            gameName: game.name,
            gameType: game.type,
            dimension: game.dimension,
            score: totalScore,
            completed: true,
            completedAt: new Date().toISOString(),
          });

          // Auto-submit to leaderboard (fire-and-forget — failures are silent)
          try {
            await fetch("/api/leaderboard", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                playerName: store.playerName || "Player",
                gameName: game.name,
                gameType: game.type,
                score: totalScore,
              }),
            });
          } catch (err) {
            console.warn("[Leaderboard submit] failed:", err);
          }

          // Increment games played
          if (game.dimension === "2d") {
            store.incrementGames2D();
          } else {
            store.incrementGames3D();
          }
        }
      }
    }, 1500);
  }, [store]);

  // Handle game over
  const handleGameOver = useCallback(() => {
    const game = store.currentGame;
    if (game) {
      store.addGameToHistory({
        gameId: game.id,
        gameName: game.name,
        gameType: game.type,
        dimension: game.dimension,
        score: store.levelScores.reduce((sum, s) => sum + s.score, 0),
        completed: false,
        completedAt: new Date().toISOString(),
      });
    }
  }, [store]);

  // Render game component based on type
  const renderGame = () => {
    const game = store.currentGame;
    if (!game) return null;

    const levelIndex = store.currentLevel;
    const gameKey = `${game.id}_level_${levelIndex}`;

    const props = {
      game,
      levelIndex,
      onLevelComplete: handleLevelComplete,
      onGameOver: handleGameOver,
    };

    switch (game.type) {
      case "maze":
        return (
          <WithErrorBoundary key={gameKey} gameName="Maze">
            <MazeGame {...props} />
          </WithErrorBoundary>
        );
      case "memory":
        return (
          <WithErrorBoundary key={gameKey} gameName="Memory Match">
            <MemoryGame {...props} />
          </WithErrorBoundary>
        );
      case "snake":
        return (
          <WithErrorBoundary key={gameKey} gameName="Snake">
            <SnakeGame {...props} />
          </WithErrorBoundary>
        );
      case "catcher_2d":
        return (
          <WithErrorBoundary key={gameKey} gameName="Color Catcher">
            <Catcher2DGame {...props} />
          </WithErrorBoundary>
        );
      case "catcher_3d":
        return (
          <WithErrorBoundary key={gameKey} gameName="3D Shape Catcher">
            <Suspense fallback={<GameLoading />}>
              <Catcher3DGame {...props} />
            </Suspense>
          </WithErrorBoundary>
        );
      case "navigator_3d":
        return (
          <WithErrorBoundary key={gameKey} gameName="Space Navigator">
            <Suspense fallback={<GameLoading />}>
              <Navigator3DGame {...props} />
            </Suspense>
          </WithErrorBoundary>
        );
      default:
        return <div className="text-center p-8">Unknown game type</div>;
    }
  };

  // ============================================================
  // RENDER: Landing Page
  // ============================================================
  const renderLanding = () => (
    <div className="min-h-screen flex flex-col">
      {/* Hero */}
      <section className="flex-1 flex flex-col items-center justify-center px-4 py-12 text-center relative overflow-hidden">
        {/* Animated background grid */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0" style={{
            backgroundImage: `linear-gradient(rgba(168,85,247,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(168,85,247,0.3) 1px, transparent 1px)`,
            backgroundSize: "40px 40px",
          }} />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="relative z-10 max-w-3xl mx-auto"
        >
          <div className="flex items-center justify-center gap-2 mb-6">
            <Gamepad2 className="w-8 h-8 sm:w-12 sm:h-12 text-purple-500 flex-shrink-0" />
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight bg-gradient-to-r from-purple-500 via-pink-500 to-cyan-500 bg-clip-text text-transparent">
              GamifyGate
            </h1>
            <Sparkles className="w-8 h-8 sm:w-12 sm:h-12 text-cyan-500 flex-shrink-0" />
          </div>

          <p className="text-xl md:text-2xl text-muted-foreground mb-2">
            AI-Powered Game Generation Platform
          </p>
          <p className="text-lg text-muted-foreground mb-8 max-w-xl mx-auto">
            Generate unique 2D and 3D games instantly with our AI engine. Every game is different, every playthrough is fresh. Complete levels, earn badges, and watch your skills grow.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-8">
            <Button
              size="lg"
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white text-lg px-8 py-6 rounded-xl shadow-lg shadow-purple-500/25"
              onClick={() => {
                unlockAudio();
                if (!store.playerName) {
                  const name = prompt("Enter your player name:");
                  if (name) store.setPlayerName(name);
                  else return;
                }
                store.setView("generator");
              }}
            >
              <Play className="w-5 h-5 mr-2" />
              Start Playing
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="text-lg px-8 py-6 rounded-xl"
              onClick={() => {
                if (!store.playerName) {
                  const name = prompt("Enter your player name:");
                  if (name) store.setPlayerName(name);
                  else return;
                }
                store.setView("dashboard");
              }}
            >
              <BarChart3 className="w-5 h-5 mr-2" />
              View Dashboard
            </Button>
          </div>

          {/* Feature Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8">
            {[
              { icon: <Brain className="w-6 h-6" />, title: "AI Game Generation", desc: "Unique games created by AI every time. No two games are alike." },
              { icon: <Zap className="w-6 h-6" />, title: "Adaptive Difficulty", desc: "Games get harder as you play more. Master the challenge!" },
              { icon: <Trophy className="w-6 h-6" />, title: "Earn Badges", desc: "Collect beautiful completion badges for every game you conquer." },
            ].map((f, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + i * 0.15 }}
              >
                <Card className="text-center hover:border-purple-500/50 transition-colors">
                  <CardContent className="p-6">
                    <div className="w-12 h-12 rounded-lg bg-purple-500/10 text-purple-500 flex items-center justify-center mx-auto mb-3">
                      {f.icon}
                    </div>
                    <h3 className="font-bold mb-1">{f.title}</h3>
                    <p className="text-sm text-muted-foreground">{f.desc}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Footer */}
        <div className="mt-12 text-center text-sm text-muted-foreground relative z-10">
          <p>Built for the <strong className="text-purple-500">AI Builders Challenge with IBM Bob</strong> • July 2026</p>
          <p className="mt-1">Theme: Reimagine Creative Industries with AI</p>
        </div>
      </section>
    </div>
  );

  // ============================================================
  // RENDER: Generator Page
  // ============================================================
  const renderGenerator = () => (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => store.setView("landing")}>
            <ArrowLeft className="w-4 h-4 mr-1" /> Home
          </Button>
          <div className="flex items-center gap-2">
            <Gamepad2 className="w-5 h-5 text-purple-500" />
            <h1 className="font-bold text-lg">GamifyGate</h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <UIBadge variant="outline" className="gap-1">
            <Star className="w-3 h-3 text-purple-500" />
            {store.badges.length} Badges
          </UIBadge>
          <span className="text-sm text-muted-foreground">Hi, {store.playerName}</span>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-2xl w-full"
        >
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold mb-2">Choose Your Game</h2>
            <p className="text-muted-foreground">
              Select a dimension and let our AI engine generate a unique game just for you
            </p>
          </div>

          {/* Difficulty Display */}
          <div className="flex justify-center gap-8 mb-8">
            <div className="text-center">
              <p className="text-sm text-muted-foreground">2D Difficulty</p>
              <div className="flex items-center gap-1 mt-1">
                {Array.from({ length: 10 }).map((_, i) => (
                  <div
                    key={i}
                    className={`w-3 h-3 rounded-full transition-colors ${
                      i < store.currentDifficulty2D ? "bg-purple-500" : "bg-muted"
                    }`}
                  />
                ))}
              </div>
              <p className="text-xs text-muted-foreground mt-1">{store.games2DPlayed} games played</p>
            </div>
            <div className="text-center">
              <p className="text-sm text-muted-foreground">3D Difficulty</p>
              <div className="flex items-center gap-1 mt-1">
                {Array.from({ length: 10 }).map((_, i) => (
                  <div
                    key={i}
                    className={`w-3 h-3 rounded-full transition-colors ${
                      i < store.currentDifficulty3D ? "bg-cyan-500" : "bg-muted"
                    }`}
                  />
                ))}
              </div>
              <p className="text-xs text-muted-foreground mt-1">{store.games3DPlayed} games played</p>
            </div>
          </div>

          {/* Dimension Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* 2D Card */}
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Card
                className="cursor-pointer hover:border-purple-500/50 transition-all group relative overflow-hidden"
                onClick={() => !isGenerating && handleGenerate("2d")}
              >
                <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 to-pink-500/5 group-hover:from-purple-500/10 group-hover:to-pink-500/10 transition-colors" />
                <CardContent className="p-8 relative z-10 text-center">
                  <div className="w-16 h-16 rounded-2xl bg-purple-500/10 flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                    <Monitor className="w-8 h-8 text-purple-500" />
                  </div>
                  <h3 className="text-2xl font-bold mb-2">2D Games</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Maze Runner, Memory Match, Snake, Color Catcher
                  </p>
                  <div className="flex items-center justify-center gap-2 text-sm text-purple-500">
                    <Swords className="w-4 h-4" />
                    Difficulty: {store.currentDifficulty2D}/10
                    <UIBadge variant="secondary" className="ml-2 text-xs">
                      {store.games2DPlayed} played
                    </UIBadge>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* 3D Card */}
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Card
                className="cursor-pointer hover:border-cyan-500/50 transition-all group relative overflow-hidden"
                onClick={() => !isGenerating && handleGenerate("3d")}
              >
                <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 to-blue-500/5 group-hover:from-cyan-500/10 group-hover:to-blue-500/10 transition-colors" />
                <CardContent className="p-8 relative z-10 text-center">
                  <div className="w-16 h-16 rounded-2xl bg-cyan-500/10 flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                    <Box className="w-8 h-8 text-cyan-500" />
                  </div>
                  <h3 className="text-2xl font-bold mb-2">3D Games</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Shape Catcher, Space Navigator
                  </p>
                  <div className="flex items-center justify-center gap-2 text-sm text-cyan-500">
                    <Rocket className="w-4 h-4" />
                    Difficulty: {store.currentDifficulty3D}/10
                    <UIBadge variant="secondary" className="ml-2 text-xs">
                      {store.games3DPlayed} played
                    </UIBadge>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>

          {/* Generation Animation */}
          <AnimatePresence>
            {isGenerating && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mt-8 text-center"
              >
                <div className="inline-flex items-center gap-3 px-6 py-3 rounded-full bg-purple-500/10 border border-purple-500/20">
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-purple-500 border-t-transparent" />
                  <span className="text-purple-400">{generatingMsg}</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Load Shared Game */}
          <div className="mt-10 border-t pt-8">
            <p className="text-center text-sm text-muted-foreground mb-3 flex items-center justify-center gap-2">
              <Share2 className="w-4 h-4" />
              Have a share code? Play the same game as a friend.
            </p>
            <div className="flex gap-2 max-w-md mx-auto">
              <input
                type="text"
                value={loadCodeInput}
                onChange={(e) => { setLoadCodeInput(e.target.value); setLoadCodeError(""); }}
                onKeyDown={(e) => e.key === "Enter" && handleLoadSharedGame()}
                placeholder="GG-MAZE-1Z3K5"
                className="flex-1 px-4 py-2 rounded-lg border bg-background text-sm font-mono focus:outline-none focus:ring-2 focus:ring-purple-500/50"
              />
              <Button
                onClick={handleLoadSharedGame}
                disabled={!loadCodeInput.trim()}
                className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white gap-2"
              >
                <LogIn className="w-4 h-4" />
                Load
              </Button>
            </div>
            {loadCodeError && (
              <p className="text-center text-xs text-destructive mt-2">{loadCodeError}</p>
            )}
          </div>
        </motion.div>
      </main>
    </div>
  );

  // ============================================================
  // RENDER: Game Playing Page
  // ============================================================
  const renderPlaying = () => {
    const game = store.currentGame;
    if (!game) return null;
    const level = game.levels[store.currentLevel];

    return (
      <div className="min-h-screen flex flex-col" style={{ background: game.colors.background }}>
        {/* Game Header */}
        <header
          className="px-2 py-2 flex items-center justify-between border-b gap-2 flex-wrap"
          style={{ borderColor: `${game.colors.primary}40` }}
        >
          <div className="flex items-center gap-1 min-w-0">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                store.setView("generator");
                setGameCompleted(false);
                setEarnedBadge(null);
              }}
              className="hover:bg-white/10 px-2 flex-shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="sr-only sm:not-sr-only sm:ml-1" style={{ color: game.colors.foreground }}>Back</span>
            </Button>
            <div className="flex items-center gap-1 min-w-0">
              <Gamepad2 className="w-4 h-4 flex-shrink-0" style={{ color: game.colors.primary }} />
              <span className="font-bold text-sm truncate" style={{ color: game.colors.foreground }}>{game.name}</span>
              <UIBadge variant="outline" className="text-xs flex-shrink-0" style={{ borderColor: game.colors.secondary, color: game.colors.secondary }}>
                {game.dimension.toUpperCase()}
              </UIBadge>
            </div>
          </div>

          {/* Level indicators */}
          <div className="flex items-center gap-1 flex-shrink-0">
            {game.levels.map((_l, i) => (
              <div
                key={i}
                className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                  i < store.currentLevel
                    ? "text-white"
                    : i === store.currentLevel
                    ? "text-white ring-2 ring-offset-1"
                    : "opacity-50"
                }`}
                style={{
                  background: i <= store.currentLevel ? game.colors.primary : game.colors.foreground + "20",
                }}
              >
                {i < store.currentLevel ? "✓" : i + 1}
              </div>
            ))}
          </div>
        </header>

        {/* Level complete overlay */}
        <AnimatePresence>
          {currentLevelScore && !gameCompleted && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-50 flex items-center justify-center"
              style={{ background: "rgba(0,0,0,0.7)" }}
            >
              <motion.div
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                className="text-center p-8 rounded-2xl"
                style={{ background: game.colors.background }}
              >
                <div className="text-4xl mb-4">🎉</div>
                <h3 className="text-2xl font-bold mb-2" style={{ color: game.colors.accent }}>
                  Level {currentLevelScore.level} Complete!
                </h3>
                <p className="text-lg mb-4" style={{ color: game.colors.foreground }}>
                  Score: {currentLevelScore.score} points
                </p>
                <p className="text-sm" style={{ color: game.colors.foreground + "80" }}>
                  {currentLevelScore.level < 4 ? "Next level starting..." : "Calculating results..."}
                </p>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Game Complete overlay */}
        <AnimatePresence>
          {gameCompleted && earnedBadge && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute inset-0 z-50 flex items-center justify-center"
              style={{ background: "rgba(0,0,0,0.8)" }}
            >
              <motion.div
                initial={{ scale: 0.5, rotate: -10 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", damping: 12 }}
                className="text-center p-8 rounded-2xl max-w-md mx-4"
                style={{ background: game.colors.background, border: `2px solid ${game.colors.accent}` }}
              >
                <motion.div
                  animate={{ rotate: [0, -10, 10, -5, 5, 0] }}
                  transition={{ duration: 1, delay: 0.3 }}
                >
                  <BadgeSVG type="completion" color={earnedBadge.color} size={80} />
                </motion.div>

                <h3 className="text-2xl font-bold mt-4 mb-2" style={{ color: game.colors.accent }}>
                  🏆 Game Complete!
                </h3>
                <p className="text-lg mb-1" style={{ color: game.colors.foreground }}>
                  {game.name}
                </p>
                <p className="text-sm mb-4" style={{ color: game.colors.foreground + "80" }}>
                  Badge earned: <strong style={{ color: game.colors.accent }}>{earnedBadge.label}</strong>
                </p>

                {/* Share code */}
                {shareCode && (
                  <div
                    className="mb-5 rounded-lg px-4 py-3 flex items-center gap-3"
                    style={{ background: game.colors.primary + "18", border: `1px solid ${game.colors.primary}40` }}
                  >
                    <Share2 className="w-4 h-4 flex-shrink-0" style={{ color: game.colors.primary }} />
                    <span className="font-mono text-sm font-bold tracking-wider flex-1 text-left" style={{ color: game.colors.foreground }}>
                      {shareCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyShareCode(shareCode)}
                      className="flex items-center gap-1 text-xs px-2 py-1 rounded transition-opacity hover:opacity-80"
                      style={{ background: game.colors.primary, color: "#fff" }}
                    >
                      {shareCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      {shareCopied ? "Copied!" : "Copy"}
                    </button>
                  </div>
                )}

                <div className="flex gap-3 justify-center flex-wrap">
                  <Button
                    onClick={() => {
                      store.setView("generator");
                      setGameCompleted(false);
                      setEarnedBadge(null);
                    }}
                    className="px-6"
                    style={{ background: game.colors.primary }}
                  >
                    Generate New Game
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      store.setView("dashboard");
                      setGameCompleted(false);
                      setEarnedBadge(null);
                    }}
                    className="px-6"
                    style={{ borderColor: game.colors.secondary, color: game.colors.secondary }}
                  >
                    View Badges
                  </Button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Game Area */}
        <main className="flex-1 flex flex-col items-center justify-center p-2 sm:p-4 gap-4 overflow-x-hidden w-full">
          <div className="text-center mb-2">
            <h3 className="text-lg font-bold" style={{ color: game.colors.foreground }}>
              Level {store.currentLevel + 1}: {level?.label}
            </h3>
            <p className="text-sm" style={{ color: game.colors.foreground + "70" }}>
              {level?.description}
            </p>
          </div>

          {renderGame()}

          {/* Game Manual Toggle */}
          <GameManualDialog game={game} />
        </main>
      </div>
    );
  };

  // ============================================================
  // RENDER: Dashboard
  // ============================================================
  const renderDashboard = () => (
    <div className="min-h-screen flex flex-col">
      <header className="border-b p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => store.setView("landing")}>
            <ArrowLeft className="w-4 h-4 mr-1" /> Home
          </Button>
          <div className="flex items-center gap-2">
            <Gamepad2 className="w-5 h-5 text-purple-500" />
            <h1 className="font-bold text-lg">Dashboard</h1>
          </div>
        </div>
        <Button size="sm" className="bg-gradient-to-r from-purple-600 to-pink-600 text-white" onClick={() => store.setView("generator")}>
          <Play className="w-4 h-4 mr-1" /> Play
        </Button>
      </header>

      <main className="flex-1 p-4 max-w-4xl mx-auto w-full">
        {/* Player Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: "2D Games", value: store.games2DPlayed, icon: <Monitor className="w-5 h-5" />, color: "purple" },
            { label: "3D Games", value: store.games3DPlayed, icon: <Box className="w-5 h-5" />, color: "cyan" },
            { label: "Badges Earned", value: store.badges.length, icon: <Trophy className="w-5 h-5" />, color: "amber" },
            { label: "Total Games", value: store.games2DPlayed + store.games3DPlayed, icon: <Target className="w-5 h-5" />, color: "green" },
          ].map((stat, i) => (
            <Card key={i}>
              <CardContent className="p-4 flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                  stat.color === "purple" ? "bg-purple-500/10 text-purple-500" :
                  stat.color === "cyan" ? "bg-cyan-500/10 text-cyan-500" :
                  stat.color === "amber" ? "bg-amber-500/10 text-amber-500" :
                  "bg-green-500/10 text-green-500"
                }`}>
                  {stat.icon}
                </div>
                <div>
                  <p className="text-2xl font-bold">{stat.value}</p>
                  <p className="text-xs text-muted-foreground">{stat.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Tabs defaultValue="badges" className="w-full" onValueChange={(v) => { if (v === "leaderboard") fetchLeaderboard(); }}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="badges" className="gap-2">
              <Trophy className="w-4 h-4" /> Badges ({store.badges.length})
            </TabsTrigger>
            <TabsTrigger value="history" className="gap-2">
              <BarChart3 className="w-4 h-4" /> History ({store.gameHistory.length})
            </TabsTrigger>
            <TabsTrigger value="leaderboard" className="gap-2">
              <Medal className="w-4 h-4" /> Leaderboard
            </TabsTrigger>
          </TabsList>

          <TabsContent value="badges" className="mt-6">
            {store.badges.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center">
                  <Trophy className="w-12 h-12 mx-auto mb-4 text-muted-foreground/30" />
                  <h3 className="text-lg font-bold mb-1">No Badges Yet</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Complete games to earn unique completion badges!
                  </p>
                  <Button onClick={() => store.setView("generator")}>
                    <Play className="w-4 h-4 mr-1" /> Generate a Game
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {store.badges.map((badge) => (
                  <motion.div
                    key={badge.id}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    whileHover={{ scale: 1.05 }}
                  >
                    <Card className="text-center p-4 hover:border-purple-500/50 transition-colors">
                      <div className="flex justify-center mb-2">
                        <BadgeSVG type={badge.badgeType} color={badge.color} size={56} />
                      </div>
                      <h4 className="text-sm font-bold">{badge.gameName}</h4>
                      <p className="text-xs text-muted-foreground">{badge.gameType}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {new Date(badge.earnedAt).toLocaleDateString()}
                      </p>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="history" className="mt-6">
            {store.gameHistory.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center">
                  <BarChart3 className="w-12 h-12 mx-auto mb-4 text-muted-foreground/30" />
                  <h3 className="text-lg font-bold mb-1">No Games Played</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Start playing to see your game history here!
                  </p>
                  <Button onClick={() => store.setView("generator")}>
                    <Play className="w-4 h-4 mr-1" /> Generate a Game
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {store.gameHistory.map((entry, i) => (
                  <Card key={`${entry.gameId}-${i}`}>
                    <CardContent className="p-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                          entry.dimension === "2d" ? "bg-purple-500/10" : "bg-cyan-500/10"
                        }`}>
                          {entry.dimension === "2d" ? (
                            <Monitor className="w-5 h-5 text-purple-500" />
                          ) : (
                            <Box className="w-5 h-5 text-cyan-500" />
                          )}
                        </div>
                        <div>
                          <h4 className="font-bold text-sm">{entry.gameName}</h4>
                          <p className="text-xs text-muted-foreground">
                            {entry.dimension.toUpperCase()} • {entry.gameType}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-sm">Score: {entry.score}</p>
                        <UIBadge variant={entry.completed ? "default" : "destructive"} className="text-xs">
                          {entry.completed ? "✓ Completed" : "✗ Failed"}
                        </UIBadge>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="leaderboard" className="mt-6">
            {leaderboardLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-2 border-purple-500 border-t-transparent" />
              </div>
            ) : leaderboard.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center">
                  <Medal className="w-12 h-12 mx-auto mb-4 text-muted-foreground/30" />
                  <h3 className="text-lg font-bold mb-1">No Scores Yet</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Complete games to appear on the leaderboard!
                  </p>
                  <Button onClick={() => store.setView("generator")}>
                    <Play className="w-4 h-4 mr-1" /> Generate a Game
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-2">
                {leaderboard.map((entry, i) => (
                  <Card key={entry.id}>
                    <CardContent className="p-4 flex items-center gap-4">
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0 ${
                        i === 0 ? "bg-amber-500/20 text-amber-500" :
                        i === 1 ? "bg-slate-400/20 text-slate-400" :
                        i === 2 ? "bg-orange-700/20 text-orange-700" :
                        "bg-muted text-muted-foreground"
                      }`}>
                        {i + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-sm truncate">{entry.playerName}</p>
                        <p className="text-xs text-muted-foreground truncate">{entry.gameName} · {entry.gameType}</p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="font-bold text-purple-500">{entry.score}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(entry.completedAt).toLocaleDateString()}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );

  // ============================================================
  // Main View Switcher
  // ============================================================
  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      <AnimatePresence mode="wait">
        {store.currentView === "landing" && (
          <motion.div key="landing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {renderLanding()}
          </motion.div>
        )}
        {store.currentView === "generator" && (
          <motion.div key="generator" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {renderGenerator()}
          </motion.div>
        )}
        {store.currentView === "playing" && (
          <motion.div key="playing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="relative">
            {renderPlaying()}
          </motion.div>
        )}
        {store.currentView === "dashboard" && (
          <motion.div key="dashboard" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {renderDashboard()}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ============================================================
// Game Manual Dialog Component
// ============================================================
function GameManualDialog({ game }: { game: GameConfig }) {
  const [isOpen, setIsOpen] = useState(false);
  const manual = game.manual;
  const level = game.levels[useGamifyGateStore(s => s.currentLevel)] || game.levels[0];

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        className="gap-2 text-muted-foreground"
        onClick={() => setIsOpen(true)}
      >
        <BookOpen className="w-4 h-4" /> How to Play
      </Button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setIsOpen(false)}>
          <div className="absolute inset-0 bg-black/60" />
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="relative max-w-lg w-full max-h-[80vh] overflow-y-auto rounded-2xl p-6"
            style={{ background: game.colors.background, border: `2px solid ${game.colors.primary}` }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-2xl font-bold mb-4" style={{ color: game.colors.primary }}>
              {game.name}
            </h2>

            <div className="space-y-4">
              <div>
                <h3 className="font-bold text-sm mb-1" style={{ color: game.colors.accent }}>Objective</h3>
                <p className="text-sm" style={{ color: game.colors.foreground + "CC" }}>{manual.objective}</p>
              </div>

              <div>
                <h3 className="font-bold text-sm mb-1" style={{ color: game.colors.accent }}>Controls</h3>
                <ul className="space-y-1">
                  {manual.controls.map((c, i) => (
                    <li key={i} className="text-sm flex items-start gap-2" style={{ color: game.colors.foreground + "CC" }}>
                      <span style={{ color: game.colors.secondary }}>•</span> {c}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="font-bold text-sm mb-1" style={{ color: game.colors.accent }}>Rules</h3>
                <ul className="space-y-1">
                  {manual.rules.map((r, i) => (
                    <li key={i} className="text-sm flex items-start gap-2" style={{ color: game.colors.foreground + "CC" }}>
                      <span style={{ color: game.colors.secondary }}>•</span> {r}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="font-bold text-sm mb-1" style={{ color: game.colors.accent }}>Tips</h3>
                <ul className="space-y-1">
                  {manual.tips.map((t, i) => (
                    <li key={i} className="text-sm flex items-start gap-2" style={{ color: game.colors.foreground + "CC" }}>
                      <span style={{ color: game.colors.secondary }}>💡</span> {t}
                    </li>
                  ))}
                </ul>
              </div>

              <Separator style={{ background: game.colors.primary + "40" }} />

              <div>
                <h3 className="font-bold text-sm mb-2" style={{ color: game.colors.accent }}>
                  Current Level: {level.label}
                </h3>
                <p className="text-sm" style={{ color: game.colors.foreground + "CC" }}>{level.description}</p>
              </div>
            </div>

            <Button
              className="w-full mt-6"
              onClick={() => setIsOpen(false)}
              style={{ background: game.colors.primary }}
            >
              Got it!
            </Button>
          </motion.div>
        </div>
      )}
    </>
  );
}
