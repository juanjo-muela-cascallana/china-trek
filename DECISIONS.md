# DECISIONS

Defaults chosen during the overnight build (no human input).

## Setup
- D1. The `SUPABASE_PROJECT_REF` value in `.env` did not match any project (the API rejected it with 403). The account has exactly one project, named `china-trek` (ref `dcokgnljkrngpezeffxe`, us-west-2). The build uses that ref. The `.env` file is not changed.

## Backend (Supabase)
- D2. The Supabase **anon** key is committed in `src/lib/config.ts`. It is public by design (it ships in every browser bundle). Row Level Security protects the data. The Management API token and the service_role key are never committed.
- D3. Strangers can create an auth account (Supabase can not block that without an Edge Function), but without a valid invite code `join_group()` refuses them, and RLS shows them nothing. `profiles` has no direct INSERT and `group_id` can not be updated directly: the only way in is `join_group(code, name, avatar)`.
- D4. "Total words learned" on the leaderboard comes from the sum of `daily_activity.items_learned`, so friends never read each other's `item_progress` rows.
- D5. A `reports` table (insert-only for users) stores "report a mistake" messages from the app.
- D6. Invite code is random (`PANDA-xxxxx`), case-insensitive, and only written in MORNING.md (not in the repo).
- D7. Auth: email + password, `mailer_autoconfirm = true`, minimum password length 6, site URL = GitHub Pages URL.

## Content
- D8. Unit order follows the plan's suggested list exactly (22 units). For the route map, units are grouped by city: Beijing 1–5, Shanghai 6–10, Chongqing 11–13, Chengdu 14–17, Zhangjiajie 18–22. The city is only a theme; every unit is useful everywhere.
- D9. 667 items (avg. 30 per unit), 24 role-play dialogues (unit 22 has 3), 45 sign items (40 single characters + 5 common sign words).
- D10. Pinyin marks the tone changes of 一 and 不 (yí gè, bú shì), as most learner material does. Third-tone sandhi is not marked (nǐ hǎo), but a tip explains it.
- D11. Mainland Putonghua and Simplified characters. Beijing erhua (一点儿, 这儿) and Sichuanese (巴适, 要得) appear only in a few items, with tips.
- D12. Accuracy check: `scripts/build_content.py` compares every syllable with the pypinyin dictionary. Result: 0 errors, 10 warnings; all 10 were reviewed by hand and are correct readings (肚子 dùzi, 多长 cháng, 一 as yāo in phone numbers, 要得 yàodé, etc.). A second manual proofreading pass fixed one unnatural line (红汤要几辣 → 红汤要什么辣度).
- D13. Chinese text uses full-width punctuation (，！？); pinyin uses ASCII punctuation.
- D14. Audio: edge-tts `zh-CN-XiaoxiaoNeural`, normal speed for all items, plus a slow version (−35%) for phrases and dialogue lines. 1,280 MP3s, 18 MB. The app falls back to the Web Speech API when a file can not play.
- D15. Near-synonyms (谢谢/非常感谢, 不客气/没事/没关系, 厕所/洗手间 …) are never offered as "wrong" options for each other (`SYNONYM_GROUPS` in `src/lib/lesson.ts`).

## Learning design
- D16. SRS = SM-2 style (ease, interval, due date), not FSRS: FSRS needs review history to help, and the horizon is only ~3 months. Steps: 1 day, 3 days, then interval × ease; wrong → due in 10 min, ease −0.2. Interval cap 30 days, so all items stay fresh for 20 March.
- D17. A lesson = 5 new items (6 in the signs unit) + up to 4 due reviews + 1 role-play line ≈ 12–15 cards, ~5 minutes. A wrong answer comes back once at the end of the lesson.
- D18. Brand-new items are tested first with recognition (EN→ZH, listen, sometimes tones). Sentence tiles and speaking appear only for items already answered correctly once. At most one speaking card per lesson.
- D19. XP: intro +1, correct answer +2 (+1 on the retry), lesson complete +5. Default daily goal 60 XP (≈ 2–3 lessons ≈ 15 min). Choices: 30/60/90/120.
- D20. All units are open (no locks). "Continue" opens the first unit with unlearned items. Reason: friends may want hotpot or emergency phrases early.
- D21. Speaking exercise: lenient match (≥60 % of characters, best of 5 alternatives, 3 tries). It shows only where `SpeechRecognition` exists (Chrome/Android/desktop); otherwise it never appears. There is always a "Can't speak now – skip" button, which does not cost XP or SRS.
- D22. Streak = consecutive local days with XP > 0; today may still be empty. Weekly leaderboard resets on Monday (device time zone).

## App / sync
- D23. Hash routing (`#/home`, `#/lesson/u01` …) so GitHub Pages needs no server rewrites; `404.html` is a copy of `index.html` as a fallback.
- D24. Offline-first: progress is written to IndexedDB first (localStorage fallback), then pushed to Supabase 1.5 s after a change, after each lesson, on reconnect and when the app becomes visible. Merge: per item the newest `last_seen` wins; per day each counter takes the max (so two devices on the same day may undercount a little, never overcount).
- D25. "Reset word progress" deletes item progress (local + cloud) but keeps XP/streak history.
- D26. PWA: the app shell is precached. Audio is cached on first play (CacheFirst). The survival kit pre-caches its own audio when opened; Profile has a "Download audio" button (≈18 MB) for full offline use.
- D27. The survival kit works without login. The hotel-address card is stored only on the device (localStorage).
- D28. "Report a mistake" (🚩 in lessons) uses a simple browser prompt and writes to the `reports` table. Read reports in the Supabase dashboard (Table editor → reports).
- D29. No official Haas/Berkeley logo; text wordmark only, plus an "unofficial student project" note in Profile.
- D30. E2E tests use throw-away accounts `e2e-…@china-trek.dev`, deleted after each run by the global teardown (needs the Management API token, so E2E runs only locally, not in CI). CI runs the unit tests before each deploy.
