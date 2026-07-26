import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// GET /api/leaderboard?gameType=maze  — returns top 10 per gameType (all games if omitted)
export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const gameType = searchParams.get("gameType") ?? undefined;

  try {
    const entries = await db.leaderboardEntry.findMany({
      where: gameType ? { gameType } : undefined,
      orderBy: { score: "desc" },
      take: 10,
    });

    return NextResponse.json(entries);
  } catch (error) {
    console.error("[Leaderboard GET]", error);
    // Database not initialised or unavailable — return empty list instead of 500
    // so the UI can still render the leaderboard tab gracefully.
    return NextResponse.json([], { status: 200 });
  }
}

// POST /api/leaderboard  — submit a score
// Body: { playerName, gameName, gameType, score }
export async function POST(req: NextRequest) {
  const body = await req.json();
  const { playerName, gameName, gameType, score } = body as {
    playerName: string;
    gameName: string;
    gameType: string;
    score: number;
  };

  if (!playerName || !gameName || !gameType || typeof score !== "number") {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  try {
    const entry = await db.leaderboardEntry.create({
      data: { playerName, gameName, gameType, score },
    });

    return NextResponse.json(entry, { status: 201 });
  } catch (error) {
    console.error("[Leaderboard POST]", error);
    // Fail silently on the client side — the game completion flow
    // should not break if the leaderboard DB is unavailable.
    return NextResponse.json(
      { error: "Could not save leaderboard entry" },
      { status: 200 }
    );
  }
}
