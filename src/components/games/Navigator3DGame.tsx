// ============================================================
// 3D Space Navigator - Navigate spaceship through 3D corridor
// Dodge obstacles and survive as long as possible
// ============================================================

"use client";

import React, { useRef, useState, useCallback, useEffect, useMemo } from "react";
import { Canvas, useFrame, useThree, extend } from "@react-three/fiber";
import { Sparkles, Stars, Effects } from "@react-three/drei";
import * as THREE from "three";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { GameConfig, GameScore } from "@/lib/game-engine/types";
import { playLevelCompleteSound, playGameOverSound } from "@/lib/audio-engine";

// Register UnrealBloomPass so <unrealBloomPass> JSX works inside <Effects>
extend({ UnrealBloomPass });

declare module "@react-three/fiber" {
  interface ThreeElements {
    unrealBloomPass: {
      args?: [THREE.Vector2, number, number, number];
      [key: string]: unknown;
    };
  }
}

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

// Exhaust plume — Sparkles + a point light anchored behind the ship mesh
function ExhaustPlume({
  shipRef,
  color,
}: {
  shipRef: React.RefObject<THREE.Mesh | null>;
  color: string;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  useFrame(() => {
    if (!groupRef.current || !shipRef.current) return;
    const pos = shipRef.current.position;
    groupRef.current.position.set(pos.x, pos.y, pos.z + 0.55);
    if (lightRef.current) {
      lightRef.current.intensity = 1.6 + Math.random() * 0.8;
    }
  });

  return (
    <group ref={groupRef}>
      <Sparkles
        count={28}
        scale={[0.6, 0.6, 1.2]}
        size={6}
        speed={2.0}
        color={color}
        opacity={0.9}
        noise={0.4}
      />
      <pointLight ref={lightRef} color={color} intensity={2.0} distance={3.5} decay={2} />
    </group>
  );
}

// Dual-layer Stars give depth parallax
function ParallaxStarfield() {
  const nearRef = useRef<THREE.Points>(null);
  const farRef = useRef<THREE.Points>(null);
  const nearBase = useRef(0);
  const farBase = useRef(0);

  useFrame((_, delta) => {
    nearBase.current += delta * 3.5;
    farBase.current += delta * 1.0;
    if (nearRef.current) nearRef.current.position.z = nearBase.current % 80;
    if (farRef.current) farRef.current.position.z = farBase.current % 80;
  });

  return (
    <>
      <Stars
        ref={nearRef as never}
        radius={30}
        depth={30}
        count={400}
        factor={2.5}
        saturation={0.2}
        fade
        speed={0}
      />
      <Stars
        ref={farRef as never}
        radius={60}
        depth={60}
        count={1400}
        factor={1.2}
        saturation={0}
        fade
        speed={0}
      />
    </>
  );
}

// Camera controller that applies screen-shake on hit
function CameraController({
  shipRef,
  shakeRef,
}: {
  shipRef: React.RefObject<THREE.Mesh | null>;
  shakeRef: React.MutableRefObject<number>;
}) {
  useFrame((state, delta) => {
    if (!shipRef.current) return;
    const ship = shipRef.current;

    shakeRef.current = Math.max(0, shakeRef.current - delta * 4);
    const shake = shakeRef.current;
    const sx = shake > 0 ? (Math.random() - 0.5) * shake * 0.4 : 0;
    const sy = shake > 0 ? (Math.random() - 0.5) * shake * 0.4 : 0;

    state.camera.position.set(sx, ship.position.y + 1 + sy, 4);
    state.camera.lookAt(ship.position.x * 0.3, ship.position.y, -20);
  });
  return null;
}

function NavBloom() {
  const { size } = useThree();
  return (
    <Effects disableGamma>
      <unrealBloomPass args={[new THREE.Vector2(size.width, size.height), 0.8, 0.4, 0.7]} />
    </Effects>
  );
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
  const distanceRef = useRef<number>(0);
  const spawnTimerRef = useRef(0);
  const nextIdRef = useRef(0);
  const startTimeRef = useRef(Date.now());
  const corridorRef = useRef<THREE.Group>(null);
  const shakeRef = useRef(0);
  const colors = game.colors;

  const corridorWalls = useMemo(() => {
    const walls: React.ReactElement[] = [];
    const wallColor = new THREE.Color(colors.primary).multiplyScalar(0.15);

    for (let i = -4; i < 40; i += 2) {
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

    const targetX = mouseRef.current.x * 3;
    const targetY = 1.5 + mouseRef.current.y * 2;
    shipRef.current.position.x = THREE.MathUtils.lerp(shipRef.current.position.x, targetX, 0.08);
    shipRef.current.position.y = THREE.MathUtils.lerp(shipRef.current.position.y, targetY, 0.08);

    shipRef.current.rotation.z = -mouseRef.current.x * 0.3;
    shipRef.current.rotation.x = mouseRef.current.y * 0.2;

    if (corridorRef.current) {
      corridorRef.current.position.z = -(distanceRef.current % 4);
    }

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

    const newObs: Obstacle[] = [];
    for (const obs of obstaclesRef.current) {
      obs.position.z += speed * delta;

      const dx = obs.position.x - shipRef.current.position.x;
      const dy = obs.position.y - shipRef.current.position.y;
      const dz = obs.position.z - shipRef.current.position.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

      if (dist < obs.size + 0.4) {
        const newShieldCount = shields - 1;
        setShields(newShieldCount);
        shakeRef.current = 1.0;
        if (newShieldCount <= 0) {
          playGameOverSound();
          onShieldDepleted();
        }
        continue;
      }

      if (obs.position.z > 5) continue;
      newObs.push(obs);
    }

    obstaclesRef.current = newObs;

    setScore(Math.floor(distanceRef.current / 2));

    const elapsed = (Date.now() - startTimeRef.current) / 1000;
    if (elapsed >= timeLimit) {
      setIsPlaying(false);
      playLevelCompleteSound();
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
      <fog attach="fog" args={[colors.background, 12, 38]} />

      <NavBloom />

      <ParallaxStarfield />

      <mesh ref={shipRef} position={[0, 1.5, 0]}>
        <coneGeometry args={[0.3, 0.8, 4]} />
        <meshStandardMaterial
          color={colors.secondary}
          metalness={0.8}
          roughness={0.2}
          emissive={colors.accent}
          emissiveIntensity={0.3}
        />
      </mesh>

      <ExhaustPlume shipRef={shipRef} color={colors.accent} />

      <group ref={corridorRef}>
        {corridorWalls}
      </group>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, -15]}>
        <planeGeometry args={[8, 80]} />
        <meshStandardMaterial
          color={colors.primary}
          transparent
          opacity={0.1}
        />
      </mesh>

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

      <CameraController shipRef={shipRef} shakeRef={shakeRef} />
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
          <Canvas camera={{ position: [0, 3, 4], fov: 75 }} gl={{ antialias: true }}>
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
