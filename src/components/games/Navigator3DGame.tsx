// ============================================================
// 3D Space Navigator - Navigate spaceship through 3D corridor
// Dodge obstacles and survive as long as possible
// ============================================================

"use client";

import { useRef, useState, useCallback, useEffect, useMemo } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { GameConfig, GameScore } from "@/lib/game-engine/types";

interface Navigator3DProps {
  game: GameConfig;
  levelIndex: number;
  onLevelComplete: (score: GameScore) => void;
  onGameOver: () => void;
}

interface Obstacle {
  id: number;
  position: THREE.Vector3;
  size: number;
  type: "pillar" | "wall" | "ring";
}

function NavScene({
  game,
  levelIndex,
  onLevelComplete,
  onGameOver,
  mouseRef,
  score,
  setScore,
  shields,
  setShields,
  isPlaying,
  setIsPlaying,
  baseSpeed,
  timeLimit,
  onShieldDepleted,
}: {
  game: GameConfig;
  levelIndex: number;
  onLevelComplete: (score: GameScore) => void;
  onGameOver: () => void;
  mouseRef: React.MutableRefObject<{ x: number; y: number }>;
  score: number;
  setScore: React.Dispatch<React.SetStateAction<number>>;
  shields: number;
  setShields: React.Dispatch<React.SetStateAction<number>>;
  isPlaying: boolean;
  setIsPlaying: React.Dispatch<React.SetStateAction<boolean>>;
  baseSpeed: number;
  timeLimit: number;
  onShieldDepleted: () => void;
}) {
  const shipRef = useRef<THREE.Mesh>(null);
  const obstaclesRef = useRef<Obstacle[]>([]);
  const distanceRef = useRef(0);
  const spawnTimerRef = useRef(0);
  const nextIdRef = useRef(0);
  const startTimeRef = useRef(Date.now());
  const corridorRef = useRef<THREE.Group>(null);
  const colors = game.colors;

  // Generate corridor walls
  const corridorWalls = useMemo(() => {
    const walls: JSX.Element[] = [];
    const wallColor = new THREE.Color(colors.primary).multiplyScalar(0.15);

    for (let i = -4; i < 40; i += 2) {
      // Side walls
      walls.push(
        <mesh key={`left-${i}`} position={[-4, 2, -i]}>
          <boxGeometry args={[0.2, 4, 2]} />
          <meshStandardMaterial color={wallColor} transparent opacity={0.3} />
        </mesh>,
        <mesh key={`right-${i}`} position={[4, 2, -i]}>
          <boxGeometry args={[0.2, 4, 2]} />
          <meshStandardMaterial color={wallColor} transparent opacity={0.3} />
        </mesh>
      );
    }
    return walls;
  }, [colors.primary]);

  useFrame((state, delta) => {
    if (!isPlaying || !shipRef.current) return;

    const speed = baseSpeed * 3;
    distanceRef.current += speed * delta;
    spawnTimerRef.current += delta;

    // Move ship with mouse
    const targetX = mouseRef.current.x * 3;
    const targetY = 1.5 + mouseRef.current.y * 2;
    shipRef.current.position.x = THREE.MathUtils.lerp(shipRef.current.position.x, targetX, 0.08);
    shipRef.current.position.y = THREE.MathUtils.lerp(shipRef.current.position.y, targetY, 0.08);

    // Rotate ship based on movement
    shipRef.current.rotation.z = -mouseRef.current.x * 0.3;
    shipRef.current.rotation.x = mouseRef.current.y * 0.2;

    // Move camera
    state.camera.position.set(0, shipRef.current.position.y + 1, 4);
    state.camera.lookAt(shipRef.current.position.x * 0.3, shipRef.current.position.y, -20);

    // Scroll corridor
    if (corridorRef.current) {
      corridorRef.current.position.z = -(distanceRef.current % 4);
    }

    // Spawn obstacles
    const spawnRate = Math.max(0.3, 1.2 - baseSpeed * 0.1);
    if (spawnTimerRef.current > spawnRate) {
      spawnTimerRef.current = 0;
      const x = (Math.random() - 0.5) * 6;
      const y = Math.random() * 3 + 0.5;
      const size = 0.5 + Math.random() * 1;
      const type: Obstacle["type"] = Math.random() < 0.5 ? "pillar" : (Math.random() < 0.5 ? "wall" : "ring");

      obstaclesRef.current.push({
        id: nextIdRef.current++,
        position: new THREE.Vector3(x, y, -30 - distanceRef.current % 40),
        size,
        type,
      });
    }

    // Update obstacles
    const newObs: Obstacle[] = [];
    for (const obs of obstaclesRef.current) {
      obs.position.z += speed * delta;

      // Check collision with ship
      const dx = obs.position.x - shipRef.current.position.x;
      const dy = obs.position.y - shipRef.current.position.y;
      const dz = obs.position.z - shipRef.current.position.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

      if (dist < obs.size + 0.4) {
        const newShieldCount = shields - 1;
        setShields(newShieldCount);
        if (newShieldCount <= 0) {
          onShieldDepleted();
        }
        continue; // Remove obstacle on hit
      }

      if (obs.position.z > 5) continue; // Remove passed obstacles
      newObs.push(obs);
    }

    obstaclesRef.current = newObs;

    // Update score (distance-based)
    setScore(Math.floor(distanceRef.current / 2));

    // Check time limit
    const elapsed = (Date.now() - startTimeRef.current) / 1000;
    if (elapsed >= timeLimit) {
      setIsPlaying(false);
      onLevelComplete({
        score: Math.floor(distanceRef.current / 2),
        level: levelIndex + 1,
        completed: true,
        timeTaken: elapsed,
      });
    }
  });

  return (
    <>
      <ambientLight intensity={0.3} />
      <directionalLight position={[0, 5, 5]} intensity={0.8} />
      <pointLight position={[0, 0, -5]} intensity={1} color={colors.accent} />
      <fog attach="fog" args={[colors.background, 10, 35]} />

      {/* Spaceship */}
      <mesh ref={shipRef} position={[0, 1.5, 0]}>
        <coneGeometry args={[0.3, 0.8, 4]} />
        <meshStandardMaterial color={colors.secondary} metalness={0.8} roughness={0.2} emissive={colors.accent} emissiveIntensity={0.3} />
      </mesh>

      {/* Engine glow */}
      <pointLight position={[0, 1.5, 0.5]} intensity={2} color={colors.accent} distance={3} />

      {/* Corridor */}
      <group ref={corridorRef}>
        {corridorWalls}
      </group>

      {/* Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, -15]}>
        <planeGeometry args={[8, 80]} />
        <meshStandardMaterial
          color={colors.primary}
          transparent
          opacity={0.1}
        />
      </mesh>

      {/* Obstacles */}
      {obstaclesRef.current.map((obs) => (
        <group key={obs.id} position={obs.position.toArray()}>
          {obs.type === "pillar" && (
            <mesh>
              <boxGeometry args={[obs.size, obs.size, obs.size]} />
              <meshStandardMaterial color="#FF4444" metalness={0.5} roughness={0.3} emissive="#FF0000" emissiveIntensity={0.3} />
            </mesh>
          )}
          {obs.type === "wall" && (
            <mesh>
              <boxGeometry args={[obs.size * 2, obs.size * 0.3, obs.size * 0.3]} />
              <meshStandardMaterial color="#FF8844" metalness={0.5} roughness={0.3} emissive="#FF4400" emissiveIntensity={0.2} />
            </mesh>
          )}
          {obs.type === "ring" && (
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[obs.size, 0.15, 8, 16]} />
              <meshStandardMaterial color="#FFAA44" metalness={0.5} roughness={0.3} emissive="#FF8800" emissiveIntensity={0.2} />
            </mesh>
          )}
        </group>
      ))}

      {/* Stars background */}
      {Array.from({ length: 50 }).map((_, i) => (
        <mesh key={`star-${i}`} position={[
          (Math.sin(i * 7.3) * 10),
          (Math.cos(i * 5.1) * 8) + 3,
          (Math.sin(i * 3.7) * 40) - 20
        ]}>
          <sphereGeometry args={[0.05, 4, 4]} />
          <meshBasicMaterial color="#FFFFFF" />
        </mesh>
      ))}
    </>
  );
}

export default function Navigator3D({ game, levelIndex, onLevelComplete, onGameOver }: Navigator3DProps) {
  const level = game.levels[levelIndex];
  const baseSpeed = (level?.speed || 2) * 0.8;
  const timeLimit = level?.timeLimit || 60;

  const mouseRef = useRef({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  const [score, setScore] = useState(0);
  const [shields, setShields] = useState(3);
  const [timeLeft, setTimeLeft] = useState(timeLimit);
  const [isPlaying, setIsPlaying] = useState(true);

  // Handle shields reaching zero via callback in NavScene
  const handleShieldDepleted = useCallback(() => {
    setIsPlaying(false);
    onGameOver();
  }, [onGameOver]);

  useEffect(() => {
    const handleMouse = (e: MouseEvent) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      mouseRef.current = {
        x: ((e.clientX - rect.left) / rect.width - 0.5) * 2,
        y: -((e.clientY - rect.top) / rect.height - 0.5) * 2,
      };
    };

    const handleTouch = (e: TouchEvent) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      mouseRef.current = {
        x: ((e.touches[0].clientX - rect.left) / rect.width - 0.5) * 2,
        y: -((e.touches[0].clientY - rect.top) / rect.height - 0.5) * 2,
      };
    };

    window.addEventListener("mousemove", handleMouse);
    window.addEventListener("touchmove", handleTouch);
    return () => {
      window.removeEventListener("mousemove", handleMouse);
      window.removeEventListener("touchmove", handleTouch);
    };
  }, []);

  // Timer
  useEffect(() => {
    const startTime = Date.now();
    const interval = setInterval(() => {
      if (!isPlaying) return;
      const elapsed = (Date.now() - startTime) / 1000;
      setTimeLeft(Math.max(0, timeLimit - Math.floor(elapsed)));
    }, 200);
    return () => clearInterval(interval);
  }, [isPlaying, timeLimit]);

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <div className="flex justify-between w-full max-w-[600px]">
        <div className="text-lg font-bold" style={{ color: game.colors.accent }}>
          🚀 Distance: {score}m
        </div>
        <div className={`text-lg font-bold ${timeLeft < 15 ? "text-red-500 animate-pulse" : ""}`}
          style={{ color: timeLeft >= 15 ? game.colors.secondary : undefined }}>
          ⏱ {timeLeft}s
        </div>
        <div className="text-lg font-bold" style={{ color: "#4ECDC4" }}>
          🛡 {shields}
        </div>
      </div>

      <div
        ref={containerRef}
        className="w-full h-[400px] rounded-xl border-2 cursor-none"
        style={{ borderColor: game.colors.primary, background: game.colors.background }}
      >
        {isPlaying && (
          <Canvas camera={{ position: [0, 3, 4], fov: 75 }}>
            <NavScene
              game={game}
              levelIndex={levelIndex}
              onLevelComplete={onLevelComplete}
              onGameOver={onGameOver}
              mouseRef={mouseRef}
              score={score}
              setScore={setScore}
              shields={shields}
              setShields={setShields}
              isPlaying={isPlaying}
              setIsPlaying={setIsPlaying}
              baseSpeed={baseSpeed}
              timeLimit={timeLimit}
              onShieldDepleted={handleShieldDepleted}
            />
          </Canvas>
        )}
      </div>

      <p className="text-sm text-muted-foreground">
        Move mouse to steer the spaceship • Survive for {timeLimit} seconds!
      </p>
    </div>
  );
}
