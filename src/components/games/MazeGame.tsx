// ============================================================
// Maze Game - Procedurally generated 2D maze
// Navigate from start to finish, collecting bonus items
// ============================================================

"use client";

import { useRef, useEffect, useCallback, useState } from "react";
import { GameConfig, GameScore } from "@/lib/game-engine/types";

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

export default function MazeGame({ game, levelIndex, onLevelComplete, onGameOver }: MazeGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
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
    animFrame: 0,
  });

  const level = game.levels[levelIndex];
  const gridSize = Math.min(level?.gridSize || 8, 10);
  const timeLimit = level?.timeLimit || 60;

  const initGame = useCallback(() => {
    const maze = generateMaze(gridSize, gridSize, game.seed + levelIndex * 1000);
    const canvasH = 500;
    const canvasW = 500;
    const cellSize = Math.floor(Math.min(canvasW, canvasH) / (gridSize * 2 + 1));

    // Place bonus items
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
      const offsetX = Math.floor((500 - gs.mazeWidth * 2 * cs) / 2);
      const offsetY = Math.floor((500 - gs.mazeHeight * 2 * cs) / 2);

      // Clear
      ctx.fillStyle = colors.background;
      ctx.fillRect(0, 0, 500, 500);

      // Draw maze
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

      // Draw exit
      const exitX = (gs.mazeWidth - 1) * 2 + 1;
      const exitY = (gs.mazeHeight - 1) * 2 + 1;
      ctx.fillStyle = "#00FF88";
      ctx.fillRect(offsetX + exitX * cs + 2, offsetY + exitY * cs + 2, cs - 4, cs - 4);

      // Draw bonus items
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

      // Draw player
      ctx.fillStyle = colors.primary;
      ctx.beginPath();
      const pr = Math.max(1, cs / 2.5);
      ctx.arc(
        offsetX + gs.playerX * cs + cs / 2,
        offsetY + gs.playerY * cs + cs / 2,
        pr, 0, Math.PI * 2
      );
      ctx.fill();

      // Glow effect
      ctx.shadowColor = colors.primary;
      ctx.shadowBlur = 10;
      ctx.fill();
      ctx.shadowBlur = 0;
    };

    const interval = setInterval(() => {
      if (!gameStateRef.current.isPlaying) return;
      const elapsed = (Date.now() - gameStateRef.current.startTime) / 1000;
      const remaining = Math.max(0, timeLimit - Math.floor(elapsed));
      setTimeLeft(remaining);
      if (remaining <= 0) {
        gameStateRef.current.isPlaying = false;
        setIsPlaying(false);
        onGameOver();
      }
    }, 200);

    const animId = setInterval(draw, 1000 / 30);

    const handleKey = (e: KeyboardEvent) => {
      const gs = gameStateRef.current;
      if (!gs.isPlaying) return;

      let nx = gs.playerX;
      let ny = gs.playerY;

      if (e.key === "ArrowUp" || e.key === "w") ny--;
      else if (e.key === "ArrowDown" || e.key === "s") ny++;
      else if (e.key === "ArrowLeft" || e.key === "a") nx--;
      else if (e.key === "ArrowRight" || e.key === "d") nx++;
      else return;

      e.preventDefault();

      if (ny >= 0 && ny < gs.maze.length && nx >= 0 && nx < gs.maze[0].length && gs.maze[ny][nx] === 0) {
        gs.playerX = nx;
        gs.playerY = ny;

        // Check bonus collection
        gs.bonusItems.forEach((item) => {
          if (!item.collected && item.x === nx && item.y === ny) {
            item.collected = true;
            gs.score += 50;
            setScore(gs.score);
          }
        });

        // Check exit
        if (nx === (gs.mazeWidth - 1) * 2 + 1 && ny === (gs.mazeHeight - 1) * 2 + 1) {
          gs.isPlaying = false;
          setIsPlaying(false);
          const timeTaken = (Date.now() - gs.startTime) / 1000;
          onLevelComplete({
            score: gs.score + Math.floor(timeLimit - timeTaken) * 10,
            level: levelIndex + 1,
            completed: true,
            timeTaken,
          });
        }
      }
    };

    window.addEventListener("keydown", handleKey);
    draw();

    return () => {
      window.removeEventListener("keydown", handleKey);
      clearInterval(interval);
      clearInterval(animId);
    };
  }, [initGame, game.colors, timeLimit, levelIndex, onLevelComplete, onGameOver]);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex justify-between w-full max-w-[500px]">
        <div className="text-lg font-bold" style={{ color: game.colors.accent }}>
          ⭐ Score: {score}
        </div>
        <div className={`text-lg font-bold ${timeLeft < 15 ? "text-red-500 animate-pulse" : ""}`}
          style={{ color: timeLeft >= 15 ? game.colors.secondary : undefined }}>
          ⏱ {timeLeft}s
        </div>
      </div>
      <canvas
        ref={canvasRef}
        width={500}
        height={500}
        className="rounded-xl border-2"
        style={{ borderColor: game.colors.primary, background: game.colors.background }}
      />
      <p className="text-sm text-muted-foreground text-center">
        Use <kbd className="px-1.5 py-0.5 bg-muted rounded text-xs font-mono">↑</kbd>{" "}
        <kbd className="px-1.5 py-0.5 bg-muted rounded text-xs font-mono">↓</kbd>{" "}
        <kbd className="px-1.5 py-0.5 bg-muted rounded text-xs font-mono">←</kbd>{" "}
        <kbd className="px-1.5 py-0.5 bg-muted rounded text-xs font-mono">→</kbd> or WASD to move
        • Reach the 🟢 exit
      </p>
    </div>
  );
}
