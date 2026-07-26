// ============================================================
// Snake Game - Classic snake with obstacles and increasing speed
// Guide your snake, eat food, and avoid walls
// ============================================================

"use client";

import { useRef, useEffect, useState, useCallback } from "react";
import { GameConfig, GameScore } from "@/lib/game-engine/types";
import { playPointsSound, playLevelCompleteSound, playGameOverSound } from "@/lib/audio-engine";

interface SnakeGameProps {
  game: GameConfig;
  levelIndex: number;
  onLevelComplete: (score: GameScore) => void;
  onGameOver: () => void;
}

interface Point {
  x: number;
  y: number;
}

// ============================================================
// Virtual D-Pad component for touch controls
// ============================================================
interface DPadProps {
  onDirection: (dir: "up" | "down" | "left" | "right") => void;
  primaryColor: string;
}

function DPad({ onDirection, primaryColor }: DPadProps) {
  const makeHandler = (dir: "up" | "down" | "left" | "right") => (
    e: React.TouchEvent | React.MouseEvent
  ) => {
    e.preventDefault();
    onDirection(dir);
  };

  const btnClass =
    "flex items-center justify-center rounded-lg select-none active:opacity-70 touch-none";
  const btnStyle: React.CSSProperties = {
    width: 56,
    height: 56,
    background: `${primaryColor}22`,
    border: `2px solid ${primaryColor}55`,
    color: primaryColor,
    fontSize: 22,
    cursor: "pointer",
  };

  return (
    <div className="flex flex-col items-center gap-1" aria-label="Direction controls">
      <button
        type="button"
        className={btnClass}
        style={btnStyle}
        onTouchStart={makeHandler("up")}
        onMouseDown={makeHandler("up")}
        aria-label="Move up"
      >
        ▲
      </button>
      <div className="flex gap-1">
        <button
          type="button"
          className={btnClass}
          style={btnStyle}
          onTouchStart={makeHandler("left")}
          onMouseDown={makeHandler("left")}
          aria-label="Move left"
        >
          ◀
        </button>
        <div style={{ width: 56, height: 56, background: `${primaryColor}08`, borderRadius: 8 }} />
        <button
          type="button"
          className={btnClass}
          style={btnStyle}
          onTouchStart={makeHandler("right")}
          onMouseDown={makeHandler("right")}
          aria-label="Move right"
        >
          ▶
        </button>
      </div>
      <button
        type="button"
        className={btnClass}
        style={btnStyle}
        onTouchStart={makeHandler("down")}
        onMouseDown={makeHandler("down")}
        aria-label="Move down"
      >
        ▼
      </button>
    </div>
  );
}

const CANVAS_SIZE = 480;

export default function SnakeGame({ game, levelIndex, onLevelComplete, onGameOver }: SnakeGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [gameStatus, setGameStatus] = useState<string>("");
  const gameStateRef = useRef({
    snake: [{ x: 10, y: 10 }] as Point[],
    direction: { x: 1, y: 0 } as Point,
    nextDirection: { x: 1, y: 0 } as Point,
    food: { x: 15, y: 15 } as Point,
    obstacles: [] as Point[],
    gridSize: 20,
    cellSize: 0,
    score: 0,
    isPlaying: true,
    speed: 150,
  });

  const level = game.levels[levelIndex];
  const speed = Math.max(50, 200 - (level?.speed || 3) * 15);
  const targetScore = level?.targetScore || 10;
  const numObstacles = level?.obstacleCount || 0;

  const placeFood = useCallback((gs: typeof gameStateRef.current) => {
    let fx: number, fy: number;
    let attempts = 0;
    do {
      fx = Math.floor(Math.random() * gs.gridSize);
      fy = Math.floor(Math.random() * gs.gridSize);
      attempts++;
      if (attempts > 200) break; // safety valve
    } while (
      gs.snake.some((s) => s.x === fx && s.y === fy) ||
      gs.obstacles.some((o) => o.x === fx && o.y === fy)
    );
    gs.food = { x: fx, y: fy };
  }, []);

  const initGame = useCallback(() => {
    const gridSize = 20;
    const cellSize = Math.floor(CANVAS_SIZE / gridSize);

    let s = game.seed + levelIndex * 3000;
    const nextRand = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

    const obstacles: Point[] = [];
    for (let i = 0; i < Math.min(numObstacles, 15); i++) {
      obstacles.push({
        x: Math.floor(nextRand() * gridSize),
        y: Math.floor(nextRand() * gridSize),
      });
    }

    const gs = gameStateRef.current;
    gs.snake = [{ x: 5, y: 10 }];
    gs.direction = { x: 1, y: 0 };
    gs.nextDirection = { x: 1, y: 0 };
    gs.obstacles = obstacles;
    gs.gridSize = gridSize;
    gs.cellSize = cellSize;
    gs.score = 0;
    gs.isPlaying = true;
    gs.speed = speed;

    placeFood(gs);

    setScore(0);
    setIsPlaying(true);
    setGameStatus("");
  }, [game.seed, levelIndex, speed, numObstacles, placeFood]);

  const handleDPad = useCallback((dir: "up" | "down" | "left" | "right") => {
    const gs = gameStateRef.current;
    if (!gs.isPlaying) return;
    const { direction } = gs;
    if (dir === "up" && direction.y !== 1) gs.nextDirection = { x: 0, y: -1 };
    else if (dir === "down" && direction.y !== -1) gs.nextDirection = { x: 0, y: 1 };
    else if (dir === "left" && direction.x !== 1) gs.nextDirection = { x: -1, y: 0 };
    else if (dir === "right" && direction.x !== -1) gs.nextDirection = { x: 1, y: 0 };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Initialize game state directly on the ref (no setState here)
    const gridSize = 20;
    const cellSize = Math.floor(CANVAS_SIZE / gridSize);
    let s = game.seed + levelIndex * 3000;
    const nextRand = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    const obstacles: Point[] = [];
    for (let i = 0; i < Math.min(numObstacles, 15); i++) {
      obstacles.push({ x: Math.floor(nextRand() * gridSize), y: Math.floor(nextRand() * gridSize) });
    }
    const gs0 = gameStateRef.current;
    gs0.snake = [{ x: 5, y: 10 }];
    gs0.direction = { x: 1, y: 0 };
    gs0.nextDirection = { x: 1, y: 0 };
    gs0.obstacles = obstacles;
    gs0.gridSize = gridSize;
    gs0.cellSize = cellSize;
    gs0.score = 0;
    gs0.isPlaying = true;
    gs0.speed = speed;
    placeFood(gs0);

    const handleKey = (e: KeyboardEvent) => {
      const gs = gameStateRef.current;
      if (!gs.isPlaying) return;

      const { direction } = gs;
      if (e.key === "ArrowUp" || e.key === "w") {
        if (direction.y !== 1) gs.nextDirection = { x: 0, y: -1 };
      } else if (e.key === "ArrowDown" || e.key === "s") {
        if (direction.y !== -1) gs.nextDirection = { x: 0, y: 1 };
      } else if (e.key === "ArrowLeft" || e.key === "a") {
        if (direction.x !== 1) gs.nextDirection = { x: -1, y: 0 };
      } else if (e.key === "ArrowRight" || e.key === "d") {
        if (direction.x !== -1) gs.nextDirection = { x: 1, y: 0 };
      }
      e.preventDefault();
    };

    window.addEventListener("keydown", handleKey);

    const gameLoop = setInterval(() => {
      const gs = gameStateRef.current;
      if (!gs.isPlaying) return;

      gs.direction = gs.nextDirection;
      const head = gs.snake[0];
      const newHead = {
        x: (head.x + gs.direction.x + gs.gridSize) % gs.gridSize,
        y: (head.y + gs.direction.y + gs.gridSize) % gs.gridSize,
      };

      if (gs.snake.some((s) => s.x === newHead.x && s.y === newHead.y)) {
        gs.isPlaying = false;
        setIsPlaying(false);
        setGameStatus("Game Over! Hit yourself.");
        playGameOverSound();
        onGameOver();
        return;
      }

      if (gs.obstacles.some((o) => o.x === newHead.x && o.y === newHead.y)) {
        gs.isPlaying = false;
        setIsPlaying(false);
        setGameStatus("Game Over! Hit an obstacle.");
        playGameOverSound();
        onGameOver();
        return;
      }

      gs.snake.unshift(newHead);

      if (newHead.x === gs.food.x && newHead.y === gs.food.y) {
        gs.score += 10;
        setScore(gs.score);
        playPointsSound();

        if (gs.score >= targetScore) {
          gs.isPlaying = false;
          setIsPlaying(false);
          setGameStatus("Level Complete!");
          playLevelCompleteSound();
          onLevelComplete({
            score: gs.score,
            level: levelIndex + 1,
            completed: true,
            timeTaken: 0,
          });
          return;
        }

        placeFood(gs);
      } else {
        gs.snake.pop();
      }

      const cs = gs.cellSize;
      ctx.fillStyle = game.colors.background;
      ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

      ctx.strokeStyle = `${game.colors.foreground}10`;
      ctx.lineWidth = 0.5;
      for (let i = 0; i <= gs.gridSize; i++) {
        ctx.beginPath();
        ctx.moveTo(i * cs, 0);
        ctx.lineTo(i * cs, CANVAS_SIZE);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * cs);
        ctx.lineTo(CANVAS_SIZE, i * cs);
        ctx.stroke();
      }

      gs.obstacles.forEach((o) => {
        ctx.fillStyle = "#FF4444";
        ctx.fillRect(o.x * cs + 1, o.y * cs + 1, cs - 2, cs - 2);
      });

      ctx.shadowColor = game.colors.accent;
      ctx.shadowBlur = 12;
      ctx.fillStyle = game.colors.accent;
      ctx.beginPath();
      ctx.arc(gs.food.x * cs + cs / 2, gs.food.y * cs + cs / 2, cs / 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      gs.snake.forEach((segment, i) => {
        const alpha = 1 - (i / gs.snake.length) * 0.5;
        ctx.fillStyle = i === 0 ? game.colors.primary : `${game.colors.primary}${Math.floor(alpha * 255).toString(16).padStart(2, "0")}`;
        ctx.beginPath();
        const r = i === 0 ? cs / 2 : cs / 2.5;
        ctx.arc(segment.x * cs + cs / 2, segment.y * cs + cs / 2, r, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.fillStyle = game.colors.foreground;
      ctx.font = "12px monospace";
      ctx.fillText(`Target: ${targetScore}`, 10, CANVAS_SIZE - 10);
    }, speed);

    return () => {
      window.removeEventListener("keydown", handleKey);
      clearInterval(gameLoop);
    };
  }, [game.seed, game.colors, speed, targetScore, levelIndex, numObstacles, onLevelComplete, onGameOver, placeFood]);

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      <div className="flex justify-between w-full" style={{ maxWidth: CANVAS_SIZE }}>
        <div className="text-lg font-bold" style={{ color: game.colors.accent }}>
          ⭐ Score: {score} / {targetScore}
        </div>
        <div className="text-sm text-muted-foreground">
          {gameStatus}
        </div>
      </div>

      <div className="w-full" style={{ maxWidth: CANVAS_SIZE }}>
        <canvas
          ref={canvasRef}
          width={CANVAS_SIZE}
          height={CANVAS_SIZE}
          className="rounded-xl border-2 w-full h-auto block"
          style={{ borderColor: game.colors.primary, background: game.colors.background }}
        />
      </div>

      <DPad onDirection={handleDPad} primaryColor={game.colors.primary} />

      {!isPlaying && gameStatus && (
        <div className="flex flex-col items-center gap-2">
          <p className="text-sm font-semibold text-muted-foreground">{gameStatus}</p>
          <button
            type="button"
            onClick={initGame}
            className="px-6 py-2 rounded-lg font-bold text-white"
            style={{ background: game.colors.primary }}
          >
            🔄 Retry Level
          </button>
        </div>
      )}

      <p className="text-sm text-muted-foreground hidden sm:block">
        Arrow keys / WASD to move
      </p>
    </div>
  );
}
