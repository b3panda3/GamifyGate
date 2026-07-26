// ============================================================
// Memory Match Game - Card matching with increasing grid sizes
// Flip cards to find all matching pairs
// ============================================================

"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { GameConfig, GameScore } from "@/lib/game-engine/types";
import { playPointsSound, playLevelCompleteSound, playGameOverSound } from "@/lib/audio-engine";

interface MemoryGameProps {
  game: GameConfig;
  levelIndex: number;
  onLevelComplete: (score: GameScore) => void;
  onGameOver: () => void;
}

interface Card {
  id: number;
  symbol: string;
  isFlipped: boolean;
  isMatched: boolean;
}

const SYMBOLS = ["🎯", "⭐", "🔥", "💎", "🎵", "🌈", "🚀", "⚡", "🌙", "🍀", "🎪", "🌸", "🏆", "🎲", "❤️", "🦋"];

function generateCards(pairs: number, seed: number): Card[] {
  let s = seed;
  const nextRand = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

  const symbols = SYMBOLS.slice(0, pairs);
  const cards: Card[] = [];

  symbols.forEach((symbol, i) => {
    cards.push({ id: i * 2, symbol, isFlipped: false, isMatched: false });
    cards.push({ id: i * 2 + 1, symbol, isFlipped: false, isMatched: false });
  });

  // Fisher-Yates shuffle
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }

  return cards;
}

export default function MemoryGame({ game, levelIndex, onLevelComplete, onGameOver }: MemoryGameProps) {
  const level = game.levels[levelIndex];
  const gridCols = Math.min(level?.gridSize || 4, 8);
  const totalPairs = Math.floor((gridCols * gridCols) / 2);
  const timeLimit = level?.timeLimit || 60;

  const [cards, setCards] = useState<Card[]>([]);
  const [flippedIds, setFlippedIds] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(timeLimit);
  const [canFlip, setCanFlip] = useState(true);
  const [isComplete, setIsComplete] = useState(false);
  // Fix: use ReturnType<typeof setInterval> instead of NodeJS.Timeout for browser compat
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef(Date.now());

  const initGame = useCallback(() => {
    const newCards = generateCards(totalPairs, game.seed + levelIndex * 2000);
    setCards(newCards);
    setFlippedIds([]);
    setMoves(0);
    setScore(0);
    setTimeLeft(timeLimit);
    setCanFlip(true);
    setIsComplete(false);
    startTimeRef.current = Date.now();
  }, [totalPairs, game.seed, levelIndex, timeLimit]);

  useEffect(() => {
    initGame();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [initGame]);

  // Timer
  useEffect(() => {
    timerRef.current = setInterval(() => {
      if (isComplete) return;
      const elapsed = (Date.now() - startTimeRef.current) / 1000;
      const remaining = Math.max(0, timeLimit - Math.floor(elapsed));
      setTimeLeft(remaining);
      if (remaining <= 0) {
        playGameOverSound();
        onGameOver();
      }
    }, 200);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [isComplete, timeLimit, onGameOver]);

  const handleCardClick = (cardId: number) => {
    if (!canFlip || isComplete) return;
    const card = cards.find((c) => c.id === cardId);
    if (!card || card.isFlipped || card.isMatched) return;

    const newCards = cards.map((c) => c.id === cardId ? { ...c, isFlipped: true } : c);
    setCards(newCards);

    const newFlipped = [...flippedIds, cardId];
    setFlippedIds(newFlipped);

    if (newFlipped.length === 2) {
      setMoves((m) => m + 1);
      setCanFlip(false);

      const [first, second] = newFlipped;
      const card1 = newCards.find((c) => c.id === first);
      const card2 = newCards.find((c) => c.id === second);

      if (card1 && card2 && card1.symbol === card2.symbol) {
        setTimeout(() => {
          setCards((prev) =>
            prev.map((c) =>
              c.id === first || c.id === second ? { ...c, isMatched: true } : c
            )
          );
          setFlippedIds([]);
          setCanFlip(true);
          setScore((s) => s + 100);
          playPointsSound();

          const allMatched = newCards.every(
            (c) => c.id === first || c.id === second || c.isMatched
          );
          if (allMatched) {
            const timeTaken = (Date.now() - startTimeRef.current) / 1000;
            setIsComplete(true);
            playLevelCompleteSound();
            onLevelComplete({
              score: score + 100 + Math.floor(timeLimit - timeTaken) * 5 - moves * 5,
              level: levelIndex + 1,
              completed: true,
              timeTaken,
            });
          }
        }, 300);
      } else {
        setTimeout(() => {
          setCards((prev) =>
            prev.map((c) =>
              c.id === first || c.id === second ? { ...c, isFlipped: false } : c
            )
          );
          setFlippedIds([]);
          setCanFlip(true);
        }, 800);
      }
    }
  };

  const MIN_CARD = 44;  // minimum tap target (WCAG 2.5.5)
  const MAX_CARD = 80;

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <div className="flex justify-between w-full max-w-[480px]">
        <div className="text-lg font-bold" style={{ color: game.colors.accent }}>
          ⭐ Score: {score}
        </div>
        <div className="text-sm text-muted-foreground">Moves: {moves}</div>
        <div className={`text-lg font-bold ${timeLeft < 15 ? "text-red-500 animate-pulse" : ""}`}
          style={{ color: timeLeft >= 15 ? game.colors.secondary : undefined }}>
          ⏱ {timeLeft}s
        </div>
      </div>

      <div className="w-full overflow-x-auto px-1">
        <div
          className="mx-auto p-3 rounded-xl"
          style={{
            display: "grid",
            gridTemplateColumns: `repeat(${gridCols}, minmax(${MIN_CARD}px, ${MAX_CARD}px))`,
            gap: 8,
            width: "fit-content",
            maxWidth: "100%",
            background: game.colors.background,
            border: `2px solid ${game.colors.primary}`,
          }}
        >
          {cards.map((card) => (
            <button
              key={card.id}
              onClick={() => handleCardClick(card.id)}
              disabled={!canFlip || card.isFlipped || card.isMatched}
              className="rounded-lg transition-all duration-300 flex items-center justify-center text-2xl select-none"
              style={{
                minWidth: MIN_CARD,
                minHeight: MIN_CARD,
                aspectRatio: "1 / 1",
                background: card.isFlipped || card.isMatched
                  ? game.colors.secondary
                  : game.colors.primary,
                transform: card.isFlipped || card.isMatched ? "rotateY(180deg)" : "rotateY(0deg)",
                opacity: card.isMatched ? 0.6 : 1,
                border: card.isMatched
                  ? `2px solid ${game.colors.accent}`
                  : `2px solid ${card.isFlipped ? game.colors.accent : game.colors.secondary}`,
                boxShadow: card.isFlipped && !card.isMatched
                  ? `0 0 15px ${game.colors.accent}40`
                  : "none",
                cursor: card.isFlipped || card.isMatched ? "default" : "pointer",
              }}
            >
              {(card.isFlipped || card.isMatched) && card.symbol}
              {!card.isFlipped && !card.isMatched && (
                <span className="text-lg" style={{ color: game.colors.foreground }}>?</span>
              )}
            </button>
          ))}
        </div>
      </div>

      <p className="text-sm text-muted-foreground">
        Tap cards to flip them • Find all matching pairs!
      </p>
    </div>
  );
}
