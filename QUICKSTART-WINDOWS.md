# GamifyGate — Quick Start (Windows)

## 1. Install prerequisites
- Node.js 20+ (LTS recommended): https://nodejs.org/
- Bun (faster installs, matches lockfile): https://bun.sh/

## 2. Restore environment
```powershell
copy .env.example .env
notepad .env   # adjust DATABASE_URL if needed
```

## 3. Install dependencies
```powershell
bun install
# OR, if you prefer npm:
npm install
```

## 4. Push the database schema (first run only)
```powershell
npx prisma db push
```

## 5. Run the dev server
```powershell
bun run dev
# OR
npm run dev
```

Open http://localhost:3000 in your browser.

## 6. Production build (optional)
```powershell
bun run build
bun run start
```

## Notes
- If you see "module not found" errors after pulling updates, run `bun install` again.
- The `download/` folder contains the IBM Bob playbook (.docx) and screenshots.
- The `scripts/` folder contains generators for the playbook and integration guide.
