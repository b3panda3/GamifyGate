// ============================================================
// 3D Shape Catcher - Catch falling 3D shapes
// Move platform to catch geometric shapes
// ============================================================

"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Text, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { GameConfig, GameScore } from "@/lib/game-engine/types";

interface Catcher3DProps {
  game: GameConfig;
  levelIndex: number;
  onLevelComplete: (score: GameScore) => void;
  onGameOver: () => void;
}

interface Shape3D {
  id: number;
  position: THREE.Vector3;
  velocity: number;
  shapeType: "box" | "sphere" | "cone" | "torus";
  color: string;
  isTarget: boolean;
  caught: boolean;
}

function GameScene({
  game,
  levelIndex,
  onLevelComplete,
  onGameOver,
  paddleRef,
  shapes,
  setShapes,
  score,
  setScore,
  missedCount,
  setMissedCount,
  isPlaying,
  setIsPlaying,
  baseSpeed,
  targetScore,
}: {
  game: GameConfig;
  levelIndex: number;
  onLevelComplete: (score: GameScore) => void;
  onGameOver: () => void;
  paddleRef: React.MutableRefObject<number>;
  shapes: Shape3D[];
  setShapes: React.Dispatch<React.SetStateAction<Shape3D[]>>;
  score: number;
  setScore: React.Dispatch<React.SetStateAction<number>>;
  missedCount: number;
  setMissedCount: React.Dispatch<React.SetStateAction<number>>;
  isPlaying: boolean;
  setIsPlaying: React.Dispatch<React.SetStateAction<boolean>>;
  baseSpeed: number;
  targetScore: number;
}) {
  const shapesRef = useRef<Shape3D[]>([]);
  const spawnTimerRef = useRef(0);
  const nextIdRef = useRef(0);
  const colors = game.colors;

  const shapeColors = [colors.primary, colors.secondary, colors.accent, "#FFE66D", "#FF6B6B"];
  const shapeTypes: Shape3D["shapeType"][] = ["box", "sphere", "cone", "torus"];
  const targetShape = shapeTypes[Math.floor((game.seed + levelIndex) % shapeTypes.length)];

  useFrame((_, delta) => {
    if (!isPlaying) return;

    spawnTimerRef.current += delta;
    const spawnRate = Math.max(0.5, 1.5 - baseSpeed * 0.1);

    if (spawnTimerRef.current > spawnRate && shapesRef.current.length < 8) {
      spawnTimerRef.current = 0;
      const x = (Math.random() - 0.5) * 6;
      const z = (Math.random() - 0.5) * 4;
      const shapeType = shapeTypes[Math.floor(Math.random() * shapeTypes.length)];
      const color = shapeColors[Math.floor(Math.random() * shapeColors.length)];

      shapesRef.current.push({
        id: nextIdRef.current++,
        position: new THREE.Vector3(x, 12, z),
        velocity: baseSpeed * 0.5 + Math.random() * 0.5,
        shapeType,
        color,
        isTarget: shapeType === targetShape,
        caught: false,
      });
      setShapes([...shapesRef.current]);
    }

    // Update shapes
    const newShapes: Shape3D[] = [];
    let newMissed = missedCount;

    for (const shape of shapesRef.current) {
      if (shape.caught) continue;

      shape.position.y -= shape.velocity * delta;

      // Check catch
      if (shape.position.y < 0.5 && shape.position.y > -0.5) {
        if (Math.abs(shape.position.x - paddleRef.current) < 1.5 && Math.abs(shape.position.z) < 1.5) {
          shape.caught = true;
          const points = shape.isTarget ? 3 : 1;
          setScore((s) => s + points);
          if (score + points >= targetScore) {
            setIsPlaying(false);
            onLevelComplete({
              score: score + points,
              level: levelIndex + 1,
              completed: true,
              timeTaken: 0,
            });
          }
          continue;
        }
      }

      // Missed
      if (shape.position.y < -2) {
        newMissed++;
        continue;
      }

      newShapes.push(shape);
    }

    shapesRef.current = newShapes;
    setShapes([...newShapes]);

    if (newMissed > missedCount) {
      setMissedCount(newMissed);
      if (newMissed >= 8) {
        setIsPlaying(false);
        onGameOver();
      }
    }
  });

  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[5, 10, 5]} intensity={1} />
      <pointLight position={[0, 5, 0]} intensity={0.8} color={colors.accent} />

      {/* Platform */}
      <mesh position={[paddleRef.current, 0, 0]} rotation={[0, 0, 0]}>
        <boxGeometry args={[3, 0.2, 3]} />
        <meshStandardMaterial color={colors.primary} metalness={0.6} roughness={0.3} />
      </mesh>

      {/* Floor grid */}
      <gridHelper args={[12, 12, colors.secondary + "40", colors.secondary + "20"]} position={[0, -0.1, 0]} />

      {/* Shapes */}
      {shapes.map((shape) => {
        if (shape.caught) return null;
        const key = shape.id;
        return (
          <group key={key} position={shape.position.toArray()}>
            {shape.shapeType === "box" && (
              <mesh rotation={[Math.random(), Math.random(), 0]}>
                <boxGeometry args={[0.5, 0.5, 0.5]} />
                <meshStandardMaterial color={shape.color} metalness={0.4} roughness={0.4} />
              </mesh>
            )}
            {shape.shapeType === "sphere" && (
              <mesh>
                <sphereGeometry args={[0.3, 16, 16]} />
                <meshStandardMaterial color={shape.color} metalness={0.4} roughness={0.4} />
              </mesh>
            )}
            {shape.shapeType === "cone" && (
              <mesh rotation={[0, 0, Math.PI]}>
                <coneGeometry args={[0.3, 0.6, 8]} />
                <meshStandardMaterial color={shape.color} metalness={0.4} roughness={0.4} />
              </mesh>
            )}
            {shape.shapeType === "torus" && (
              <mesh rotation={[Math.PI / 4, 0, 0]}>
                <torusGeometry args={[0.25, 0.1, 8, 16]} />
                <meshStandardMaterial color={shape.color} metalness={0.4} roughness={0.4} />
              </mesh>
            )}
          </group>
        );
      })}

      {/* Camera */}
      <PaddleFollower paddleX={paddleRef} />
    </>
  );
}

function PaddleFollower({ paddleX }: { paddleX: React.MutableRefObject<number> }) {
  const { camera } = useThree();
  useFrame(() => {
    camera.position.lerp(new THREE.Vector3(paddleX.current * 0.5, 6, 10), 0.05);
    camera.lookAt(paddleX.current * 0.3, 2, 0);
  });
  return null;
}

export default function Catcher3D({ game, levelIndex, onLevelComplete, onGameOver }: Catcher3DProps) {
  const level = game.levels[levelIndex];
  const baseSpeed = (level?.speed || 2) * 0.8;
  const targetScore = level?.targetScore || 10;

  const paddleRef = useRef(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const [shapes, setShapes] = useState<Shape3D[]>([]);
  const [score, setScore] = useState(0);
  const [missedCount, setMissedCount] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const normalizedX = ((e.clientX - rect.left) / rect.width - 0.5) * 8;
      paddleRef.current = normalizedX;
    };
    const handleTouch = (e: TouchEvent) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const normalizedX = ((e.touches[0].clientX - rect.left) / rect.width - 0.5) * 8;
      paddleRef.current = normalizedX;
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("touchmove", handleTouch);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("touchmove", handleTouch);
    };
  }, []);

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <div className="flex justify-between w-full max-w-[600px]">
        <div className="text-lg font-bold" style={{ color: game.colors.accent }}>
          ⭐ Score: {score} / {targetScore}
        </div>
        <div className="text-sm text-muted-foreground">
          Missed: {missedCount} / 8
        </div>
      </div>

      <div
        ref={containerRef}
        className="w-full h-[400px] rounded-xl border-2 cursor-none"
        style={{ borderColor: game.colors.primary, background: game.colors.background }}
      >
        {isPlaying && (
          <Canvas camera={{ position: [0, 6, 10], fov: 60 }}>
            <GameScene
              game={game}
              levelIndex={levelIndex}
              onLevelComplete={onLevelComplete}
              onGameOver={onGameOver}
              paddleRef={paddleRef}
              shapes={shapes}
              setShapes={setShapes}
              score={score}
              setScore={setScore}
              missedCount={missedCount}
              setMissedCount={setMissedCount}
              isPlaying={isPlaying}
              setIsPlaying={setIsPlaying}
              baseSpeed={baseSpeed}
              targetScore={targetScore}
            />
          </Canvas>
        )}
      </div>

      <p className="text-sm text-muted-foreground">
        Move mouse to control the platform • Catch falling 3D shapes!
      </p>
    </div>
  );
}
