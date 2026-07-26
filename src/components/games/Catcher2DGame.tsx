// ============================================================
// Color Catcher 2D - Catch falling items, avoid hazards
// Move paddle to catch colored items
// ============================================================

"use client";

import { useRef, useEffect, useState, useCallback } from "react";
import { GameConfig, GameScore } from "@/lib/game-engine/types";
import { playPointsSound, playLevelCompleteSound, playGameOverSound } from "@/lib/audio-engine";

interface Catcher2DProps {
  game: GameConfig;
  levelIndex: number;
  onLevelComplete: (score: GameScore) => void;
  onGameOver: () => void;
}

interface FallingItem {
  x: number;
  y: number;
  speed: number;
  color: string;
  isTarget: boolean;
  isHazard: boolean;
  radius: number;
}

const ITEM_COLORS = ["#FF6B6B", "#4ECDC4", "#FFE66D", "#6C5CE7", "#00B894", "#F39C12"];

const CANVAS_W = 480;
const CANVAS_H = 500;

export default function Catcher2D({ game, levelIndex, onLevelComplete, onGameOver }: Catcher2DProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [isPlaying, setIsPlaying] = useState(true);
  const [targetColor, setTargetColor] = useState("#FF6B6B");

  const gameStateRef = useRef({
    paddleX: 200,
    items: [] as FallingItem[],
    score: 0,
    lives: 3,
    isPlaying: true,
    targetColor: "#FF6B6B",
    missedCount: 0,
    startTime: Date.now(),
  });

  const level = game.levels[levelIndex];
  const baseSpeed = (level?.speed || 2) * 0.8;
  const targetScore = level?.targetScore || 10;

  const initGame = useCallback(() => {
    let s = game.seed + levelIndex * 4000;
    const nextRand = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    const targetCol = ITEM_COLORS[Math.floor(nextRand() * 3)];

    const gs = gameStateRef.current;
    gs.paddleX = 200;
    gs.items = [];
    gs.score = 0;
    gs.lives = 3;
    gs.isPlaying = true;
    gs.targetColor = targetCol;
    gs.missedCount = 0;
    gs.startTime = Date.now();

    setScore(0);
    setLives(3);
    setIsPlaying(true);
    setTargetColor(targetCol);
  }, [game.seed, levelIndex]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    initGame();

    // Map clientX (CSS pixels) to canvas logical X, accounting for canvas CSS scaling
    const clientXToCanvasX = (clientX: number) => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      return (clientX - rect.left) * scaleX;
    };

    const handleMouseMove = (e: MouseEvent) => {
      const x = clientXToCanvasX(e.clientX);
      gameStateRef.current.paddleX = Math.max(30, Math.min(CANVAS_W - 30, x));
    };

    const handleTouchMove = (e: TouchEvent) => {
      e.preventDefault();
      const touch = e.touches[0];
      if (!touch) return;
      const x = clientXToCanvasX(touch.clientX);
      gameStateRef.current.paddleX = Math.max(30, Math.min(CANVAS_W - 30, x));
    };

    const handleTouchStart = (e: TouchEvent) => {
      e.preventDefault();
      const touch = e.touches[0];
      if (!touch) return;
      const x = clientXToCanvasX(touch.clientX);
      gameStateRef.current.paddleX = Math.max(30, Math.min(CANVAS_W - 30, x));
    };

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a") {
        gameStateRef.current.paddleX = Math.max(30, gameStateRef.current.paddleX - 25);
      } else if (e.key === "ArrowRight" || e.key === "d") {
        gameStateRef.current.paddleX = Math.min(CANVAS_W - 30, gameStateRef.current.paddleX + 25);
      }
    };

    canvas.addEventListener("mousemove", handleMouseMove);
    canvas.addEventListener("touchmove", handleTouchMove, { passive: false });
    canvas.addEventListener("touchstart", handleTouchStart, { passive: false });
    window.addEventListener("keydown", handleKey);

    let animFrame: number;
    let spawnCounter = 0;

    const gameLoop = () => {
      const gs = gameStateRef.current;
      if (!gs.isPlaying) return;

      const w = CANVAS_W;
      const h = CANVAS_H;

      spawnCounter++;
      const spawnRate = Math.max(15, 40 - (baseSpeed * 3));
      if (spawnCounter >= spawnRate) {
        spawnCounter = 0;
        let s = game.seed + gs.missedCount * 100 + gs.score * 7;
        const nextRand = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

        const color = ITEM_COLORS[Math.floor(nextRand() * ITEM_COLORS.length)];
        const isHazard = nextRand() < 0.15 + levelIndex * 0.05;

        gs.items.push({
          x: 20 + nextRand() * (w - 40),
          y: -20,
          speed: baseSpeed + nextRand() * 2,
          color: isHazard ? "#FF0000" : color,
          isTarget: !isHazard && color === gs.targetColor,
          isHazard,
          radius: 12 + nextRand() * 6,
        });
      }

      for (let i = gs.items.length - 1; i >= 0; i--) {
        const item = gs.items[i];
        item.y += item.speed;

        if (item.y + item.radius >= h - 30 && item.y <= h - 15) {
          if (Math.abs(item.x - gs.paddleX) < 40) {
            if (item.isHazard) {
              gs.lives--;
              setLives(gs.lives);
              if (gs.lives <= 0) {
                gs.isPlaying = false;
                setIsPlaying(false);
                playGameOverSound();
                onGameOver();
                return;
              }
            } else if (item.isTarget) {
              gs.score += 3;
              setScore(gs.score);
              playPointsSound();
            } else {
              gs.score += 1;
              setScore(gs.score);
              playPointsSound();
            }
            gs.items.splice(i, 1);
            continue;
          }
        }

        if (item.y > h + 20) {
          if (!item.isHazard) {
            gs.missedCount++;
            if (gs.missedCount >= 10) {
              gs.isPlaying = false;
              setIsPlaying(false);
              playGameOverSound();
              onGameOver();
              return;
            }
          }
          gs.items.splice(i, 1);
        }
      }

      if (gs.score >= targetScore) {
        gs.isPlaying = false;
        setIsPlaying(false);
        playLevelCompleteSound();
        onLevelComplete({
          score: gs.score,
          level: levelIndex + 1,
          completed: true,
          timeTaken: (Date.now() - gs.startTime) / 1000,
        });
        return;
      }

      // Draw
      ctx.fillStyle = game.colors.background;
      ctx.fillRect(0, 0, w, h);

      gs.items.forEach((item) => {
        ctx.fillStyle = item.color;
        ctx.beginPath();
        ctx.arc(item.x, item.y, item.radius, 0, Math.PI * 2);
        ctx.fill();

        if (item.isHazard) {
          ctx.fillStyle = "#FFFFFF";
          ctx.font = `${item.radius}px sans-serif`;
          ctx.textAlign = "center";
          ctx.fillText("⚠", item.x, item.y + item.radius / 3);
        } else if (item.isTarget) {
          ctx.strokeStyle = "#FFFFFF";
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      });

      const paddleWidth = 80;
      const gradient = ctx.createLinearGradient(
        gs.paddleX - paddleWidth / 2, h - 25,
        gs.paddleX + paddleWidth / 2, h - 25
      );
      gradient.addColorStop(0, game.colors.primary);
      gradient.addColorStop(1, game.colors.secondary);
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.roundRect(gs.paddleX - paddleWidth / 2, h - 25, paddleWidth, 15, 8);
      ctx.fill();

      ctx.fillStyle = gs.targetColor;
      ctx.beginPath();
      ctx.arc(w - 30, 30, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = game.colors.foreground;
      ctx.font = "11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("TARGET", w - 30, 55);

      animFrame = requestAnimationFrame(gameLoop);
    };

    animFrame = requestAnimationFrame(gameLoop);

    return () => {
      canvas.removeEventListener("mousemove", handleMouseMove);
      canvas.removeEventListener("touchmove", handleTouchMove);
      canvas.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("keydown", handleKey);
      cancelAnimationFrame(animFrame);
    };
  }, [initGame, game.colors, baseSpeed, targetScore, levelIndex, onLevelComplete, onGameOver]);

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <div className="flex justify-between w-full max-w-[480px]">
        <div className="text-lg font-bold" style={{ color: game.colors.accent }}>
          ⭐ Score: {score} / {targetScore}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm">Target:</span>
          <span
            className="w-5 h-5 rounded-full inline-block border-2 border-white/30"
            style={{ background: targetColor }}
          />
        </div>
        <div className="text-lg font-bold" style={{ color: "#FF6B6B" }}>
          ❤️ {lives}
        </div>
      </div>

      <div className="w-full" style={{ maxWidth: CANVAS_W }}>
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          className="rounded-xl border-2 w-full h-auto block touch-none"
          style={{ borderColor: game.colors.primary, background: game.colors.background }}
        />
      </div>

      <p className="text-sm text-muted-foreground text-center">
        Drag finger / mouse • Arrow keys • Catch <span className="inline-block w-3 h-3 rounded-full align-middle" style={{ background: targetColor }} /> items
        • Avoid ⚠ hazards
      </p>
    </div>
  );
}
