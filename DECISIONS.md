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
