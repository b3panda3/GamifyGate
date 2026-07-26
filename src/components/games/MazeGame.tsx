// ============================================================
// Maze Game - Procedurally generated 2D maze
// Navigate from start to finish, collecting bonus items
// ============================================================

"use client";

import { useRef, useEffect, useCallback, useState } from "react";
import { GameConfig, GameScore } from "@/lib/game-engine/types";
import { playPointsSound, playLevelCompleteSound, playGameOverSound } from "@/lib/audio-engine";

interface MazeGameProps {
  game: GameConfig;
  levelIndex: number;
  onLevelComplete: (score: GameScore) => void;
  onGameOver: () => void;
}

// Maze generation using recursive backtracker (DFS)
function generateMaze(width: number, height: number, seed: number): number[][] {
  let s = seed;
  const nextRand = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

  const maze: number[][] = Array.from({ length: height * 2 + 1 }, () =>
    Array.from({ length: width * 2 + 1 }, () => 1)
  );

  const visited: boolean[][] = Array.from({ length: height }, () =>
    Array.from({ length: width }, () => false)
  );

  const stack: [number, number][] = [[0, 0]];
  visited[0][0] = true;
  maze[1][1] = 0;

  const directions: [number, number, number, number][] = [
    [0, -1, -1, 0], [0, 1, 1, 0], [-1, 0, 0, -1], [1, 0, 0, 1]
  ];

  while (stack.length > 0) {
    const [cy, cx] = stack[stack.length - 1];
    const neighbors: [number, number, number, number][] = [];

    for (const [dy, dx, wy, wx] of directions) {
      const ny = cy + dy;
      const nx = cx + dx;
      if (ny >= 0 && ny < height && nx >= 0 && nx < width && !visited[ny][nx]) {
        neighbors.push([ny, nx, wy, wx]);
      }
    }

    if (neighbors.length === 0) {
      stack.pop();
    } else {
      const [ny, nx, wy, wx] = neighbors[Math.floor(nextRand() * neighbors.length)];
      maze[cy * 2 + 1 + wy][cx * 2 + 1 + wx] = 0;
      maze[ny * 2 + 1][nx * 2 + 1] = 0;
      visited[ny][nx] = true;
      stack.push([ny, nx]);
    }
  }

  return maze;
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

export default function MazeGame({ game, levelIndex, onLevelComplete, onGameOver }: MazeGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(game.levels[levelIndex]?.timeLimit || 60);
  const [isPlaying, setIsPlaying] = useState(true);
  const gameStateRef = useRef({
    playerX: 1,
    playerY: 1,
    maze: [] as number[][],
    bonusItems: [] as { x: number; y: number; collected: boolean }[],
    mazeWidth: 0,
    mazeHeight: 0,
    cellSize: 0,
    startTime: Date.now(),
    score: 0,
    isPlaying: true,
  });

  const level = game.levels[levelIndex];
  const gridSize = Math.min(level?.gridSize || 8, 10);
  const timeLimit = level?.timeLimit || 60;
  const CANVAS_SIZE = 500;

  const initGame = useCallback(() => {
    const maze = generateMaze(gridSize, gridSize, game.seed + levelIndex * 1000);
    const cellSize = Math.floor(CANVAS_SIZE / (gridSize * 2 + 1));

    const bonusItems: { x: number; y: number; collected: boolean }[] = [];
    let s = game.seed + levelIndex * 500;
    const nextRand = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    const numBonuses = Math.min(level?.obstacleCount || 3, 8);
    for (let i = 0; i < numBonuses; i++) {
      let bx: number, by: number;
      do {
        bx = Math.floor(nextRand() * gridSize);
        by = Math.floor(nextRand() * gridSize);
      } while (maze[by * 2 + 1][bx * 2 + 1] === 1 || (bx === 0 && by === 0));
      bonusItems.push({ x: bx * 2 + 1, y: by * 2 + 1, collected: false });
    }

    const gs = gameStateRef.current;
    gs.playerX = 1;
    gs.playerY = 1;
    gs.maze = maze;
    gs.bonusItems = bonusItems;
    gs.mazeWidth = gridSize;
    gs.mazeHeight = gridSize;
    gs.cellSize = cellSize;
    gs.startTime = Date.now();
    gs.score = 0;
    gs.isPlaying = true;

    setScore(0);
    setTimeLeft(timeLimit);
    setIsPlaying(true);
  }, [gridSize, levelIndex, game.seed, timeLimit, level?.obstacleCount]);

  const movePlayer = useCallback((dx: number, dy: number) => {
    const gs = gameStateRef.current;
    if (!gs.isPlaying) return;

    const nx = gs.playerX + dx;
    const ny = gs.playerY + dy;

    if (ny >= 0 && ny < gs.maze.length && nx >= 0 && nx < gs.maze[0].length && gs.maze[ny][nx] === 0) {
      gs.playerX = nx;
      gs.playerY = ny;

      gs.bonusItems.forEach((item) => {
        if (!item.collected && item.x === nx && item.y === ny) {
          item.collected = true;
          gs.score += 50;
          setScore(gs.score);
          playPointsSound();
        }
      });

      if (nx === (gs.mazeWidth - 1) * 2 + 1 && ny === (gs.mazeHeight - 1) * 2 + 1) {
        gs.isPlaying = false;
        setIsPlaying(false);
        const timeTaken = (Date.now() - gs.startTime) / 1000;
        playLevelCompleteSound();
        onLevelComplete({
          score: gs.score + Math.floor(timeLimit - timeTaken) * 10,
          level: levelIndex + 1,
          completed: true,
          timeTaken,
        });
      }
    }
  }, [timeLimit, levelIndex, onLevelComplete]);

  const handleDPad = useCallback((dir: "up" | "down" | "left" | "right") => {
    if (dir === "up") movePlayer(0, -1);
    else if (dir === "down") movePlayer(0, 1);
    else if (dir === "left") movePlayer(-1, 0);
    else if (dir === "right") movePlayer(1, 0);
  }, [movePlayer]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    initGame();

    const colors = game.colors;

    const draw = () => {
      const gs = gameStateRef.current;
      if (!gs.isPlaying) return;

      const maze = gs.maze;
      const cs = gs.cellSize;
      const offsetX = Math.floor((CANVAS_SIZE - gs.mazeWidth * 2 * cs) / 2);
      const offsetY = Math.floor((CANVAS_SIZE - gs.mazeHeight * 2 * cs) / 2);

      ctx.fillStyle = colors.background;
      ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

      for (let y = 0; y < maze.length; y++) {
        for (let x = 0; x < maze[y].length; x++) {
          if (maze[y][x] === 1) {
            ctx.fillStyle = colors.secondary;
            ctx.fillRect(offsetX + x * cs, offsetY + y * cs, cs, cs);
          } else {
            ctx.fillStyle = colors.background;
            ctx.fillRect(offsetX + x * cs, offsetY + y * cs, cs, cs);
          }
        }
      }

      const exitX = (gs.mazeWidth - 1) * 2 + 1;
      const exitY = (gs.mazeHeight - 1) * 2 + 1;
      ctx.fillStyle = "#00FF88";
      ctx.fillRect(offsetX + exitX * cs + 2, offsetY + exitY * cs + 2, cs - 4, cs - 4);

      gs.bonusItems.forEach((item) => {
        if (!item.collected) {
          ctx.fillStyle = colors.accent;
          ctx.beginPath();
          const r = Math.max(1, cs / 3);
          ctx.arc(
            offsetX + item.x * cs + cs / 2,
            offsetY + item.y * cs + cs / 2,
            r, 0, Math.PI * 2
          );
          ctx.fill();
        }
      });

      ctx.shadowColor = colors.primary;
      ctx.shadowBlur = 10;
      ctx.fillStyle = colors.primary;
      ctx.beginPath();
      const pr = Math.max(1, cs / 2.5);
      ctx.arc(
        offsetX + gs.playerX * cs + cs / 2,
        offsetY + gs.playerY * cs + cs / 2,
        pr, 0, Math.PI * 2
      );
      ctx.fill();
      ctx.shadowBlur = 0;
    };

    const timerInterval = setInterval(() => {
      if (!gameStateRef.current.isPlaying) return;
      const elapsed = (Date.now() - gameStateRef.current.startTime) / 1000;
      const remaining = Math.max(0, timeLimit - Math.floor(elapsed));
      setTimeLeft(remaining);
      if (remaining <= 0) {
        gameStateRef.current.isPlaying = false;
        setIsPlaying(false);
        playGameOverSound();
        onGameOver();
      }
    }, 200);

    const drawInterval = setInterval(draw, 1000 / 30);

    const handleKey = (e: KeyboardEvent) => {
      const gs = gameStateRef.current;
      if (!gs.isPlaying) return;

      if (e.key === "ArrowUp" || e.key === "w") { e.preventDefault(); movePlayer(0, -1); }
      else if (e.key === "ArrowDown" || e.key === "s") { e.preventDefault(); movePlayer(0, 1); }
      else if (e.key === "ArrowLeft" || e.key === "a") { e.preventDefault(); movePlayer(-1, 0); }
      else if (e.key === "ArrowRight" || e.key === "d") { e.preventDefault(); movePlayer(1, 0); }
    };

    window.addEventListener("keydown", handleKey);
    draw();

    return () => {
      window.removeEventListener("keydown", handleKey);
      clearInterval(timerInterval);
      clearInterval(drawInterval);
    };
  }, [initGame, game.colors, timeLimit, levelIndex, onLevelComplete, onGameOver, movePlayer]);

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      <div className="flex justify-between w-full" style={{ maxWidth: CANVAS_SIZE }}>
        <div className="text-lg font-bold" style={{ color: game.colors.accent }}>
          ⭐ Score: {score}
        </div>
        <div className={`text-lg font-bold ${timeLeft < 15 ? "text-red-500 animate-pulse" : ""}`}
          style={{ color: timeLeft >= 15 ? game.colors.secondary : undefined }}>
          ⏱ {timeLeft}s
        </div>
      </div>

      <div
        ref={containerRef}
        className="w-full"
        style={{ maxWidth: CANVAS_SIZE }}
      >
        <canvas
          ref={canvasRef}
          width={CANVAS_SIZE}
          height={CANVAS_SIZE}
          className="rounded-xl border-2 w-full h-auto block"
          style={{ borderColor: game.colors.primary, background: game.colors.background }}
        />
      </div>

      <DPad onDirection={handleDPad} primaryColor={game.colors.primary} />

      <p className="text-sm text-muted-foreground text-center hidden sm:block">
        Use <kbd className="px-1.5 py-0.5 bg-muted rounded text-xs font-mono">↑</kbd>{" "}
        <kbd className="px-1.5 py-0.5 bg-muted rounded text-xs font-mono">↓</kbd>{" "}
        <kbd className="px-1.5 py-0.5 bg-muted rounded text-xs font-mono">←</kbd>{" "}
        <kbd className="px-1.5 py-0.5 bg-muted rounded text-xs font-mono">→</kbd> or WASD to move
        • Reach the 🟢 exit
      </p>
    </div>
  );
}
