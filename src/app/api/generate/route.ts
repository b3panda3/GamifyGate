// ============================================================
// GamifyGate API - AI Game Generation Endpoint
// Generates unique game configurations using the AI engine
// Built for the AI Builders Challenge with IBM Bob
// ============================================================

import { NextRequest, NextResponse } from "next/server";
import { generateGame } from "@/lib/game-engine/generator";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { dimension, gamesPlayed, playerName, previousGameType } = body;

    if (!dimension || !playerName) {
      return NextResponse.json(
        { error: "Missing required fields: dimension, playerName" },
        { status: 400 }
      );
    }

    if (dimension !== "2d" && dimension !== "3d") {
      return NextResponse.json(
        { error: "Dimension must be '2d' or '3d'" },
        { status: 400 }
      );
    }

    // AI Game Generation
    const game = generateGame(
      dimension,
      gamesPlayed || 0,
      playerName,
      previousGameType
    );

    return NextResponse.json({
      success: true,
      game,
      aiMetadata: {
        engine: "GamifyGate AI Procedural Engine v1.0",
        algorithm: "Seeded Procedural Generation + Adaptive Difficulty",
        generationTime: new Date().toISOString(),
        seed: game.seed,
        difficulty: game.difficulty,
        note: "This game was uniquely generated using AI-powered procedural generation. No two games are exactly alike.",
      },
    });
  } catch (error) {
    console.error("Game generation error:", error);
    return NextResponse.json(
      { error: "Failed to generate game" },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    name: "GamifyGate AI Game Generation API",
    version: "1.0.0",
    description: "AI-powered procedural game generation engine for the AI Builders Challenge with IBM Bob",
    endpoints: {
      POST: "/api/generate - Generate a new game",
    },
    challenge: "IBM SkillsBuild AI Builders Challenge - July 2026",
    theme: "Reimagine Creative Industries with AI",
  });
}
