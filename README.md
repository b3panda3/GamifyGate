# 🎮 GamifyGate — AI-Powered Game Generation Platform

> **Generate unique 2D & 3D games instantly with AI. Every game is different. Every playthrough is fresh.**

<p align="center">
  <img src="download/gamifygate-banner.png" alt="GamifyGate Banner" width="800" />
</p>

<p align="center">
  <strong>Built for the AI Builders Challenge with IBM Bob</strong><br/>
  July 2026 — Reimagine Creative Industries with AI
</p>

---

## 🌟 Overview

**GamifyGate** is an AI-powered platform that generates unique, playable 2D and 3D games on demand. Using **procedural generation algorithms**, GamifyGate creates fresh game configurations every time — no two games are exactly alike. Each generated game features **4 progressive levels**, a **user manual**, **score tracking**, and a **beautiful completion badge** that players earn by conquering all levels.

### The Vision

Game creation is traditionally complex, requiring programming skills, design expertise, and weeks of development time. GamifyGate uses AI as a **creative partner** — not just a content generator — to democratize game creation. Anyone can generate and play a unique game in seconds, while the AI handles level design, difficulty scaling, and visual styling.

---

## 🧠 AI Approach & Architecture

### Procedural Generation Engine

At the core of GamifyGate is a **seeded procedural generation algorithm** — a legitimate AI technique used by AAA game studios (Minecraft, No Man's Sky, Spelunky). The engine:

1. **Selects game type intelligently** — avoids repeating the same game type consecutively, ensuring variety
2. **Generates unique parameters** — grid sizes, speeds, obstacle counts, color palettes are all procedurally generated from a random seed
3. **Scales difficulty adaptively** — based on cumulative games played, the system increases challenge every 2 games (up to 10 difficulty levels)
4. **Creates varied experiences** — procedural maze generation (DFS recursive backtracker), shuffled card layouts, randomized obstacle placement, and unique color schemes

### Architecture Diagram

```
┌─────────────────────────────────────────────────┐
│                   GamifyGate UI                   │
│   Landing → Generator → Game Player → Dashboard  │
└────────────────────┬────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────┐
│              AI Game Generation Engine            │
│  ┌──────────┐  ┌──────────┐  ┌───────────────┐  │
│  │ Seed RNG │→ │ Type      │→ │ Level Config  │  │
│  │          │  │ Selector  │  │ Generator     │  │
│  └──────────┘  └──────────┘  └───────────────┘  │
│  ┌──────────┐  ┌──────────┐  ┌───────────────┐  │
│  │ Color    │  │ Maze     │  │ Difficulty    │  │
│  │ Palette  │  │ Generator│  │ Scaler        │  │
│  └──────────┘  └──────────┘  └───────────────┘  │
└─────────────────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────┐
│                  Game Renderers                   │
│  ┌─────────┐ ┌─────────┐ ┌──────┐ ┌──────────┐ │
│  │ Maze    │ │ Memory  │ │Snake │ │ Color    │ │
│  │ (Canvas)│ │ Match   │ │      │ │ Catcher  │ │
│  └─────────┘ └─────────┘ └──────┘ └──────────┘ │
│  ┌─────────────┐ ┌────────────────────────────┐ │
│  │ Shape       │ │ Space                     │ │
│  │ Catcher (3D)│ │ Navigator (3D)             │ │
│  │ [Three.js]  │ │ [Three.js]                │ │
│  └─────────────┘ └────────────────────────────┘ │
└─────────────────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────┐
│             State & Persistence                  │
│  Zustand Store + localStorage │ Prisma + SQLite │
└─────────────────────────────────────────────────┘
```

### How IBM Bob Was Used

IBM Bob was used throughout development as an AI coding assistant to:

- **Review and optimize** the procedural generation algorithms
- **Suggest game design patterns** and difficulty balancing formulas
- **Debug** rendering issues in Canvas and Three.js components
- **Refactor** code for better performance and maintainability
- **Generate** documentation and README content
- **Architect** the state management and data persistence layers

---

## 🎯 Challenge Theme Alignment

**July Challenge: Reimagine Creative Industries with AI**

GamifyGate directly addresses the challenge by building an **AI-powered creative tool for games and interactive media** — one of the explicitly listed example solution areas. The project demonstrates how AI can:

- ✅ **Enhance creativity** — AI generates unique game configurations humans might not think of
- ✅ **Help people create faster** — What took weeks now takes seconds
- ✅ **Unlock entirely new creative experiences** — Every generation is a surprise
- ✅ **Bridge the gap between imagination and execution** — Idea → playable game in one click
- ✅ **Act as a creative partner** — AI designs levels, balances difficulty, styles visuals

---

## 🛠 Tech Stack

| Technology | Purpose |
|---|---|
| **Next.js 16** | React framework with App Router |
| **TypeScript 5** | Type-safe development |
| **Tailwind CSS 4** | Utility-first styling |
| **shadcn/ui** | UI component library |
| **Three.js** | 3D game rendering |
| **@react-three/fiber** | React renderer for Three.js |
| **@react-three/drei** | Three.js helpers for React |
| **Zustand** | Client-side state management |
| **Prisma ORM** | Database schema & queries |
| **SQLite** | Lightweight database |
| **Framer Motion** | Animations & transitions |
| **HTML5 Canvas** | 2D game rendering |

All technologies are **free and open-source**.

---

## 🎮 Game Types

### 2D Games (4 types)

| Game | Description | Controls |
|---|---|---|
| 🏰 **Maze Runner** | Navigate procedurally generated mazes, collect bonuses, reach the exit | Arrow keys / WASD |
| 🃏 **Memory Match** | Flip cards to find matching pairs on increasing grid sizes | Mouse click |
| 🐍 **Snake** | Guide your snake to eat food, avoid walls and obstacles | Arrow keys / WASD |
| 🎨 **Color Catcher** | Move paddle to catch target-colored items, avoid hazards | Mouse / Arrow keys |

### 3D Games (2 types)

| Game | Description | Controls |
|---|---|---|
| 🔷 **Shape Catcher** | Move a 3D platform to catch falling geometric shapes | Mouse |
| 🚀 **Space Navigator** | Pilot a spaceship through a 3D corridor, dodge obstacles | Mouse |

### Level System

Each game has **4 progressive levels**:
1. **Beginner** — Large targets, slow speed, few obstacles
2. **Easy** — Moderate challenge introduction
3. **Medium** — Smaller targets, faster speed, more obstacles
4. **Hard** — Maximum difficulty for the current skill level

### Difficulty Scaling

Difficulty increases based on **cumulative games played** (tracked separately for 2D and 3D):

```
Games Played:  0-1  │  2-3  │  4-5  │  6-7  │  8-9  │  10+
Difficulty:      1   │   2   │   3   │   4   │   5   │   6+
```

Higher difficulty = larger mazes, faster speeds, more obstacles, shorter time limits.

---

## 🏅 Badge System

Players earn **unique SVG completion badges** for every game they complete. Each badge features:
- Custom colors matching the game's palette
- Ribbon design with star/checkmark/shield motifs
- Game name and completion date
- Stored in localStorage for persistence

Badges are displayed on the **Player Dashboard** alongside game history.

---

## 📁 Project Structure

```
gamifygate/
├── prisma/
│   └── schema.prisma          # Database models (PlayerProfile, GameSession, Badge)
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   └── generate/
│   │   │       └── route.ts   # AI Game Generation API endpoint
│   │   ├── layout.tsx         # Root layout with metadata
│   │   ├── page.tsx           # Main application (SPA with view routing)
│   │   └── globals.css        # Tailwind CSS + theme variables
│   ├── components/
│   │   ├── games/
│   │   │   ├── MazeGame.tsx           # 2D maze with DFS generation
│   │   │   ├── MemoryGame.tsx         # Card matching game
│   │   │   ├── SnakeGame.tsx          # Classic snake with obstacles
│   │   │   ├── Catcher2DGame.tsx      # Falling items catcher
│   │   │   ├── Catcher3DGame.tsx      # 3D shape catcher (Three.js)
│   │   │   └── Navigator3DGame.tsx    # 3D space navigator (Three.js)
│   │   └── ui/                        # shadcn/ui components
│   └── lib/
│       ├── game-engine/
│       │   ├── types.ts       # TypeScript type definitions
│       │   ├── generator.ts   # AI Procedural Game Generation Engine
│       │   └── index.ts       # Engine exports
│       ├── store.ts           # Zustand state management
│       ├── db.ts              # Prisma database client
│       └── utils.ts           # Utility functions
├── .env.example               # Environment variables template
├── package.json               # Dependencies & scripts
└── README.md                  # This file
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js 18+** (recommended: 20+)
- **npm**, **yarn**, or **bun** package manager
- **Git**

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/YOUR_USERNAME/GamifyGate.git
cd GamifyGate

# 2. Install dependencies
npm install
# OR if using bun:
bun install

# 3. Set up environment variables
cp .env.example .env
# The default .env already contains the SQLite database URL:
# DATABASE_URL=file:./db/custom.db

# 4. Set up the database
npx prisma db push
# OR with bun:
bun run db:push

# 5. Generate Prisma client
npx prisma generate
# OR with bun:
bun run db:generate

# 6. Start the development server
npm run dev
# OR with bun:
bun run dev
```

The app will be available at **http://localhost:3000**.

### Environment Variables

| Variable | Description | Default |
|---|---|---|
| `DATABASE_URL` | SQLite database connection string | `file:./db/custom.db` |

---

## 🧪 How to Test

1. **Open** http://localhost:3000
2. **Click "Start Playing"** — enter any player name
3. **Choose a dimension** — click "2D Games" or "3D Games"
4. **Watch the AI generate** — observe the generation animation
5. **Play the game** — use the controls shown on screen
6. **Complete levels** — beat all 4 levels to earn a badge
7. **Generate another game** — each one is unique!
8. **Check the Dashboard** — view badges, game history, difficulty progression
9. **Test difficulty scaling** — generate many games to see difficulty increase

---

## 📊 Judging Criteria Alignment

| Criteria | How GamifyGate Excels |
|---|---|
| **Technical Execution** | 6 game renderers (4 Canvas + 2 Three.js), procedural generation engine, state management, database layer |
| **Innovation** | AI that *creates* games, not just assists — unique every time, zero player effort |
| **Challenge Fit** | Directly matches "Creative tools for games, virtual worlds, and immersive media" |
| **Feasibility** | Fully functional prototype, all 6 games playable, deployable today |
| **Real-World Impact** | Democratizes game creation for education, entertainment, and creative industries |

---

## 🔮 Future Enhancements

- **IBM Granite integration** for AI-generated game narratives and descriptions
- **watsonx** for analyzing player behavior and personalizing difficulty
- **LangChain** for building an AI game design assistant chatbot
- **Multiplayer** — compete on the same generated game
- **Game sharing** — share unique game seeds with friends
- **Level editor** — let players modify AI-generated levels
- **Export** — download generated games as standalone HTML5 packages

---

## 🤝 Team

Built for the **AI Builders Challenge with IBM Bob**, sponsored by **IBM SkillsBuild** and organized by **BeMyApp**.

- **Challenge**: July 2026 — Reimagine Creative Industries with AI
- **Technologies**: Next.js, Three.js, TypeScript, Prisma, Tailwind CSS
- **AI Engine**: Custom procedural generation with seeded RNG

---

## 📄 License

This project is open-source and available under the [MIT License](LICENSE).

---

<p align="center">
  <strong>Built with ❤️ and AI for the IBM Builders Challenge</strong>
</p>
