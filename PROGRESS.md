# PROGRESS

Log of the overnight build. Times are local (PST).

- 2026-12-15 00:07 — Start. Read the plan. Tools: node 26, npm 11, gh (logged in), python 3.9. edge-tts and ffmpeg not installed yet.
- 00:07 — Supabase token OK. Ref in .env is wrong; used the ref of project 'china-trek' from the API (see D1).
- 00:07 — Stage 1 (research) started.
- 00:08 — Stage 1 done → research/RESEARCH.md. edge-tts 7.4.2 works (venv in .venv). Stage 2 (curriculum) started.
- 00:13 — Wrote 22 units of source content in content-src/*.txt. Next: build + validation script.
- 00:14 — Content build: 22 units, 667 items, 24 dialogues (126 lines). Validator: 0 errors, 10 warnings (all reviewed: correct readings). Audio generation started.
- 00:16 — Supabase: schema + RLS applied, group created, auth configured (auto-confirm, site URL).
- 00:17 — Audio: 1264 MP3 files generated (edge-tts, zh-CN-XiaoxiaoNeural; slow = -35%).
- 00:25 — App code written (8 exercise types, 7 screens). Icons made. First build.
- 00:26 — Unit tests: 39/39 pass. E2E tests written. Running E2E.
- 00:31 — E2E: 6/6 pass (signup→lesson→reload→2nd device→leaderboard, bad invite code, kit, RLS isolation, iPhone smoke). Stage 4 deploy started.
- 00:33 — Deployed: https://juanjo-muela-cascallana.github.io/china-trek/ (Actions green). E2E 6/6 pass against the live URL. Test account created via the real UI (1 lesson, synced). MORNING.md draft written. Stage 5 (polish) started.
- 00:36 — Polish: visual review on live (screenshots), synonym-aware distractors, full-width Chinese punctuation, 2nd proofreading pass (1 line fixed), Lighthouse perf 97 / a11y 100 / best-practices 100. Tests: 41 unit + 6 E2E pass.
- 00:38 — Live E2E 6/6 pass after the 2nd deploy. MORNING.md complete. ALL STAGES DONE. No blockers.
