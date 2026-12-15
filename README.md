# Haas China Trek 🐼🏮

A Duolingo-style Mandarin app for the Berkeley Haas MBA leisure trek to China
(Beijing · Shanghai · Chongqing · Chengdu · Zhangjiajie), March 2027.

- 22 units, 667 words & phrases, 24 role-play dialogues, 45 signs/characters
- Pinyin with tone colours (1 red · 2 orange · 3 green · 4 blue), neural audio (normal + slow)
- 8 exercise types: intro, EN→ZH, listen, tone picker, sentence tiles, speak (Chrome), sign recognition, role-play
- SM-2 spaced repetition per user, offline-first (IndexedDB) and synced to Supabase
- Group leaderboard (weekly XP, streaks, words), countdown, daily goal
- Survival kit (no login, offline): phrasebook, "show the driver" cards, menu decoder, app tips

Unofficial student project, not affiliated with UC Berkeley.

## Develop

```bash
npm install
npm run dev            # http://localhost:5173/china-trek/
npm test               # unit tests (Vitest)
npm run e2e            # Playwright (needs .env with SUPABASE_ACCESS_TOKEN for test setup/cleanup)
```

Content lives in `content-src/*.txt` (one line per item). Rebuild and validate:

```bash
python3 -m venv .venv && .venv/bin/pip install pypinyin edge-tts
npm run content        # validate + write src/content/unit-*.json
npm run audio          # (re)generate MP3s for new or changed lines
```

Database schema + Row Level Security: `supabase/schema.sql`.
Deploys to GitHub Pages on every push to `main`.
