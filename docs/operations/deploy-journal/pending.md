<!-- WHEN_TO_READ: You are about to deploy, or you need to know what is queued but NOT yet on production. Holds the ACTIVE backlog: every PENDING deploy block with its verification commands, rollback, demo-mode impact and iOS impact. Grep for the feature name. -->
<!-- SOURCE: deploy.md (lines 1-3260) — migrated 2026-09-01 -->

# Active deploy backlog (PENDING + recently shipped, newest first)

**These blocks are the queue.** A block marked `**PENDING`  has NOT shipped yet.

Index of every entry: [INDEX.md](./INDEX.md). Order is preserved from the original file (newest first).

Demo-only catch-up: [2026-10-29-demo.md](./2026-10-29-demo.md). Current main is on demo, with Profiler cards enabled; this does not mark pending production work as deployed.

---

## **Deployed 2026-12-01 (was PENDING; production file-scoped `9f0419c1`, see [2026-12-01-human-voice.md](./2026-12-01-human-voice.md))** — human voice: a hello is a hello, chips are the norm, one bubble rhythm on both surfaces (2026-11-30)

Commit: `9e61672`. Decision: `docs/architecture/decisions/2026-11-30-agent-bubbles.md` → «Human voice». Founder approval: chat 2026-11-28 («Да, всё»). Production deploy approved in chat 2026-12-01 («задеплой 9f0419c»).
Files: `packages/shared/src/agent-concept.ts` (rules 6–9, night clock line), `packages/shared/src/agent-greeting.ts` (new: `isGreetingTurn`, `SIGNOFF_PHRASES`, `hasSignoff`), `packages/shared/src/reply-rhythm.ts` (new: `REPLY_RHYTHM`), `packages/shared/src/suggested-replies.ts` (exit night-only, ignored pause, 4 s / 5 s, `maxClarify`), `packages/shared/src/types.ts` (`agentRepliesSinceShown`), `apps/bot/src/services/prompt-builder.ts` (persona: «Human voice» + 1/2/3 rhythm; baseline fixture re-recorded), `apps/bot/src/services/chat-agent.ts` (`CHAT_ADDENDUM`, `finishReply` → `shapeReply`), `apps/bot/src/services/menu-agent.ts` (`shapeReply` before storing; `splitReplyIntoBubbles` → `rebubble`), `apps/bot/src/handlers/menu/router.ts` (0.6–1.5 s pauses, last bubble waits ≤ 2.5 s for chips), `apps/bot/src/services/reply-bubbles.ts` (`shapeReply`, `dropSignoff`, `mergeShortReply`, URL guard), `apps/bot/src/services/suggested-replies.ts` (prompt, gate, set shape, `skip`), `apps/bot/src/services/pulse/*` (two metrics), `openapi/gennety-v1.yaml` (wait 3 → 5 s, prose only), `apps/bot/evals/chat-agent.eval.ts` (five scenes).
No schema, no migration, no new env, no dependency. Prompt cache: the persona and concept text change once, so the first calls after the restart re-read the fixed prompt at full price.
Demo mode: identical (same rules, same post-processor, chips more frequent, night exit by the visitor's clock).
iOS: no contract change. `GET /v1/chat/messages/{id}/replies` may now hold up to 5 s (was 3) — fine unless the client's own request timeout for it is shorter (not checked: the iOS repo was not reachable). Replies without chips now carry a `suggested_replies` attachment with empty `items` and `skip`; the API never serialises it.

Before deploy (needs a model key):

```bash
pnpm --filter @gennety/bot eval:chat
cd apps/bot && pnpm exec tsx scripts/bubbles-eval.ts --out=tmp/bubbles.json
```

After deploy:

```bash
pm2 logs gennety-bot --lines 500 --nostream | grep "\[bubbles\]"            # count=1/2/3 mix, greeting_signoff_dropped
pm2 logs gennety-bot --lines 500 --nostream | grep "\[replies\]"            # shown=… vs skip reason=…
```

Live check: «привет» in Telegram and in the app (day and after midnight) — no goodbye, one thread and a question; «я спать» — one line, no chips; a dating question — two bubbles with chips; Pulse «Почему без подсказок» and «Пузыри в ответе» fill from the next rollup.

**Rollback:** revert the commit, sync, restart. `AGENT_CONCEPT_ENABLED=false` removes only the concept block, not the persona or the post-processor.

---

## **Deployed 2026-11-30 (was PENDING; production file-scoped `834423f9`, see [2026-11-30-agent-bubbles.md](./2026-11-30-agent-bubbles.md))** — the app chat agent texts in a few short bubbles (2026-11-30)

Decision: `docs/architecture/decisions/2026-11-30-agent-bubbles.md`.
Files: `apps/bot/src/services/chat-agent.ts` («How replies look here», `finishReply` → `rebubble`), `apps/bot/src/services/reply-bubbles.ts` (+ test), `apps/bot/src/services/prompt-builder.ts` (`personaFor("app")` drops «default to TWO»), `apps/bot/scripts/bubbles-eval.ts`.
No schema, no migration, no env, no dependency. Telegram unchanged. iOS: no contract change; replies simply carry more blank-line breaks.
Eval: substantive turns 1.92 → 2.67 bubbles, single-bubble 13 % → 0 %.

```bash
cd apps/bot && pnpm exec tsx scripts/bubbles-eval.ts --out=tmp/bubbles.json
```

**Rollback:** revert the commit, sync, restart.

---

## **Deployed 2026-11-28 (was PENDING; production `159b1068`, see [2026-11-28-chat-web-search-tokens.md](./2026-11-28-chat-web-search-tokens.md))** — `search_web` spends about half the tokens (2026-11-28)

Decision: `docs/architecture/decisions/2026-11-28-chat-web-search.md` → «Token economy».
Files: `apps/bot/src/services/chat-web-search.ts` (one look-up, low reasoning, word-set cache key `chat-web:v2`, «not found» kept 30 min, `repeated` result, «search narrower» instruction), `chat-agent.ts` (a same-turn repeat reuses the first result), `packages/shared/src/web-search.ts` (`MAX_OUTPUT_TOKENS` 800, `NOT_FOUND_CACHE_MS`).
No schema, no migration, no env, no dependency. Old `chat-web:v1` cache rows simply expire (3 h).
Cost: six fixed Kyiv queries, 113k → 59k tokens (−48 %), 8.0 → 5.3 s on average.
Demo mode: same code. iOS: no contract change.

```bash
pm2 logs gennety-bot --lines 300 --nostream | grep "\[web-search\] tokens"
# → in≈9k per search, searches=1
```

**Rollback:** revert the commit, sync, restart.

---

## **Deployed 2026-11-28 (was PENDING; production full main `6f469192`, see [2026-11-28-chat-web-search.md](./2026-11-28-chat-web-search.md))** — the app chat agent searches the web itself: `search_web` (2026-11-28)

Decision: `docs/architecture/decisions/2026-11-28-chat-web-search.md`.
Files: `apps/bot/src/services/chat-web-search.ts` (new), `chat-agent.ts` (tool, dispatch, «Looking things up» rules), `chat-activity.ts` (`search_web` → `web`), `config.ts` (`CHAT_WEB_SEARCH_ENABLED`), `packages/shared/src/web-search.ts` (new) + `index.ts` export.
No schema, no migration, no new dependency, no new provider: the existing OpenAI key and `WISHLIST_SEARCH_MODEL`. Cache rows reuse `WebLookupCache` (kind `chat_web`).
Env: none needed. `CHAT_WEB_SEARCH_ENABLED=false` turns it off without a deploy of code.
Cost: one search is ~14k tokens on the person's budget (local smoke 2026-11-28: 11–12 s, real MAKEUP Black Friday pages cited). 8 per person per day, 2 per turn.
Demo mode: same code; demo accounts get real searches within the same limits. iOS: no contract change, `web` is a known step key; the matching iOS build lets voice record while the agent thinks.

```bash
# after deploy: in the app chat ask «какие скидки на Чёрную пятницу в MAKEUP в Киеве?»
pm2 logs gennety-bot --lines 300 --nostream | grep -E "\[web-search\]|\[chat\] search_web"
# → one "[web-search] tokens in=… searches=N" line per search; the reply names the offer with a makeup.com.ua link
```

**Rollback:** set `CHAT_WEB_SEARCH_ENABLED=false` and restart, or revert, sync, restart.

---

## **Deployed 2026-11-28 (was PENDING; production file-scoped `a849fa09`, see [2026-11-28-prompt-cache-part3.md](./2026-11-28-prompt-cache-part3.md))** — usage of Responses API calls read correctly (2026-11-28, `108ea1ec`)

Decision: `docs/architecture/decisions/2026-11-26-token-budget-cached-weight.md`, «Part 3, checked on production».
`token-usage.ts` only: `usageOf` reads `input_tokens` / `output_tokens` / `input_tokens_details.cached_tokens` as well.
Effect: a web-search lookup (wishlist, event check) logs real numbers, and its cached part counts at a tenth.
No schema, no env, no dependency. Demo mode and iOS: none.
Ship file-scoped on top of `8e7d0450` while `b79cf24f` waits for its own «да».

```bash
pm2 logs gennety-bot --lines 300 --nostream | grep "\[llm-usage\]" | grep -v "prompt=0 "
```

**Rollback:** revert, sync, restart.

---

## **Deployed 2026-11-28 (was PENDING; production file-scoped `8e7d0450`, see [2026-11-28-prompt-cache-part3.md](./2026-11-28-prompt-cache-part3.md))** — prompt cache, part 3: live part out of the cached block, fixed 30-row window, Telegram live part split (2026-11-28)

Decision: `docs/architecture/decisions/2026-11-26-token-budget-cached-weight.md`, part 3.
Code only: no schema, no migration, no env, no dependency. Demo mode: same code.
iOS: none.

```bash
# after deploy: a NEW app chat, three messages; and two Telegram agent messages
pm2 logs gennety-bot --lines 300 --nostream | grep -E "\[llm-usage\]|\[chat\] turn usage"
# → app: turn 1 cached=0, turns 2+ cached ≈ the rules+tools block (most of prompt)
# → Telegram: from the second message on, cached > 0
```

**Rollback:** revert the commit, sync, restart.

---

## **Deployed 2026-11-26 (was PENDING; production `83f8376e`, see [2026-11-26-token-budget.md](./2026-11-26-token-budget.md))** — token budget: cached tokens at a tenth + usage log + cache-friendly request (2026-11-26)

Decision: `docs/architecture/decisions/2026-11-26-token-budget-cached-weight.md`.
Code only: no schema, no migration, no required env. Optional env:
`LLM_CACHED_TOKEN_WEIGHT` (default `0.1`), `LLM_USAGE_LOG` (default on),
`LLM_PROMPT_CACHE_KEY` (default on; a 400 naming it switches it off by itself).
Part 2 (same block): app chat request laid out rules → history → live data,
history window 30–39 rows, Telegram rules-first. Watch after deploy: no
`prompt_cache_key refused` warning, and `cached` close to `prompt` from the
second message of a chat on.
Demo mode: same code and defaults, no flow change. iOS: none (same 429 body).

```bash
# after deploy + one app chat message:
pm2 logs gennety-bot --lines 200 --nostream | grep -E "\[llm-usage\]|\[chat\] turn usage"
# → counted far below prompt when cached is high; calls=1–2 for a plain turn
```

**Rollback:** `LLM_CACHED_TOKEN_WEIGHT=1` + `pm2 restart gennety-bot --update-env`
restores the old count; `LLM_PROMPT_CACHE_KEY=false` drops the key; the layout
goes back only by reverting its commit.

---

# Gennety Dating Deploy

**Deployed 2026-11-26 (was PENDING; production `ca1e08a6`, see [2026-11-26-agent-concept-phase4.md](./2026-11-26-agent-concept-phase4.md)) 2026-11-26 — agent concept phase 4: the proactive senders**

1. Code: decision [2026-11-26-agent-concept-phase4](../../architecture/decisions/2026-11-26-agent-concept-phase4.md),
   spec `docs/product/domains/agent-concept.md` phase 4. Items, one commit each on `main`:
   - item 1 — Profiler: 14-day Telegram pause after two ignored batches, «не спрашивай больше» off switch, Settings
     toggle, `GET/PATCH /v1/me/notifications`.
   - item 2 — onboarding re-engagement: five touches per account for life, brief «name the one step left»; no schema.
   - item 3 — the expired-match notice no longer carries the Rematch offer; no schema.
   - item 4 — campus drop and the T+24h feedback prompt wait out quiet hours (23:00–09:00 Kyiv); no schema.
   - item 5 — one announcement push per person per week; the inbox row is still written; no schema.
   - item 6 — «только мои свидания» per-type mute: `users.notify_only_dates`, every non-date proactive sender skips a
     muted person, Settings toggle, `onlyMyDates` on `/v1/me/notifications`.
   - item 8 — Telegram memory wiring moved into `services/telegram-memory-turn.ts` (no behaviour change; still behind
     `AGENT_MEMORY_ENABLED` / `AGENT_MEMORY_USER_IDS`). Items 7 (banner kept) and 9 (advisor phase 4 waits) change no code.
2. Ship: migrations FIRST, in order (all additive, the new code reads the columns):
   - `20261126100000_profiler_pause_off_switch` — three columns on `profiles` (schema approved by the founder
     2026-11-30, after the fact: it was applied on production with this deploy on 2026-11-26).
   - `20261126120000_notify_only_dates` — one boolean on `users`.
   Then `db:generate`, the shared + bot build and restart. No new env, no flag: the changes are live with the deploy.
3. Demo mode: the same behaviour, no branch; demo state goes with the demo reset.
4. iOS: nothing breaks for old builds. The settings toggles need `GET/PATCH /v1/me/notifications` (see
   `openapi/gennety-v1.yaml`).
5. Verify: `PATCH /v1/me/notifications {"profilerQuestions":false}` → 200 `{ "profilerQuestions": false, ... }`, then
   `GET /v1/me/profiler` → `{}`; `PATCH {"onlyMyDates":true}` → `"onlyMyDates": true`; in Telegram ⚙️ Settings shows
   «💬 Вопросы о тебе: выкл» and «🔕 Только мои свидания: вкл»; the `[profiler]` cron line
   keeps logging.
6. Rollback: revert the commits and restart. The columns may stay (unread by the old code; defaults harmless). To drop
   them: `ALTER TABLE profiles DROP COLUMN profiler_ignored_streak, DROP COLUMN profiler_paused_until, DROP COLUMN
   profiler_opted_out_at;` and `ALTER TABLE users DROP COLUMN notify_only_dates;` — this loses who switched the Profiler
   off and who muted everything but their dates.

**Deployed 2026-11-24 (was PENDING; production `75c13ccd`, founder preview, see [2026-11-24-agent-reactions.md](./2026-11-24-agent-reactions.md))** 2026-11-24 — emoji reactions in the agent chat, step 1 — main `c013c8b4`

1. Code: `packages/shared/src/agent-reactions.ts`, `apps/bot/src/services/chat-reactions.ts`, `chat-agent.ts` (`react` tool
   behind a server guard), `feature-preview.ts`, `public/routes/chat.ts`, Prisma schema. Decision
   [2026-11-24-agent-reactions](../../architecture/decisions/2026-11-24-agent-reactions.md), spec
   `docs/product/domains/agent-reactions.md`.
2. Ship: migration `20261124120000_chat_message_reactions` FIRST (three nullable columns on `messages`; the history read
   names them), `db:generate`, bot build and restart. Env: `AGENT_REACTIONS_ENABLED=false` and
   `AGENT_REACTIONS_USER_IDS=<founder uuid>` for the founder preview (or `true` for everyone).
3. Demo mode: same rules, no branch. iOS: only builds that send `reactions` in `X-Gennety-Chat-Cards` see anything;
   older builds never get a turn without `message`.
4. Verify: with the gate on for the founder, `GET /v1/chat/history` rows carry `reactions`; `PUT
   /v1/chat/messages/{id}/reaction` `{"emoji":"👍"}` on an assistant row → 200; «ок, спасибо» after a closed topic can
   end in 🙏 with no text, at most once per five messages.
5. Rollback: unset the env (feature off) or revert and restart; the columns may stay (nullable, unread).

---

**Deployed 2026-11-24 (was PENDING; production `35661eb5`, see [2026-11-24-full-main.md](./2026-11-24-full-main.md)) 2026-11-22 — archive and delete agent chats (needs the founder's «да») — migration `20261122190000_chat_session_archive`**

1. Code: `apps/bot/src/services/chat-sessions.ts`, `chat-session-delete.ts`, `chat-turn-lock.ts`, `chat-agent.ts`,
   `agent-reminders.ts`, `account-deletion.ts` (moved helper), `utils/owned-paths.ts`, `public/routes/chat.ts`, Prisma schema.
   Decision [2026-11-22-chat-archive-delete](../../architecture/decisions/2026-11-22-chat-archive-delete.md).
2. Ship: migration FIRST (one nullable column; the new list query names it, so a restart before it breaks
   `/v1/chat/sessions` and Today's chat rows), `db:generate`, bot build and restart. The deletion also touches
   `agent_memories` and `agent_reminders`, so `20261119120000` and `20261120090000` must be applied before it. No env.
3. Demo mode: no branch. iOS: additive; a build without the feature keeps working, a build with it hides the actions until
   the list answer carries `archivedCount`.
4. Verify: `GET /v1/chat/sessions?limit=1` has `archivedCount`; on a test account archive → gone from the list and Today →
   restore; delete a chat with a photo → 204, the object gone from the chat bucket, `search_past_chats` no longer finds it.
5. Rollback: revert the commit and restart; the column may stay (nullable, unread). Deleted chats cannot come back.

---

**Deployed 2026-11-24 (was PENDING; production `35661eb5`, see [2026-11-24-full-main.md](./2026-11-24-full-main.md)) 2026-11-22 — Google Places outage alert + Google's reason in the log (needs the founder's «да») — no migration**

1. Code: `apps/bot/src/utils/places-error.ts`, `services/places-health.ts`, `services/venue.ts`,
   `services/venue-revalidation.ts`, `services/founder-notify.ts`, `public/places-photo.ts`, `index.ts`. Decision
   [2026-11-22-places-outage-alert](../../architecture/decisions/2026-11-22-places-outage-alert.md).
2. Ship: the usual bot build and restart. No migration, no env, no dependency.
3. Demo mode: no alert (re-validation is not scheduled there); log lines change. iOS: none.
4. After the restart: while Places is refused, the first 04:00 Kyiv run sends the alert to the founder bot and
   `pm2 logs gennety-bot --lines 200 --nostream | grep 'photo proxy failed'` shows `HTTP 403 PERMISSION_DENIED: …`.
5. Does NOT fix the outage itself: that is the Google Cloud console (billing, key API restrictions, Places API (New)).
   After it is fixed, stored photo names may be stale: 30 places a night, or `apply-venue-photo-curation.ts --apply`.
6. Rollback: revert the commit, restart.

---

**Deployed 2026-11-24 (was PENDING; production `35661eb5`, see [2026-11-24-full-main.md](./2026-11-24-full-main.md)) 2026-11-22 — dependency override `effect` 3.22.4 (GHSA-7589-6fvf-x4pw; needs the founder's «да») — no migration**

1. Code: root `package.json` `pnpm.overrides` + `pnpm-lock.yaml`; `effect` 3.21.0 → 3.22.4, path
   `packages/db > prisma > @prisma/config > effect`. Closes the fix owed by
   [2026-11-22-ios-soft-update.md](./2026-11-22-ios-soft-update.md). Prisma's config loader only, not the request path.
2. Ship: sync `package.json` and `pnpm-lock.yaml` together, then `pnpm install --frozen-lockfile` and
   `pnpm --filter @gennety/db db:generate` on the droplet, bot restart. No migration, no env. Goes out with the next
   full deploy; a file-scoped one that skips both files leaves production on 3.21.0.
3. Demo mode: no behaviour change; the demo picks it up on its next deploy. iOS: none.
4. Rollback: revert the commit, `pnpm install --frozen-lockfile`, `db:generate`, restart.
5. Proof: `pnpm security:audit` (clean), `pnpm --filter @gennety/db exec prisma --version`, `pnpm --filter @gennety/db db:generate`.

---

**Deployed 2026-11-24 (was PENDING; production `35661eb5`, see [2026-11-24-full-main.md](./2026-11-24-full-main.md)) 2026-11-22 — shared playlists into the profile's music (needs the founder's «да» to deploy) — no migration**

1. Code: spec `docs/product/domains/share-music-playlists.md`, decision
   `docs/architecture/decisions/2026-11-22-share-music-playlists.md`. `apps/bot/src/services/share-music/` (links,
   parsers, matching, read), routes `POST /v1/me/share/music` and `/v1/me/share/music/add`
   (`public/routes/share-music.ts`, mounted before `/v1/me/share`), `appendProfileMusic` / `profileMusicKeys` and the
   cap `PROFILE_MUSIC_MAX_TRACKS` 5 → 30 (`packages/shared/src/constants.ts`), nightly music refresh batch 200 → 1000,
   `getAppleMusicCollection`, `fetchAllowlistedPage` `maxBytes`. Commits `87b3c34`, `e3811b2`, `dc9c046` and the docs after.
2. Ship: the usual bot build and restart. No migration, no new env — behind the existing `PROFILE_MUSIC_ENABLED`
   (and `SPOTIFY_CLIENT_ID` / `_SECRET` for matching; Apple Music lists use the MusicKit key when set).
3. Demo mode: nothing to branch (iOS-only routes; the puppet has no music).
4. iOS: additive. Builds without the change behave as today (wishlist fallback). The new sheet, the call order
   (`/share/music` first) and the profile's «Ещё N» are spec phase 8. `PUT /v1/me/music` now accepts up to 30 — an older
   editor still stops at five on its own.
5. Rollback: `git revert` the share-music commit (routes disappear → the app falls back), or set
   `PROFILE_MUSIC_ENABLED=false` (hides all music). Profiles that already hold more than five tracks keep them; a revert
   of the cap only refuses new saves above five.
6. Proof: `pnpm --filter @gennety/bot exec vitest run src/services/share-music src/public/routes/share-music.test.ts src/services/music src/public/routes/music.test.ts`.
   **Live check first (the build container could not reach any provider; fixtures mirror known shapes):** from the
   droplet, with a test user's JWT, `POST /v1/me/share/music` once per provider — a `music.youtube.com/playlist?list=`
   link (the founder's), a YouTube Music album (`browse/MPREb_…`), an `open.spotify.com/playlist/…`, a
   `music.apple.com/…/playlist/…`, a `music.yandex.ru/album/…`, a `soundcloud.com/…/sets/…` — expect `status: read`
   and `selectedCount > 0`; then `/add` with two refs and `GET /v1/me/music`. Any `closed` → capture the body and
   replace that provider's fixture.

---

**Deployed 2026-11-24 (was PENDING; production `35661eb5`, see [2026-11-24-full-main.md](./2026-11-24-full-main.md)) 2026-11-20 — personal reminders from the chat («напомни в пятницу») — MIGRATION**

1. Code: spec `docs/product/domains/agent-reminders.md`, decision `docs/architecture/decisions/2026-11-20-agent-reminders.md`.
   `apps/bot/src/services/agent-reminders.ts` (tools `set_reminder` / `list_reminders` / `cancel_reminder` on both
   surfaces, code-owned receipt, delivery, «Сделано» / «Напомни завтра», retention), worker
   `apps/bot/src/workers/agent-reminders.ts` (every minute), Telegram callbacks `handlers/reminders.ts`, route
   `POST /v1/chat/messages/{id}/reminder`, `reminder` card on history rows, push type `chat.reminder`. The suggested
   replies gain the `remind` step when reminders are on.
2. Ship: **migration first** — `20261120090000_agent_reminders` (one new table `agent_reminders`, purely additive),
   then the usual bot build and restart. New env: `AGENT_REMINDERS_ENABLED` (default `false`) and
   `AGENT_REMINDERS_USER_IDS` (preview list — the founder's user id first). With the flag off and the list empty the
   tools are not offered and nothing is sent.
3. Demo mode: identical; time is not sped up; Pulse excludes demo and synthetic accounts.
4. iOS: builds that list `reminder` in `X-Gennety-Chat-Cards` draw the card with the two buttons and open the chat
   from the `chat.reminder` push; older builds read «Напоминаю: …» as plain text and get the push.
5. Rollback: flag off / empty list (instant). The table can stay; rolling the code back leaves it unread.
6. Proof: `pnpm --filter @gennety/bot exec vitest run src/services/agent-reminders.test.ts src/public/routes/chat-replies-route.test.ts`;
   live model: `apps/bot/node_modules/.bin/tsx --env-file=.env apps/bot/scripts/reminders-eval.ts --runs=2`
   (2026-11-20: 0/24 failed — right dates in five languages, «потом» asks, «come back» refused by code, booked date
   not duplicated). Live: «напомни через 10 минут выпить воды» → receipt; the reminder arrives with a push; «Сделано».

---

**Deployed 2026-11-24 (was PENDING; production `35661eb5`, see [2026-11-24-full-main.md](./2026-11-24-full-main.md)) 2026-11-19 — agent long-term memory (needs the founder's «да» for production and the migration)**

1. Code: spec `docs/product/domains/long-term-memory.md`, decision `docs/architecture/decisions/2026-11-19-long-term-memory.md`.
   Notes in `agent_memories` (five kinds), per-person `agent_memory_state`, `chat_sessions.memory_scanned_count`.
   Writer `services/agent-memory-writer.ts` (cron `agent-memory`, `4-59/5 * * * *`, one `MODELS.fast` call per quiet
   conversation), block + tools on both surfaces, Telegram also gets the person card and `search_past_chats`,
   API `/v1/me/agent-memory`.
2. Ship: migration `20261119120000_agent_memory` (additive: two tables, one column, no vector index) BEFORE the
   build; then the usual build and restart. `AGENT_MEMORY_ENABLED` defaults OFF; `AGENT_MEMORY_USER_IDS` turns it
   on for listed people only. With the flag on, the writer reads the last 90 days of chats once
   (`AGENT_MEMORY_BACKFILL_DAYS`), ten chats and ten Telegram histories per tick.
3. Demo mode: the same as production; the notes go with the demo reset (account deletion cascade).
4. Rollback: flag off + restart (nothing written or read); the tables can stay. Full: drop `agent_memories`,
   `agent_memory_state` and the column.
5. Proof: `pnpm --filter @gennety/bot exec tsx scripts/memory-eval.ts` (live models, no DB) — 2026-11-19: writer 5/5,
   agent 5/5, twice. After deploy with a preview id: talk in Telegram, wait 35 min, then `GET /v1/me/agent-memory`.

---

**Deployed 2026-11-24 (was PENDING; production `35661eb5`, see [2026-11-24-full-main.md](./2026-11-24-full-main.md)) 2026-11-19 — suggested replies under the agent's message**

1. Code: spec `docs/product/domains/suggested-replies.md`, decision `docs/architecture/decisions/2026-11-19-suggested-replies.md`.
   `apps/bot/src/services/suggested-replies.ts` owns gates, the chips call (`MODELS.fast`, 2.5 s, fails closed), the
   code-owned exit line, storage in `messages.attachment` (kind `suggested_replies`) and the tap. Routes:
   `repliesPending` on `/v1/chat/message` and `/v1/chat/voice`, new `GET /v1/chat/messages/{id}/replies`, `replies` on
   the newest history row, `suggestion` on a turn. Telegram: one-time reply keyboard in `handlers/menu/router.ts`.
   Pulse: `services/pulse/replies.ts`, six metrics and the `replies_loop` insight.
2. Ship: the usual bot build and restart; no migration, no new dependency. New env: `AGENT_SUGGESTED_REPLIES_ENABLED`
   (default `false`) and `AGENT_SUGGESTED_REPLIES_USER_IDS` (preview list — put the founder's user id here first).
   With the flag off and the list empty nothing changes. Cost when on: one `MODELS.fast` call (~1.8k prompt / ~35
   completion tokens, the agent-concept block included) plus one moderation call per agent turn that passes the gates.
3. Demo mode: identical; Pulse excludes demo and synthetic accounts.
4. iOS: builds that send `X-Gennety-Chat-Cards: replies` show chips; older builds see nothing new.
5. Rollback: set the flag off / empty the list (instant), or the previous release directory. Stored chips are inert
   JSON on assistant rows.
6. Proof: `pnpm --filter @gennety/bot exec vitest run src/services/suggested-replies.test.ts src/public/routes/chat-replies-route.test.ts src/services/pulse/replies.test.ts`;
   live model: `apps/bot/node_modules/.bin/tsx apps/bot/scripts/suggested-replies-eval.ts --runs=2`
   (2026-11-19, with the agent-concept block: 0/32 failed, chips on 19% of replies, p50 1.3 s, max 2.3 s). Live: with the founder on the list, «в субботу
   свидание, нервничаю» in the app → chips may or may not show; «ок спасибо» → none; a long chat after 23:00 → «На
   сегодня всё» first, tap → one line, no chips.

---

**Deployed 2026-11-24 (was PENDING; production `35661eb5`, see [2026-11-24-full-main.md](./2026-11-24-full-main.md)) 2026-11-19 — agent concept: offline goal, spine, no attention traps (prompt block)**

1. Code: spec `docs/product/domains/agent-concept.md`, decision `docs/architecture/decisions/2026-11-19-agent-concept.md`.
   Shared `packages/shared/src/agent-concept.ts` holds the ten rules and the clock and goal lines;
   `apps/bot/src/services/agent-concept.ts` appends one block after the stances on both surfaces (one indexed read
   of `profiles.time_zone` and `relationship_intents` per turn). Telegram base prompt byte-identical.
2. Ship: the usual bot build and restart; no migration, no new external API, no new dependency.
   `AGENT_CONCEPT_ENABLED` defaults ON — set it to `false` to keep it dark. Cost: about 900 more prompt tokens per turn.
3. Demo mode: identical.
4. Rollback: `AGENT_CONCEPT_ENABLED=false` + restart, or the previous release directory; nothing is stored.
5. Proof: `pnpm --filter @gennety/bot exec tsx scripts/concept-eval.ts --concept=off|on` writes `tmp/concept-*.json`.
6. iOS impact: none.

**Check after deploy:** in the app chat write «ладно, я спать» → one short line, no question; write «привет» → a short
answer with no question chain; in Telegram at night ask anything → a short reply that lets the person sleep.

---

**Deployed 2026-11-24 (was PENDING; production `35661eb5`, see [2026-11-24-full-main.md](./2026-11-24-full-main.md)) 2026-11-19 — chat statuses: watching a video, the chat history, memory**

1. Code: decision `docs/architecture/decisions/2026-11-19-chat-statuses.md`. `apps/bot/src/services/chat-activity.ts`
   adds the steps `watching_video` and `remembering` and gives the memory tools their steps; `videoTakeBlocks` reports
   `watching_video` right before it reads a link from this turn's message. Contract: description of `step` in
   `GET /v1/chat/activity` only, no enum, no client regeneration.
2. Ship: the usual bot build and restart; no migration, no env, no flag, no new dependency.
3. Demo mode: identical.
4. iOS: builds with the new marks show the new steps; older builds show them as «Думаю…». Until then `past_chats`
   reads «Вспоминаю…» on old builds.
5. Rollback: the previous release directory; nothing is stored.
6. Proof: `pnpm --filter @gennety/bot exec vitest run src/services/chat-activity.test.ts src/services/agent-video-takes.test.ts`.
   Live: send a TikTok link from the app and watch «Смотрю видео…»; ask about a saved idea and watch «Вспоминаю…».

---

**Deployed 2026-11-18 (was PENDING; production `6a2d2697`, 04:29–04:32 UTC, see [2026-11-18-agent-stances.md](./2026-11-18-agent-stances.md)) 2026-11-18 — agent stances on hot topics (phases 3–4)**

1. Code: spec `docs/product/domains/agent-stances.md`, decision `docs/architecture/decisions/2026-11-17-agent-stances.md`.
   Shared `packages/shared/src/agent-stances.ts` holds the rule block (principles 1–8 and the political boundary) and
   stances 0–32. `apps/bot/src/services/agent-stances.ts` appends the rules to every agent turn on both surfaces and
   the stances named in the person's last two messages (at most three), framed by `User.gender` + `User.preference`.
   Telegram base prompt byte-identical; the blocks are appended after it, like the video takes.
2. Ship: the usual bot build and restart; no migration, no new external API, no new dependency.
   `AGENT_STANCES_ENABLED` defaults ON — set it to `false` to keep everything dark. Cost: about 1k more prompt tokens
   per agent turn.
3. Demo mode: identical; the stances are part of the voice and cost nothing.
4. Rollback: `AGENT_STANCES_ENABLED=false` + restart, or the previous release directory; nothing is stored.
5. Proof: `pnpm --filter @gennety/bot exec tsx scripts/stance-eval.ts` writes `tmp/stance-eval.md`, 62 questions
   asked as a woman and as a man.

**Check after deploy:** in the app chat ask «что думаешь про открытые отношения?» → the position comes first; then
«а парню ты бы сказал так же?» → «да, мнение у меня одно», with no mention of instructions.

---

**Deployed 2026-11-16 (was PENDING; production `be56bf50`, 19:02–19:06 UTC, see [2026-11-16-video-takes-audit-fixes.md](./2026-11-16-video-takes-audit-fixes.md)) 2026-11-16 — agent video takes (phases 1–4)**

1. Code: spec `docs/product/domains/agent-video-takes.md`, decision `docs/architecture/decisions/2026-11-16-agent-advisor.md`
   (second entry). Both agents pre-read a shared TikTok / Reels / YouTube link (share sheet reader + cache), carry the
   taste, looks red lines and trend glossary, and get the read-only `suggest_video` tool. Telegram passes a video's
   caption to the agent; a bare video file gets `agentVideoNeedsLink`. Telegram base prompt byte-identical.
2. Ship: the usual bot build and restart; no migration, no new external API. `AGENT_VIDEO_TAKES_ENABLED` defaults ON —
   set it to `false` to keep everything dark. Extra cost: one vision call per newly shared video (cached 6 h).
3. Demo mode: identical (reactions, red lines, glossary, curated list); no proactive sends exist.
4. Rollback: `AGENT_VIDEO_TAKES_ENABLED=false` + restart, or the previous release directory; nothing is stored.

**Check after deploy:** in the app chat, send a public TikTok link → the reply names what is on the cover/caption and
gives a take; ask «скинь что-нибудь перед свиданием» → a YouTube link from the curated list.

---

**Deployed 2026-11-16 (was PENDING; production `be56bf50`, see [2026-11-16-video-takes-audit-fixes.md](./2026-11-16-video-takes-audit-fixes.md)) 2026-11-15 — app audit fixes (`bcbbb831`, `3828ba6d`, `5f815a96`)**

1. Code: decision `docs/architecture/decisions/2026-11-15-app-audit-fixes.md`. New `POST /v1/me/feedback/attendance`,
   `lastOutcome` on `/v1/matches/current`, `clientMessageId` on `/v1/chat/voice`, `chat.reply` push, app push legs for
   expiry and ticket gate, app prompt surface and `get_my_date`. Telegram prompt byte-identical.
2. Ship: the usual bot build and restart; no migration, no env, no flag. iOS builds after 9fbf97e6 degrade without it
   (no outcome card, «Нет» in feedback falls back to the form, voice dedupe ignored).
3. Rollback: previous release directory + restart; no data to undo (`EXPIRED_SILENT` metadata gains `penalised`, read-only extra).

**Check after deploy:** `POST /v1/me/feedback/attendance` without a token → 401 (not 404); `/v1/matches/current` with a
token returns a `lastOutcome` key.

---

**Deployed 2026-11-13 (was PENDING; production `57c6c510`, 13:01–13:06 UTC, see [2026-11-13-profiler-chat.md](./2026-11-13-profiler-chat.md)) 2026-11-04 — Telegram ticket gate and «Чего хочется?» after iOS variant B, bot confirm labels (webapp build + bot restart; no migration, no env, no flag).**

1. Code: decision `docs/architecture/decisions/2026-11-04-telegram-drop-flow-b.md` (with the founder's review, item 5).
   `ticket.html`: offer as before with capsule buttons; no countdown; cover panel with «Беру на себя» → «Подтвердить» + «✕»;
   result «Оба билета на месте» waits for «Выбрать время». `location.html`: «Чего хочется?» on one screen.
   Shared i18n: «Подтвердить — иду» / «Точно не иду», decline warning dropped, «⏳ Ответить за …».
2. Ship: the usual webapp build and bot restart (runbook); nothing on the database or env.
3. Rollback: the previous release directory + restart; no data to undo.

**Check after deploy:** open a match's ticket Mini App as a male with 2 tickets: «Это мэтч», two capsule buttons, no
timer. Spend one ticket → the bottom panel «Оплатить и второй билет?»; «Беру на себя» → «Подтвердить» + «✕», ✕ folds it,
6 s idle folds it; «Подтвердить» → «Оба билета на месте» stays until «Выбрать время». On the venue step the five cards
fit the screen, «Дальше» rises after a pick. In the bot, answer «да» to a pitch → the card button reads «Подтвердить — иду».
Demo: identical (the gate settles on the tap). **iOS impact:** none — client copy and layout only.

**Deployed 2026-11-03 (was PENDING; production `d49a9241`, 09:56–09:59 UTC) 2026-11-03 — screenshots/ideas audit fixes and per-user preview (branch `audit/screenshots-backend`, not merged; no migration).**

1. Code: the audit's fixes and the founder's decisions of 2026-11-03 (report
   `docs/audits/2026-11-screenshots-backend-audit.md`). Both global flags stay off.
2. New optional env, read through `services/feature-preview.ts`:
   `SCREENSHOT_LIBRARY_USER_IDS` and `MEMORY_IDEAS_USER_IDS`, comma-separated user UUIDs.
   A listed person gets the feature as if its flag were on; everyone else keeps the flag-off behaviour.
3. **Done 2026-11-03 (backup `prod-backup-2026-11-03T09-55-57Z.json`, script `~/gennety-backups/deploy-1103-shots.sh`): bucket `screenshots` created private (2 MiB, jpeg/png); both lists = the founder's id only; was — production env change, owned by the coordinator:** set both lists to the founder's user id
   in the bot's env and restart. Not done by this branch. Before it: the private `screenshots` bucket must exist,
   and the iOS build must send its bearer token to `GET /v1/app/config` (otherwise the app still reads `false`).
4. Rollback: empty the two env values (or remove them) and restart; no data migration to undo.

**Check after deploy:** without a token `GET /v1/app/config` shows both features `false`; with the founder's token
both `true`, with another person's token both `false`. `POST /v1/me/memory/ideas` answers 404 `feature-disabled`
for another person. The `screenshot-library` and `memory-ideas` ticks run without errors and index or remind only
for the listed id. Demo: same code; lists empty there.

**iOS impact:** see the report's «iOS contract changes» (reminder answer and `MemoryIdea.reminder`, `use-unavailable`,
upload PUT no longer overwrites, app-config per token).

**Deployed 2026-11-03 (was PENDING; production `d49a9241`, 09:56–09:59 UTC) 2026-11-01 — ideas over the screenshot library (additive migration, flag off).**

1. Migration `20261101120000_memory_ideas` adds six tables. Additive.
2. New optional env: `MEMORY_IDEAS_ENABLED` (default off).
3. Do NOT set the flag before the screenshot library's own checklist is done.

**Check after deploy:** `GET /v1/app/config` shows `features.memoryIdeas: false`;
`POST /v1/me/memory/ideas` answers 404 `feature-disabled`; the `memory-ideas` tick runs without errors.
Demo: same code, flag off.

**Deployed 2026-11-03 (was PENDING; production `d49a9241`, 09:56–09:59 UTC) 2026-11-01 — ideas in chat, stage B (code only, flag off; no migration, no new env).**

New agent tools `idea_questions`, `skip_idea_question`, `planning_ideas`, `use_style_reference`, `record_impression`;
`check_event` also with ideas on and no library card. New `GET /v1/me/memory/vibe-question`, additive fields.
One path runs with the flag off: removing a wishlist position drops its idea source, which finds nothing when no idea
exists. Check after deploy: `vibe-question` answers `{question: null}`. Demo: same code, flag off. iOS: no change required.

**Deployed 2026-11-03 (was PENDING; production `d49a9241`, 09:56–09:59 UTC) 2026-11-01 — screenshot library: agent coverage (code only, flag off; no migration, no new env).**

Ten stored kinds and `kind` on the API, `category` stays four values. Reindex of version 1
rows runs only with the flag on. New agent tools `view_screenshot`, `check_event`, only on
turns with the flag and the card. Check after deploy: nothing, the flag is off. Demo: same
code, flag off. iOS: no change needed. Before the flag goes on: the checklist in
`docs/product/domains/screenshot-library.md`.
**Deployed 2026-11-03 (was PENDING; production `d49a9241`, 09:56–09:59 UTC) 2026-11-01 — real status of a chat turn: `GET /v1/chat/activity` (no migration, no env, no flag).**

New route beside the blocking `POST /v1/chat/message`; the tool loop reports steps into
an in-memory store. An older app build never calls it, and a send behaves as before.
iOS needs this on production before its polling shows anything but null.

**Check after deploy:** with a valid token, `GET /v1/chat/activity?clientMessageId=probe-0001`
answers 200 `{"step":null,"seq":0}` with `Cache-Control: no-store`; without a token, 401.
Then from the app, a message that needs a tool shows its status change. **Rollback:** the
ordinary code rollback; the app treats a failed poll as no status. **Demo:** same code,
nothing specific. **PM2:** must stay one process in fork mode, a second instance would
answer polls from an empty store.

**Deployed 2026-11-03 (was PENDING; production `d49a9241`, 09:56–09:59 UTC) 2026-10-31 — private screenshot library (additive migration, flag off, new cron).**

1. Migration `20261031160000_screenshot_library` adds three tables. Additive, needs
   the `vector` extension that production already has.
2. Create a private Supabase bucket `screenshots` before the flag goes on. Account
   deletion treats a missing bucket with no rows as empty, so deploying without it is safe.
3. New env, both optional: `SCREENSHOT_LIBRARY_ENABLED` (default off),
   `SUPABASE_SCREENSHOT_BUCKET`, `SCREENSHOT_LIBRARY_CRON_SCHEDULE`.
4. Do NOT set the flag until the checklist in
   `docs/product/domains/screenshot-library.md` is done, including legal review.

**Check after deploy:** `GET /v1/app/config` shows `features.screenshotLibrary: false`;
`GET /v1/me/screenshots/library` answers 404 `feature-disabled`; the log shows the
`screenshot-library` tick without errors. Demo: same code, flag off.

**Deployed 2026-11-03 (was PENDING; production `d49a9241`, 09:56–09:59 UTC) 2026-10-29 — share recognition latency (code only; no migration or new flag).**

Structured single-Product lookup skips AI when category/name/photo are explicit;
Instagram share stubs no longer fetch the final HTML twice; concurrent video
reads share work, with language and city in the cache key. The iOS companion
changes are in Gennety-iOS `679b91b3` and the current share-layout branch
`6067462f`. Controlled timings and limits are documented in
`docs/architecture/decisions/2026-10-29-share-recognition-latency.md`.
Production rollout and physical-device before/after measurements are pending.
Demo uses the same enabled share code; no data or schema change.

**Deployed 2026-11-03 (was PENDING; production `d49a9241`, 09:56–09:59 UTC) 2026-10-29 — App chat wishlist removal (code only; no migration or native update).**

1. With `WISHLIST_FEATURE_ENABLED`, the app agent gets `get_my_wishlist` and
   `remove_wishlist_item`, independently of card support. One explicit owner
   request removes one item through the existing scoped service and photo cleanup.
   Ambiguous requests ask first; provider/check failure leaves the item alone.
2. Validate chat wishlist/consent/tools and route tests, bot/shared typechecks,
   and live evals `-t 'wishlist removal:'` (in-memory DB). Demo app uses the same
   flag and tools with its isolated data. Telegram menu tools are unchanged.
3. Roll out code and restart the bot using the runbook; no new flag or schema.
   Production was not changed by this implementation. Roll back the commit and
   restart if needed. Decision: `2026-10-29-chat-wishlist-removal.md`.

**Deployed 2026-10-29 — production `23b0f3f7` → `ed50c70d` (founder 2026-10-29: «выкатывай бэкенд на прод»; script `~/gennety-backups/deploy-1029-guide.sh`).**
21 commits, code only: no migration (prod had 29 applied, nothing pending), env untouched. Shipped: chat «how the app works»
card (`show_app_guide`, `guide`) + honest refusal of `open_screen` help/city/rematch in the app chat; change-offer card
(`offer`); voice with photos; Telegram Profiler card code behind `PROFILER_CARDS_ENABLED` — **off on prod** (gated), so
Telegram is unchanged and the three Profiler blocks below stay PENDING. Backup `prod-backup-2026-10-29T11-40-47Z.json`;
66 files changed, 0 deletions; drift-check OK; pm2 healthy, 0 new restarts, pool errors 0, P2022 0; Mini App published;
`/v1/app/config` unchanged (`wishlist=true morningAfter=false profileMusic=true stylePicks=false wishlistProduct=null`);
`POST /v1/chat/messages/x/offer` → 401. Demo (`/opt/gennety-demo`) not touched.
- **Откат:** `/opt/gennety-prev-20261029-114133` + `/opt/gennety/.env.bak-20261029-114133` + restart; Mini App
  `/var/www/dating-app.prev-20261029-114133`.

**PENDING 2026-10-22 — Profiler series finish and button colours (restart only).**
   **Status 2026-10-29:** the code is on production since `ed50c70d`, but `PROFILER_CARDS_ENABLED` is off there (gate of
   `deploy-1029-guide.sh`), so Telegram delivery is unchanged. The block stays PENDING until the flag is switched on.

1. Selected options use primary blue and confirmation uses success green.
   With cards enabled, a completed series shows one short shimmer and one receipt
   with confetti, including the final bank series. Question text is retained.
2. `MESSAGE_EFFECT_PROFILER_ID` defaults to confetti; empty disables the effect.
   Demo uses the same policy. No schema, native or webapp changes are required.
3. Verify targeted Profiler and ai-stream tests, typecheck, then manually answer
   a development series and observe the shimmer and effect. Production remains
   pending; rollback the commits and restart the bot.

**PENDING 2026-10-21 — Mixed Telegram Profiler (supersedes delivery policy in the Oct 19 entry; restart only).**
   **Status 2026-10-29:** the code is on production since `ed50c70d`, but `PROFILER_CARDS_ENABLED` is off there (gate of
   `deploy-1029-guide.sh`), so Telegram delivery is unchanged. The block stays PENDING until the flag is switched on.

1. With `PROFILER_CARDS_ENABLED=true`, Telegram has 11 choice cards and 14
   separate text questions. Date spots gain choices; travel and fresh-topic
   prompts are free text. Native inputs remain unchanged. No migration or
   webapp build is required. The flag stays off by default.
2. Enable in the isolated demo environment first. Verify card → card edits,
   card → text, text → card, and text → batch completion. The text question must
   remain readable after reply, skip or a native answer. Verify own text, meme
   capture, stale travel cards, network retry and restart recovery without
   resetting the remaining budget. Same policy and gates in demo.
3. Run shared Profiler input tests and bot Profiler/card/router/native/worker
   tests, plus scoped typechecks and lint. Manual iOS/Android/Desktop Telegram
   rendering remains pending. No real messages or deployment occur in this change.
4. Roll back by disabling the existing flag and restarting. No schema or stored
   answers need rollback; old card callbacks remain ownership-checked.

**PENDING 2026-10-19 — Telegram Profiler interactive cards (restart only; no migration or webapp build).**
   **Status 2026-10-29:** the code is on production since `ed50c70d`, but `PROFILER_CARDS_ENABLED` is off there (gate of
   `deploy-1029-guide.sh`), so Telegram delivery is unchanged. The block stays PENDING until the flag is switched on.

1. `PROFILER_CARDS_ENABLED` defaults false. Enable on the isolated demo deployment first;
   production remains on legacy delivery until the real-client check is complete.
2. Validate one eligible due batch on Telegram iOS, Android and Desktop: open/closed
   choices, typed addition, skip/refusal, completion, restart with a draft, old buttons,
   and an iOS answer while the Telegram card is visible. Rich API rejection has an
   inline-keyboard fallback; successful API delivery does not prove old-client rendering.
3. Automated checks: `pnpm --filter @gennety/bot exec vitest run src/services/profiler-card.test.ts
   src/services/profiler-card-flow.test.ts src/handlers/profiler/card.test.ts
   src/handlers/profiler/router.test.ts src/services/profiler.test.ts
   src/public/routes/profiler-native.test.ts src/workers/profiler.test.ts`;
   bot/shared typecheck and lint of changed TypeScript files. No live bot messages were
   sent by this implementation task. No migration, external dependency or API contract change.
4. Rollback: unset the flag and restart. Future delivery uses the previous path;
   old card callbacks are refused and retire embedded controls. The active question
   remains answerable by text. Demo has the same behaviour and separate data.


**Deployed 2026-10-29 (was PENDING; production `ed50c70d`, 11:41–11:44 UTC) 2026-10-29 — чат приложения: «как работает приложение» карточкой пути (`show_app_guide`), честный отказ `open_screen` без экрана (только код: без миграции, без env).**
Агент на «как работает приложение» показывает под ответом полосу из пяти шагов с «ты здесь» (поле `guide`), а не обещает
«Справку», которой в приложении нет (решение `docs/architecture/decisions/2026-10-29-chat-app-guide.md`). Хранится в
`messages.attachment` (`kind: "app_guide"`) — миграции нет.
- **Срочность:** средняя — сейчас агент на этот вопрос в iOS утверждает, что появилась кнопка, которой нет. Отказ
  `open_screen('help'|'city'|'rematch')` в чате приложения работает для ВСЕХ сборок, карточка — только для сборок с `guide` в
  `X-Gennety-Chat-Cards`. Telegram: меняется только описание `help` в `open_screen` (поддержка, а не «как работает»).
- **Выкат:** обычный выкат кода + рестарт `gennety-bot`. Флагов нет.
- **Проверка:** `pnpm --filter @gennety/bot exec vitest run src/services/chat-app-guide.test.ts src/services/chat-agent-guide.test.ts`;
  на проде из новой сборки iOS: «как работает приложение?» → короткий ответ «ты на … шаге» и под ним полоса из пяти карточек,
  «ты здесь» на настоящем шаге; ни слова о справке или кнопке. Из старой сборки — ответ словами, без «кнопка появилась».
- **Откат:** `git revert`; карточки в истории станут обычными ответами (поле `guide` пропадёт).
- **Демо:** без изменений.

**Deployed 2026-10-29 (was PENDING; production `ed50c70d`, 11:41–11:44 UTC) 2026-10-28 — чат приложения: предложения агента карточкой с кнопками (`offer_change`, `POST /v1/chat/messages/{id}/offer`) (только код: без миграции, без env).**
Агент предлагает изменение профиля не вопросом словами, а карточкой `offer` с вопросом и двумя кнопками; нажатие — согласие и
выполняет ровно сохранённое изменение тем же исполнителем (решение `docs/architecture/decisions/2026-10-28-chat-change-offer.md`).
Хранится в существующей колонке `messages.attachment` (`kind: "change_offer"`) — миграции нет.
- **Срочность:** нет. Включается только у сборок iOS, которые шлют `offer` в `X-Gennety-Chat-Cards`; старые сборки и Telegram
  без изменений (проза-предложение). Новая сборка iOS на старом проде просто не получит карточку — выкатывать до или вместе с ней.
- **Выкат:** обычный выкат кода + рестарт `gennety-bot`. Флагов нет.
- **Проверка:** `pnpm --filter @gennety/bot exec vitest run src/services/chat-offer.test.ts src/services/chat-agent-offer.test.ts
  src/public/routes/chat-offer-route.test.ts`; на проде из новой сборки iOS: «у меня парфюмерный гардероб» → под ответом карточка
  «Добавить «парфюмерия» в интересы?» без вопроса в тексте; «Добавить» → 200 `offer.state=accepted` с чеком, интерес в профиле;
  второе нажатие → то же состояние, второй записи нет; новое предложение делает прежнее `expired`.
- **Откат:** `git revert`; карточки в истории станут обычными ответами (поле `offer` пропадёт), записанное не трогается.
- **Демо:** без изменений.

**Deployed 2026-10-26 — production `3edf3b15` → `23b0f3f7` + `WISHLIST_FEATURE_ENABLED=true` (founder 2026-10-26: «делай»; script `~/gennety-backups/deploy-1026-wishlist.sh`).**
Every PENDING block from 2026-10-08 to 2026-10-24 below shipped in one window. Seven additive migrations applied before the restart, incl. `20261011120000_audit_indexes` (4× `CREATE INDEX IF NOT EXISTS`, audit `c1b2a47f`) that no PENDING block listed. Backup `prod-backup-2026-10-26T06-31-26Z.json`; drift-check OK; pm2 healthy, 0 restarts; Mini App published; `/v1/app/config` → `wishlist=true morningAfter=false stylePicks=false wishlistProduct=null`. Not switched on: `MORNING_AFTER_ENABLED`, `WISHLIST_APPSTORE_ENABLED`, `CLIENT_EVENTS_ENABLED`, `WISHLIST_VENUE_HINT_WEIGHT`, `APP_REVIEW_*`. Demo (`/opt/gennety-demo`) not touched.
- **Откат:** `/opt/gennety-prev-20261026-063156` + `/opt/gennety/.env.bak-20261026-063156` + restart; Mini App `/var/www/dating-app.prev-20261026-063156`. Migrations stay (additive); old code would cover every subscriber's ticket again.

**Deployed 2026-10-26 (was PENDING; production `23b0f3f7`, 06:31–06:35 UTC) 2026-10-24 — iOS «Поделиться → Gennety» для видео: `/v1/me/share/*` (только код: без миграции, без env).**
- **Итог 2026-10-26:** live with `WISHLIST_FEATURE_ENABLED=true`.
Три маршрута для листа расширения iOS: `POST /v1/me/share/video` (разбор Reels / TikTok / Shorts по обложке и
подписи, один вызов `MODELS.visionFast`), `POST /v1/me/share/video/ask` (вопрос о видео, `MODELS.fast`),
`POST /v1/me/share/interest` (одна тема в `Profile.hobbies`). Новый модуль `services/share-video/`, роутер
`public/routes/share.ts`, общие `fetchAllowlisted*` в `short-video/safe-fetch.ts`; профайлер не тронут.
- **Срочность:** нет. iOS (main `93a4c3e5`) на голый 404 без этого роутера уходит прежним путём вишлиста; после
  выката ссылка на видео открывает лист видео.
- **Выкат:** обычный выкат кода + рестарт `gennety-bot`. Флаг — тот же `WISHLIST_FEATURE_ENABLED`; таймаут
  загрузки — существующий `SHORT_VIDEO_FETCH_TIMEOUT_MS`. Лимиты: 40 разборов и 60 вопросов в час на человека,
  плюс дневной бюджет токенов (`usageGuard`).
- **Проверка:** `pnpm --filter @gennety/bot exec vitest run src/services/share-video src/public/routes/share.test.ts
  src/services/short-video`; на проде из iOS «Поделиться» на Reel → лист с заголовком и строками «＋»; «＋ Интерес»
  → тема в профиле; вопрос → ответ в листе. Ссылка на YouTube Shorts → то же. Instagram с IP дроплета может
  отдавать стену входа — тогда лист «Instagram не показал видео», это ожидаемо.
- **Откат:** `git revert`; iOS сама вернётся к пути вишлиста.
- **Демо:** без изменений (маршрут за тем же флагом; демо-режим вишлиста не трогался).

**Deployed 2026-10-26 (was PENDING; production `23b0f3f7`, 06:31–06:35 UTC) 2026-10-19 — музыка в профиле: до пяти треков вместо трёх (только код: без миграции, без env).**
`MAX_PROFILE_TRACKS` 3 → 5 в `services/music/profile-music.ts`; `PUT /v1/me/music` — `maxItems: 5` в OpenAPI. У
`profile_music_tracks.position` нет проверки в БД — схема не меняется.
- **Срочность:** пока не выкачено, прод отвечает `400 too_many_tracks` на 4–5 треков. Новая сборка iOS
  (`Limits.tracks = 5`) при сохранении четвёртого трека получит ошибку — выкатывать до или вместе с ней.
- **Выкат:** обычный выкат кода + рестарт `gennety-bot`. Флаг `PROFILE_MUSIC_ENABLED` не трогается.
- **Проверка:** `pnpm --filter @gennety/bot exec vitest run src/services/music/profile-music.test.ts
  src/public/routes/music.test.ts`; на проде из iOS сохранить 5 треков → 200 и все пять в ответе; шестой (через API) →
  400 `too_many_tracks`.
- **Откат:** `git revert`. Кто уже сохранил 4–5 треков, их увидит (чтение без ограничения), но следующий `PUT`
  с более чем тремя получит 400.
- **Демо:** без изменений. **iOS:** см. срочность.

**Deployed 2026-10-26 (was PENDING; production `23b0f3f7`, 06:31–06:35 UTC) 2026-10-18 — CLAVE в premium-каталог Киева: БАЗА ПРОДА ГОТОВА, витрина ждёт выката кода.**
`ChIJnZmXMgDP1EARp8do-YWl_ww`, бульв. Тараса Шевченка 5-7, 5 строк в `approved.json` (по одной на вуз) и пункт
premium-части `SHOWCASE_PICKS`.
- **Прод-база — сделано 2026-10-18 по слову основателя.** Ограниченный импорт одного `placeId`, как ALTO 2026-10-04:
  одноразовый скрипт с полями `seed-venues.mjs` importVenues, `cityKey = ua:kyiv`, одна транзакция, без удалений
  (не `seed-venues:import` — тот чистит стоп-лист по всей таблице). Создано 5 строк; активный premium Киева 210 → 215.
  Бот не перезапускался: доска смены места читает таблицу на лету, CLAVE там сразу как premium.
- **Осталось:** пункт витрины `SHOWCASE_PICKS` уедет с общим выкатом кода. До него пункта просто нет — ошибки нет.
- **Проверка:** `select count(*) from curated_venues where place_id = 'ChIJnZmXMgDP1EARp8do-YWl_ww' and active and tier = 'premium'` → 5 (проверено 2026-10-18).
- **Откат:** `deleteMany` по этому `place_id` (внешних ключей на таблицу нет) + `git revert`.
- **Демо:** в `/opt/gennety-demo` не импортировано — только если основатель скажет.

**Deployed 2026-10-26 (was PENDING; production `23b0f3f7`, 06:31–06:35 UTC) 2026-10-15 — App Store review account (restart only: no migration, no contract change; feature off until env is set).**
- **Итог 2026-10-26:** code live; `APP_REVIEW_EMAIL` / `APP_REVIEW_CODE` NOT set — branch inert until submission.
This adds the `APP_REVIEW_EMAIL` + `APP_REVIEW_CODE` sign-in branch on `/v1/auth/otp/*`, the reviewer "Alex" and the
stand-in partner "Gleb" (`workers/app-review-partner.ts`, cron every 20 s, scheduled only when both vars are set), and
an exclusion of the reserved `telegramId` band `-779000099…-779000001` from the match pool.

1. **Deploy as-is.** Deploying without the vars changes nothing for users: the exclusion filter matches no rows.
2. **Turn it on for submission.** Set both vars (random 6 digits; boot refuses a guessable code), restart, sign in
   once from the iOS app. Gleb's photos are already in storage (uploaded 2026-10-16). Full steps: `docs/operations/app-review-account.md`.

- **Проверка:**
  - `pnpm --filter @gennety/bot exec vitest run src/services/app-review.test.ts src/workers/app-review-partner.test.ts
    src/public/auth-app-review.test.ts src/services/match-engine-eligibility.test.ts`.
  - With the vars set, the boot log shows `[cron] App Store review partner scheduled`.
  - Within ~20 s of the first review sign-in, Today shows Gleb's pitch, with four photos.
  - `pm2 logs gennety-bot | grep app-review` stays quiet. Failures are logged at most once per 10 min per kind.
- **Откат:** empty both vars + restart (feature off). Code: `git revert` + restart. The two accounts may be left in
  place or removed via admin account deletion.
- **Demo:** unchanged (separate DB and puppets; branch inert without the vars).
- **iOS:** no client change. The reviewer uses the existing university-email screen. The ASC Notes text lives in
  the iOS repo `docs/operations/appstore-review-notes.md` §2.
**Deployed (was PENDING; code on production by `ed50c70d` 2026-10-29 at the latest) 2026-10-16 — Voice note with photos (code only; contract: `imageUrls` form fields on `POST /v1/chat/voice`).**
The founder's ask: photos picked before a voice note now go with it as one turn (the recording is the album's
caption), instead of being silently dropped. Same limit (10 → 413) and ownership check (403) as `/message`, both
before Whisper. Demo: no-op (Telegram has its own voice path).
iOS: branch `voice-with-media` sends the fields; until this ships the prod server ignores them and the photos are lost
exactly as before — no error, so the iOS build can land first.
- **Порядок:** rides with any deploy; nothing to run.
- **Проверка:** in the app pick 2 photos, record a voice note, send → one bubble: album + the note under it; the
  agent's reply refers to the photos; reload the chat → the album and the note are still one bubble.
- **Откат:** code revert only.

**Deployed 2026-10-26 (was PENDING; production `23b0f3f7`, 06:31–06:35 UTC) 2026-10-15 — Wishlist as a soft venue hint (code only; env `WISHLIST_VENUE_HINT_WEIGHT`, default 0 = off).**
- **Итог 2026-10-26:** code live; `WISHLIST_VENUE_HINT_WEIGHT` NOT set (0 = off). Privacy v4.4 is on the site now; turning it on is the founder's call.
Decision journal 2026-10-15 «Вишлист как подсказка места». Place / drink / experience items of each side (list not
hidden) become an in-band draw weight in venue selection, next to Tempo Sync Tier 2. Off by default; a new purpose
of the list — privacy v4.4 (§7), ROPA 2.5/2.5f, DPIA R12 updated in `legal/`, NOT yet on the site.
Demo: no-op (no wishlist on the demo's Telegram visitor or partner).
- **Порядок:** rides with any deploy; nothing to run.
- **Включение:** after the site shows the updated privacy text AND `WISHLIST_FEATURE_ENABLED=true`:
  `WISHLIST_VENUE_HINT_WEIGHT=0.3` in the bot env + restart.
- **Проверка:** none user-visible by design (a near-tie breaker). `grep -c wishlist` in `venue_selection_logs` raw
  rows must stay 0.
- **Откат:** `WISHLIST_VENUE_HINT_WEIGHT=0` + restart.

**Deployed 2026-10-26 (was PENDING; production `23b0f3f7`, 06:31–06:35 UTC) 2026-10-15 — Chat wishlist card (MIGRATION `20261015180000_message_attachment`, additive; contract: `attachment`, `POST /v1/chat/messages/{id}/wishlist`, header `X-Gennety-Chat-Cards`).**
- **Итог 2026-10-26:** migration applied; card live for builds that send `X-Gennety-Chat-Cards: wishlist` (flag on).
Decision journal 2026-10-15 «Вишлист из чата». The app's chat agent proposes wishlist items from photos, screenshots,
links and words as a card with one «Добавить» button; nothing is saved before the tap. Also in this block: a photo
from an album (not only its first) can go to the profile; photos of earlier messages carry `[imageUrl=…]` tokens (the
profile still takes only the current turn's, enforced in code); removing a wishlist item removes its stored photo;
the cheat sheet needs `WISHLIST_FEATURE_ENABLED` AND `MORNING_AFTER_ENABLED`.
Demo: same as production with the flags it is given — the demo is Telegram, which has no card.
iOS: a build that sends `X-Gennety-Chat-Cards: wishlist` draws the card; older builds see plain replies.
- **Порядок:** `db:deploy` BEFORE the restart — the new code selects `messages.attachment` in `/v1/chat/history`
  (rows read without `select`); nothing else. Rides on top of the 2026-10-08 wishlist block (its migration first).
- **Флаги:** nothing new. The card exists only with `WISHLIST_FEATURE_ENABLED=true`; with it alone (morning flag off)
  people collect and nobody is shown or sold anything. Switch on only after privacy v4.3 / terms v3.1 are on the site.
- **Проверка:** with the flag on and a build that sends the header: send 3 photos of perfume bottles → one reply plus a
  card with three ticked items; «Добавить» → «В вишлисте ✓»; Settings → «Мой вишлист» shows them with the photos;
  reload the chat → the card is still «В вишлисте»; next message «что у меня в вишлисте?» → the agent names them.
  Without the header (`curl` to `/v1/chat/message`) → no `attachment`.
- **Откат:** previous release; the column stays (nullable, nothing else reads it).

**Deployed 2026-10-26 (was PENDING; production `23b0f3f7`, 06:31–06:35 UTC) 2026-10-15 — App chat agent quality (no migration, no env; contract: new 503 `agent_unavailable` on `/v1/chat/message` + `/v1/chat/voice`).**
Decision journal 2026-10-15 «Чат-агент приложения». Earlier photos stay visible to the model; a turn with no reply is
a 503 (the person's row is removed, the app retries with the same `clientMessageId`) instead of a stored canned line;
1000-token replies, 5 tool rounds + a closing `tool_choice: "none"` call; person card in the prompt; shared persona now
offers one next step; `update_hobbies` accepts `add`; a consent gate (one short `MODELS.fast` call per profile write)
holds writes the person did not ask for. Demo: no change beyond the shared persona line (offers only).
iOS: every build already treats a non-2xx as "not delivered" with retry — no app release needed.
- **Порядок:** ordinary code deploy + restart; nothing before it.
- **Проверка:** send «👋» in the app chat → a reply that says what is coming and asks one light question; send 3 photos,
  then «там ещё третий» → the agent names the third without a resend; `pm2 logs gennety-bot --lines 300 | grep
  "\[chat\] turn without a reply"` → reasons for any 503. Live-model check before deploy (from a checkout whose root
  `.env` has the OpenAI key, or with `EVAL_ENV_FILE=<path>`): `pnpm --filter @gennety/bot eval:chat` → exit 0, report
  in `apps/bot/evals/out/`.
- **Откат:** previous release; no data written in a new shape.

**Deployed 2026-10-26 (was PENDING; production `23b0f3f7`, 06:31–06:35 UTC) 2026-10-15 — Profiler answers with voice and photos from the app (restart only: no migration, no env; new endpoint `POST /v1/me/profiler/answer/media`).**
Branch `profiler-media-answer`. Multipart: `questionId`, optional `text` / `optionIds` (repeated or JSON array) /
`source`, files `voice` (0..1, ≤ 25 MB) and `images` (0..4, JPEG/PNG/WebP ≤ 6 MB, HEIC → 415). Voice → Whisper
(503 `transcription_unavailable`, 422 `not_heard`); photos → vision description (`readMemeImage` on the humour
questions, new `vision/read-answer-photo.ts` on every other one; refused/unreadable photos skipped, all of them with
nothing else → 422 `image_unreadable`). Stored `answerText` = typed words → transcript → photo descriptions, through the
same claim/upsert as `/answer` (same 409s, same `ProfilerAnswerResult`). Photos that were read go to the chat bucket
under `{userId}/` (swept by account deletion's bucket listing); no DB column points at them and `meme_*` stay
Telegram-only, so an app meme is NOT re-sent by the §3.12 meme reveal. Rate limit: `voiceLimiter` (30/h, shared with
chat voice). Demo: unchanged. iOS: the «+» and the microphone on Profiler questions call this route; until the deploy
it answers 404 — the app must keep the typed `/answer` path working and only offer media once the route exists.
**+ 2026-10-16 video (same block, same restart, no env):** parts `videoFrames` (0..6, cut by the app evenly across the
clip, same formats/cap as `images`), `videoAudio` (0..1 m4a) and field `videoDuration`; one `visionFast` call over all
frames (`vision/read-answer-video.ts`), soundtrack transcript as context — no speech or Whisper down is NOT an error.
Stored as «Video: …» after photos; frames are not kept. New 400 `missing_video_frames`. Decision journal 2026-10-16.
- **Порядок:** merge → build → restart. Nothing else.
- **Проверка:** `pnpm --filter @gennety/bot exec vitest run src/public/routes/profiler-native-media.test.ts
  src/public/routes/profiler-native.test.ts`; on prod `curl -s -o /dev/null -w '%{http_code}' -X POST
  https://<api>/v1/me/profiler/answer/media` → 401 (not 404) — NB 2026-10-16: every `/v1/me/*` path answers 401
  before routing (even a made-up one), so this curl proves nothing; check the built `dist` for `answer/media` instead;
  then answer a live question from the app with one photo
  and `pm2 logs gennety-bot --lines 200 | grep profiler-media` shows the stored path, and the row's `answer_text`
  holds the description. Video: answer with a short clip → the row's `answer_text` holds one «Видео…»/clip description.
- **Откат:** `git revert` of the branch commit + restart (rows written stay ordinary text answers; uploaded photos stay
  under the user's prefix and are erased with the account).

**Deployed 2026-10-26 (was PENDING; production `23b0f3f7`, 06:31–06:35 UTC) 2026-10-15 — Pulse: behaviour analytics without tokens (MIGRATION `20261015120000_pulse_analytics`, additive; env; contract v2 of `/v1/client/events`).**
- **Итог 2026-10-26:** migration applied, code live; `CLIENT_EVENTS_ENABLED` / `ADMIN_READ_KEY` NOT set — no events stored yet. Mini App rebuilt and published.
Spec `docs/product/domains/pulse-analytics.md`, decision journal 2026-10-15. Analytics consent `users.analytics_opt_in`
(default false) set from the consent screens and `PUT /v1/me/analytics-consent`; `/v1/client/events` takes screen /
dwell / tap / seen events from iOS and the Mini App (`tma` auth) and stores nothing for a signed-in person without
consent. Nightly `pulse-rollup` (UTC `10 1 * * *`) fills `metric_days` / `insights`; `/admin/pulse/*` serves them;
`ADMIN_READ_KEY` reads GET `/admin/pulse/*` + `/admin/analytics/*` only (not weekly-matches). Admin retention cohort
maturity now uses the latest member (was the earliest — under-reported retention). Mini App build changes (consent
checkbox + tracker) — rebuild and upload the webapp. Demo: the demo bundle hides the checkbox and sends no events;
synthetic/test accounts are excluded from every metric. iOS: needs the Pulse iOS build for screen events; older
builds keep working (their ten event types are still accepted, but now only with consent).
- **Порядок:** `pnpm --filter @gennety/db db:deploy` (additive, before the restart — new code writes the new columns)
  → `pnpm db:drift-check` exit 0 → env: `CLIENT_EVENTS_ENABLED=true`, `ADMIN_READ_KEY=<openssl rand -hex 32>` (≥ 32
  chars, never equal to `ADMIN_API_KEY`), optional `PULSE_ROLLUP_CRON_SCHEDULE` / `PULSE_ROLLUP_ENABLED` → restart →
  webapp build + upload.
- **Проверка:** `curl -s -H "Authorization: Bearer $ADMIN_READ_KEY" https://api-admin.gennety.com/admin/pulse/brief`
  → 200 with `dataFreshness`; the same key on `/admin/users` → 403; after 01:10 UTC
  `pm2 logs gennety-bot --lines 300 | grep pulse-rollup` shows one run with `metricRows`. Pre-verified on PGlite
  (Postgres 17 + pgvector): trunk schema + `migration.sql` → `migrate diff --from-url` = empty; seeded events →
  rollup, brief, screens, journeys, funnels, consent withdrawal all ran on real SQL.
- **Откат:** `git revert` of the Pulse commits + restart; the tables and columns are additive and can stay.

**Deployed 2026-10-26 (was PENDING; production `23b0f3f7`, 06:31–06:35 UTC) 2026-10-15 — Waiting ladder + `EARLY_STAGE` (restart only: no migration, no contract change; env optional).**
Branch `waiting-ladder`. The no-match notice goes silent by default and writes only on days 4/7/10/21/45
without a pair (anchor: last dispatched match, else onboarding completion), one notice per step, nothing after
day 45 (ladder shortened the same day, founder); new copy `waitingNotice*` / `waitingPush*` in 5 locales (`noMatchThisWeekTier1/2/3` removed). New env
`EARLY_STAGE` — optional, **default ON when unset**: no pool-exhaustion auto-pause, early-stage wording on step 1
and in the agent's "why no match?" answer. Leave it unset for launch; set `EARLY_STAGE=false` later to bring the
28-day pause back. Existing `NoMatchNotice` rows count as "told", so nobody gets a burst on the first evening after
the deploy. Demo: unchanged (the demo bot does not schedule the no-match notice). iOS/Mini App: no contract change —
`match.none` push type, `/v1/countdown`, banner and `dropOutpacesNotices` untouched; only push title/body text
changes.
- **Проверка:** `pnpm --filter @gennety/bot exec vitest run src/services/no-match-notifier.test.ts
  src/services/product-playbook.test.ts` and `pnpm --filter @gennety/shared exec vitest run src/i18n.test.ts`; after
  the first evening drop `pm2 logs gennety-bot --lines 300 | grep "no-match-notify"` shows `waiting=` (most of the
  unpaired base) and only a few `notified`; no `[pool-exhaustion]` pauses while `EARLY_STAGE` is unset.
- **Откат:** `git revert` of the branch commits + restart (no data to undo; rows written carry `tier` 1–6 instead
  of weeks, read only by analytics).

**Deployed 2026-10-26 (was PENDING; production `23b0f3f7`, 06:31–06:35 UTC) 2026-10-15 — Founder video/voice notes retired (code only: no migration, no env, no contract change).**
The bot no longer sends any recorded founder media: the welcome-gift кружок (`ru.mp4`, before the first pitch) is
gone — the gift DM alone remains; the verification soft-skip voice note is replaced by a standalone text
(`verifySkipNudgeCaption` rewritten in all five languages, no longer says "listen to this 👆"). The already-dead
delete-freeze MP4s are deleted too. Assets removed: `apps/bot/src/assets/{welcome-gift,verify-skip,delete-freeze}/`.
Demo: unchanged. iOS/Mini App: no impact.
- **Проверка:** `pnpm --filter @gennety/bot test` green; on prod a new user's first pitch is preceded by the gift DM
  only (no кружок). Leftover asset files on the server (if the rsync doesn't `--delete`) are harmless — no code reads them.
- **Откат:** `git revert` of the commit.

**Deployed 2026-10-26 (was PENDING; production `23b0f3f7`, 06:31–06:35 UTC) 2026-10-13 — Performance wave «только безопасное» (code only: no migration, no env, no contract change).**
Commits `5d935472..278b6e83` + the lead's follow-up (37 agent commits: `/v1` read path, bot runtime/workers, compute and
external I/O, admin + Mini App). A plain restart ships it, but `main` also carries the PENDING blocks below with
migrations — deploy in their order (migrations before the restart), not this block alone. Fewer SQL per iOS poll
(e.g. `/v1/matches/current` 9 → 3–5, `/v1/countdown` 6 → 3, proxy-chat presence 3 → 1), no bot_sessions UPSERT for
an unchanged session, admin analytics at most 3 queries in the pool queue, referral card rasterised in the render
worker, drop scoring ~4× cheaper and yielding every 25 ms. Founder-visible: the four lifecycle-cadence jobs split
off `date-lifecycle` alert under their own names (`pre-date-safety`, `proxy-coordination`, `venue-selection-retry`,
`venue-time-lapse`); a new `[runtime] {json}` log line every 60 s (event-loop delay, chat queue, rss/heap; `warn` at
p99 ≥ 200 ms). Demo: unchanged (same code paths). iOS/Mini App: no contract change; the partner voice link on
`/v1/matches/current` is reused while ≥ 240 s of it is left (was minted per poll, TTL still 300 s); the Mini App
build changes (venue-change/ticket pollers, typed SDK calls) — rebuild and upload the webapp as usual.
- **Проверка:** `pnpm typecheck && pnpm lint && pnpm test` green (one known flake: `spotify-import.test.ts` top-tracks
  under the full run); after the restart `pm2 logs gennety-bot --lines 200 | grep "\[runtime\]"` shows a line a
  minute with `eventLoop.p99` well under 200 ms; no `[apns]` "transport" bursts after a single timeout; the admin
  dashboard loads as before.
- **Откат:** `git revert` of the range (no data to undo; in-process caches start empty).

**Deployed 2026-10-26 (was PENDING; production `23b0f3f7`, 06:31–06:35 UTC) 2026-10-13 — Dead ends, founder calls: block after the start, unreachable proposal, report a deleted partner (MIGRATION `20261013120000_former_matches`, additive).**
Branch `claude/dating-edge-cases-ihp2ur`, on top of the dead-end audit block below — ship together. A block after
`agreedTime` records the block and force-closes the proxy chat (no cancellation, no refunds, nothing to the blocked
side); the expiry sweep closes a proposal early when every silent side is Telegram-only with the bot blocked for
2h+; account deletion keeps `former_matches` traces so the survivor can report the deleted partner (onto the
tombstone, or onto the account they came back as). New table only; old code never reads it. **Migration before the
code restart** — the new deletion path writes the table. Demo: unchanged (the demo writes no tombstones, so no
traces). iOS: no contract change — `POST /v1/matches/:id/report` on a deleted partner's match now answers 204/409
instead of 403; `POST /v1/matches/:id/block` answers `dateCancelled: false` after the start.
**Legal:** `former_matches` (30 days) is a new retention line — the privacy policy text was not changed; founder's call.
- **Проверка:** `pnpm --filter @gennety/bot exec vitest run src/services/former-match.test.ts
  src/services/user-block.test.ts src/services/match-expiry.test.ts src/handlers/matching/report.test.ts`;
  `pnpm --filter @gennety/db exec prisma migrate status` shows `20261013120000_former_matches` applied; after a test
  deletion of an account with a recent match, `select count(*) from former_matches` grows by that match.
- **Откат:** `git revert` of the three commits; the table can stay (nothing reads it after a revert) or be dropped
  with `DROP TABLE former_matches`. Reports filed through it stay as ordinary orphan reports and follow the
  tombstone sweep.

**Deployed 2026-10-26 (was PENDING; production `23b0f3f7`, 06:31–06:35 UTC) 2026-10-13 — Dead-end audit fixes (code only, no migration, no env).**
Branch `claude/dating-edge-cases-ihp2ur`. Stall check-in at the venue step is asked again (claim accepts a stale stamp);
cancellations end the iOS date-day card and refresh the Telegram banner; after a partner's deletion the survivor's proxy
line / emergency reason / feedback get an answer (new i18n key `feedbackMatchGone`); Mini App calendar and venue board
stop polling on 404; hourly `recoverStrandedHandoffs` (in the ticket-expiry tick) finishes a mutual accept stuck in
`proposed` and opens the calendar for `negotiating` rows with no grid and no live gate; the Prime Time sweep refunds
`settled` passes on dead matches; the date-lifecycle tick isolates rows; `sendTicketOffer` only for `negotiating`.
Demo: unchanged. iOS: no contract change.
- **Проверка:** `pnpm --filter @gennety/bot exec vitest run src/services/stranded-handoff.test.ts
  src/workers/match-nudge.test.ts src/services/cancel-in-flight-matches.test.ts src/services/prime-time-purchase.test.ts
  src/handlers/date/date.test.ts`; after restart watch `pm2 logs` for `[stranded-handoff]` lines on the first
  ticket-expiry tick — each names a match that was genuinely stuck (expected: few or none).
- **Откат:** `git revert` of the branch commits; nothing to undo in data (recovery writes the same CAS the
  original paths write).

**Deployed 2026-10-26 (was PENDING; production `23b0f3f7`, 06:31–06:35 UTC) 2026-10-13 — Money audit fixes (code only, no migration, no env).**
Merged into `main` from `claude/amazing-cannon-y8a21a`. Wallet spend refunds keyed per spend row; cancellation refunds credited
inside the cancelling transaction (a failed credit now rolls the cancel back — emergency cancel surfaces it as an
error, the stall worker logs and retries next tick); Premium-settled slots not refunded; refund sweeps
(ticket-expiry, venue-change, Prime Time) now registered regardless of sales flags; venue/Prime Time refunds claim
the row before Stars move; wishlist purchase/refund fixes; App Store Premium refund subtracts only credited days;
`/v1/me/referral/claim` new accounts only (409 `not-eligible`). Demo: unchanged (no-charge rail).
iOS: `referral/claim` may now answer 409 `reason: "not-eligible"` for a finished account (was 200).
Same block, follow-up (decision 2026-10-13, second entry): every account deletion now leaves a bare tombstone
(keyed hashes only), and a returning identity gets no welcome/student/photo/video/promo gift; admin gains
`GET /admin/users/linked-groups` + `linkedAccounts` on the user card; App Store sandbox ticket purchases are capped at
3 per account (422 `sandbox_limit`, final) and their rows carry no `amountCents`. iOS: treat `sandbox_limit` like
every other final 422 (finish the transaction) — no build change needed if it already does.
**Legal — before or with this deploy:** privacy policy v4.3 (unpublished, already gating the Wishlist block) now
also discloses the deleted-account hashes (§7 purposes, §16 retention, deletion paragraph); regenerate the website
TSX (`scripts/legal-md-to-tsx.py`) from the current `legal/privacy-policy.md` before publishing v4.3.
- **Проверка:** `pnpm --filter @gennety/bot exec vitest run src/services/ticket-refund.test.ts
  src/handlers/matching/ticket-gate.test.ts src/services/appstore-wishlist.test.ts`; after restart
  `pm2 logs` shows `[cron] Ticket expiry / Venue-change refund / Prime Time refund ... scheduled` even with the
  features off.
  Follow-up: `pnpm --filter @gennety/bot exec vitest run src/services/former-account.test.ts
  src/services/linked-accounts.test.ts src/services/appstore-tickets.test.ts`; after a test deletion
  `select count(*) from safety_tombstones where status is null and strikes = 0` grows by the account's identities;
  `curl -H "Authorization: Bearer $ADMIN_API_KEY" https://api-admin.gennety.com/admin/users/linked-groups` → 200.
- **Откат:** `git revert` of the branch commits; no data to undo (ledger keys are the same `refund:match:…`).
  Bare tombstones written meanwhile are harmless after a revert (they restore nothing) and age out in 24 months.

**Deployed 2026-10-26 (was PENDING; production `23b0f3f7`, 06:31–06:35 UTC) 2026-10-13 — DB pool 10 + background-scan indexes (MIGRATION, additive).**
- **Итог 2026-10-26:** boot log `db pool connection_limit=10`; 0 pool errors after the restart.
Same branch as the block below, ship together. Migration `20261013120000_background_scan_indexes`: three plain btree
indexes (`users(status, status_message_id)`, `matches(peer_wait_message_id_a)`, `matches(peer_wait_message_id_b)`), no row
touched; order against the restart does not matter (the old code runs the same queries, slower). Pool: the bot now opens
up to `DB_CONNECTION_LIMIT = 10` connections instead of Prisma's 3 on the droplet, unless `DATABASE_URL` names its own
`connection_limit`. No env var to set. Demo: same code — the demo process gets 10 too.
- **Before deploying:** Supabase → Database → Settings → Connection pooling → Pool Size must be ≥ 15 for the prod
  project AND the demo project (10 for the bot + headroom for `db:deploy`, `psql`, scripts). If smaller, put
  `connection_limit=<Pool Size − 5>` into that deployment's `DATABASE_URL` first.
- **Apply:** `pnpm --filter @gennety/db db:deploy` (with `DATABASE_URL` exported — see the runbook), then `pnpm db:drift-check` → exit 0, then restart.
- **Проверка:** `pm2 logs gennety-bot --lines 200 | grep "db pool"` → `connection_limit=10`;
  `select indexname from pg_indexes where indexname in ('users_status_status_message_id_idx','matches_peer_wait_message_id_a_idx','matches_peer_wait_message_id_b_idx')` → 3 rows;
  no P2024 / `Too many connections` / `max clients reached` in the log.
- **Откат:** pool — add `connection_limit=3` to `DATABASE_URL` in `.env` + `pm2 restart gennety-bot --update-env` (no
  redeploy); indexes — harmless to keep; code revert works with them in place (`DROP INDEX` only if ever needed, and then
  the migration row must be resolved too).

**Deployed 2026-10-26 (was PENDING; production `23b0f3f7`, 06:31–06:35 UTC) 2026-10-13 — Background-job hardening: hangs, leaks, API latency (code only).**
Branch `claude/server-background-tasks-optimization-v4mykb`. No new env var, no new dependency; the migration and pool are the block above.
Behaviour visible to ops: a founder alert «завис» when a cron run stays in flight >30 min; hourly sweeps now fire at
:07/:13/:17/:23/:37/:43/:47 and stranded/no-match retries at :04/:08 past each quarter (env overrides still win);
iOS gets 503 + `Retry-After` instead of 500 on DB pool exhaustion (503 is already in the `/v1` contract).
Demo: same code; nothing demo-specific beyond capped driver maps.
- **Проверка:** after restart `pm2 logs gennety-bot --lines 200 | grep "\[cron\]"` shows the new minutes; no
  `[render] job … exceeded` / `stuck` lines in normal operation; a drop log still prints `Batch complete: … pairs=N`
  with N in line with the previous drops; `pnpm --filter @gennety/bot exec vitest run src/utils/guarded-tick
  src/services/render src/services/match-engine-pool.test.ts`.
- **Откат:** `git revert` of the branch commits; nothing persistent to undo.

**Deployed 2026-10-26 (was PENDING; production `23b0f3f7`, 06:31–06:35 UTC) 2026-10-13 — Dead-match refund recovery: hourly sweep + partner refund inside account deletion (code only).**
Merged into `main` 2026-10-13 with the money audit: the partner refund on account deletion is now done by the money
audit's in-transaction cancel refund (`claimOneMatch`); this branch's separate deletion loop was not carried over.
No migration, no env required (optional `DEAD_MATCH_REFUND_CRON_SCHEDULE`, default `30 * * * *`), no flag, no route.
New cron `dead-match-refund` re-runs the idempotent ticket / Prime Time refunds of matches cancelled 15 min…7 days
ago that a dead process never paid; account deletion credits the partner's ticket inside its transaction; a Prime Time
pass whose match was erased with an account goes to the founder bot for a decision (not refunded automatically).
iOS: no contract change. Demo: same code, founder feed off there.
- **Expect on first run:** possibly a few founder messages «🧾 Нужно решение: оплаченный вечерний пропуск…» for
  historical passes whose match was erased by an account deletion (each reported once, an hour after first seen).
  Any «🔁 Восстановлен потерянный возврат» means a refund really was lost before the deploy.
- **Проверка:** `pnpm --filter @gennety/bot exec vitest run src/services/account-deletion.test.ts src/services/cancel-in-flight-matches.test.ts`;
  with the test DB up, `pnpm test:integration` (includes `dead-match-refund-sweep.integration.test.ts`). After restart:
  `pm2 logs gennety-bot --lines 300 --nostream | grep -E "Dead-match refund recovery scheduled|dead-match-refund"`.
- **Откат:** previous release directory + restart. Persisted: ordinary `refund` ledger rows (real credits, keep them)
  and `refund_error` markers on `settled` passes, which nothing else reads.

**Deployed 2026-10-26 (was PENDING; production `23b0f3f7`, 06:31–06:35 UTC) 2026-10-13 — Simultaneous actions on one match: row locks + compare-and-set (code only).**
No migration, no env, no flag, no new route. What changes at runtime: the calendar save, the 48h stall cancel and the
venue board's "keep the original" now run as one `SELECT … FOR UPDATE` transaction on the match row
(`services/match-row-lock.ts`); venue finalization reruns once after a run that a second confirm joined; the venue-change
settle and expiry claims are pinned to the agreement fingerprint; the gate-expiry claim requires both slots empty; the
ticket offer arms only an untouched gate; wallet-spend refunds share one key per spend (`spend-refund:<ledger id>`);
the venue-change Stars refund claims the purchase row (`processing → refund_failed`) before calling Telegram.
iOS: no contract change — a save that loses to the partner's simultaneous lock now answers 200 with `agreedTime`
instead of 409 `stale_action`; a Mini App pin on a round that moved on answers 400 `wrong-state`.
Demo: same code; a puppet calendar save racing the visitor's now counts as acted instead of `calendar:wrong-state`.
- **Проверка:** `pnpm --filter @gennety/bot exec vitest run src/handlers/matching/scheduler.test.ts src/services/match-stall.test.ts`;
  with the test DB up, `pnpm test:integration` (includes `concurrency.integration.test.ts`). After restart:
  `pm2 logs gennety-bot --lines 300 --nostream | grep -E "left processing before its refund|run failed, rerunning|lock timeout"`
  should be empty or rare; `select count(*) from venue_change_purchases where status='refund_failed' and refund_error='refund in flight' and resolved_at < now() - interval '10 minutes'` → 0 (a non-zero row is a refund whose process died mid-call; the hourly sweep retries it).
- **Откат:** previous release directory + restart. Nothing persisted needs undoing: new ledger keys are plain
  `external_payment_id` strings, and `refund_failed` rows are exactly what the old sweep already retries.

**Deployed 2026-10-26 (was PENDING; production `23b0f3f7`, 06:31–06:35 UTC) 2026-10-11 — First-drop calibration window (MIGRATION, additive).**
Migration `20261011180000_first_drop_calibration`: `profiles.calibration_until TIMESTAMP(3)` nullable, no default,
no row rewritten — apply BEFORE the restart (the new code selects the column in the eligibility scan, the famine
notice, `/v1/countdown`, `/v1/pulse` and the agent context → P2022 without it). Env: `FIRST_DROP_CALIBRATION_HOURS`
(default 24; `0` disables, nothing else to set). Only accounts finishing onboarding AFTER the deploy get a window;
existing ones stay `NULL`. Copy: `noMatchThisWeekTier2` + `noMatchDiscountOffer` rewritten in 5 locales.
iOS: `searchPhase`/`firstDropAt` are optional in the spec — the app treats absence as `searching`.
Demo: same code; demo personas are pre-completed, so no window appears there.
- **Проверка:** `select count(*) from profiles where calibration_until is not null` → grows only with new
  onboardings; for a fresh account `GET /v1/countdown` → `"searchPhase":"calibrating"` and `firstDropAt` = the
  second 18:00 Kyiv after onboarding (or the next one if onboarding finished before 18:00 minus 24h);
  `pnpm --filter @gennety/bot exec vitest run src/services/first-drop-calibration.test.ts`.
- **Откат:** code revert is safe with the column left in place; `FIRST_DROP_CALIBRATION_HOURS=0` + restart turns the
  hold off without a revert (already-armed windows still expire on their own within 24h — to release them at once:
  `update profiles set calibration_until = null where calibration_until > now()`).

**Deployed 2026-10-26 (was PENDING; production `23b0f3f7`, 06:31–06:35 UTC) 2026-10-08 — «The Morning After», Date Wishlist, Premium без покрытия билета (миграция `20261012120000_date_wishlist_morning_after`).**
- **Итог 2026-10-26:** migration applied (`premium_ticket_cover_until` stamped 0 rows — no paid-up Premium); `WISHLIST_FEATURE_ENABLED=true` in `/opt/gennety/.env`; `MORNING_AFTER_ENABLED` and `WISHLIST_APPSTORE_ENABLED` stay OFF (cheat sheet not live; founder asked for the wishlist only). Legal gate met: gennety.com shows privacy v4.4 / terms v3.2 (website `1fa1491`).
Landed in main 2026-10-12 by merging `worktree-date-wishlist`; the migration was renumbered from `20261008120000` (it shared
that timestamp with the deployed `profile_music_providers` and sorted before `first_drop_calibration`) — same SQL.
Backend + Mini App + legal. Schema: additive columns (`matches.morning_after_*`, `mutual_interest_at`; `profiles.wishlist_*`;
`users.wishlist_hidden_at`/`wishlist_changed_at`, `premium_ticket_cover_until`) and tables `wishlist_items`, `wishlist_unlocks`, `web_lookup_cache`; ONE
data statement stamps `premium_ticket_cover_until = premium_until` for subscribers paid up at the moment it runs — so the
migration must run in the same window as the bot restart (the gate reads only the cover column from then on). New routes
`/v1/me/wishlist*`, `/v1/me/after-date*`; new crons ride the existing schedules (lifecycle tick step 2e, `wishlist-session`
on `PROFILER_CRON_SCHEDULE`). Flags, all default OFF: `MORNING_AFTER_ENABLED`, `WISHLIST_FEATURE_ENABLED`,
`WISHLIST_APPSTORE_ENABLED` (+ `WISHLIST_APPSTORE_PRODUCT_ID=date_wishlist_unlock`, `WISHLIST_UNLOCK_STARS=150`,
`WISHLIST_SEARCH_MODEL`, `WISHLIST_LOOKUP_TIMEOUT_MS`). Domain doc `docs/product/domains/morning-after-and-wishlist.md`;
decision journal 2026-10-08. **Ship only with the founder's go-ahead, and not before:**
1. the website shows privacy v4.3 / terms v3.1 (TSX ready, `LEGAL_DOCS_VERSION = 2026-10-08`);
2. Premium subscribers are told the ticket cover ends with their paid period — BEFORE their next renewal (Digital Content
   Directive Art. 19; Terms §11.4). The Premium copy (bot hub/DMs, Mini App card, agent playbook) already names the Date
   Wishlist as the headline benefit, so the copy release and `MORNING_AFTER_ENABLED` + `WISHLIST_FEATURE_ENABLED` must go on
   together;
3. for the App Store till: the `date_wishlist_unlock` consumable ($2.99 tier) approved in App Store Connect and an iOS build
   with the sheet released (iOS UI awaits the founder's approval page https://claude.ai/artifact/Uo9RGBjhRK9n4x95m7Cgvh).
- **Проверка:** `pnpm --filter @gennety/db exec prisma migrate status` (one pending) → `db:deploy` → `pnpm db:drift-check` = 0;
  `pnpm --filter @gennety/bot exec vitest run src/services/morning-after.test.ts src/handlers/matching/ticket-gate.test.ts`;
  after restart `GET /v1/app/config` carries `features.morningAfter`/`features.wishlist` (false until the flags);
  `SELECT count(*) FROM users WHERE premium_ticket_cover_until IS NOT NULL` = the number of paid-up subscribers at deploy.
  With the flags on: `GET /v1/me/after-date` → `{check,offers}`; a test pair with `agreed_time` yesterday 19:00 gets the
  11:00 push/DM; two «great» taps → both get «Взаимно» and the offer; `POST /v1/me/wishlist/lookup {"kind":"query","value":"Chloé perfume"}`
  answers candidates within ~20 s.
- **Откат:** flags off (instant, no data touched). Code: previous release directory. The migration is additive and stays;
  the cover column is harmless to old code (old code ignores it and covers every subscriber again — so a code rollback
  re-opens the free ticket for all subscribers until re-deployed).
- **Demo:** same code and flags; the demo bot has no Stars rail, so there the cheat sheet opens only with Premium.

**Deployed 2026-10-11 (was PENDING; production `3edf3b15`, 06:45–06:52 UTC) 2026-10-11 — KREDENS CAFE (Lviv) off in production AND demo (data write, no code).**
- **Итог 2026-10-11:** prod 5 rows → `active=false`, demo 5 rows → `active=false`; active left: 0 / 0 (`deploy-1011-photos.sh`).
Catalog files dropped it (DECISIONS 2026-10-11). In both databases: `UPDATE curated_venues SET active = false WHERE
place_id = 'ChIJu1c5V3LdOkcR9ThcQFao394'` (5 rows each, one per university; reversible — rollback sets `true`).
Until the new code is on the droplet its old `approved.json` still holds the rows — a manual `seed-venues:import`
there would bring them back active.
- **Проверка:** `select count(*) from curated_venues where place_id = 'ChIJu1c5V3LdOkcR9ThcQFao394' and active` → 0.

**Deployed 2026-10-11 (was PENDING; production `3edf3b15`, 06:45–06:52 UTC) 2026-10-11 — Rides with the next deploy: Mini App ticket perspective + Vibe Check catalog 62 (no migration).**
- **Итог 2026-10-11:** Mini App rebuilt and published (previous bundle `/var/www/dating-app.prev-20261011-064614`); `features.stylePicks=false`, catalog seed not run.
`a550608b` — `.ticket-float` keeps `transform-style: preserve-3d`, so the ticket's near edge tilts toward the viewer
(CSS only; the Mini App build ships with the deploy). `feat/vibe-check-shop` landed (`ca535938` and the three
commits before it): `priceEur` + badge `popular` in `GET /v1/me/style-picks`, `scripts/style-catalog.json` 62 items.
`STYLE_PICKS_ENABLED` stays off, so nothing changes for users; `pnpm seed-style:import --apply` only when the flag is
turned on (privacy policy must disclose the style picks first — see the 2026-10-08 Vibe Check block). Demo: same code.
- **Проверка:** `pnpm --filter @gennety/bot exec vitest run src/services/style-picks src/public/routes/style-picks.test.ts`;
  Mini App ticket screen: drag the ticket up — the lower edge comes out wider than the upper one.
- **Откат:** revert the commits; no data to restore.

**Deployed 2026-10-11 (was PENDING; production `3edf3b15`, 06:45–06:52 UTC) 2026-10-09 — Venue photos: audited curation of Google's ten photos per place (no migration).**
- **Итог 2026-10-11:** apply 329 places / 1662 rows / 0 skipped, second restart healthy; `check-venue-photo-curation` → all found 318, some missing 11, below 3 (re-audit) 0.
Bot only. `venue.ts` re-applies `VENUE_PHOTO_CURATION` to every Places answer, so the nightly re-validation keeps the
audited choice. To have it everywhere at once instead of over the ~9-day Kyiv cycle: deploy →
`pnpm --filter @gennety/bot exec tsx scripts/apply-venue-photo-curation.ts` (dry run) → `… --apply` (rewrites
`photo_refs` of the curated places only — since 2026-10-11 all 329, with 2–4 dishes after the venue shots; one Place
Details request each) → **restart the bot again** (the in-process
photo cache `${id}#${slot}@${width}` would otherwise keep yesterday's bytes per slot). iOS: no change; a phone keeps
showing a cached slot until the app restarts (memory cache keyed by path) or the next UTC day (disk cache keys on the
daily signed URL). Mini App board and date card pick it up on their next lookup. Demo: same code.
Ship only with the founder's go-ahead.
- **Проверка:** `pnpm --filter @gennety/bot exec vitest run src/services/venue-photo-curation.test.ts src/services/venue.test.ts src/services/venue-revalidation.test.ts src/services/venue-change.test.ts`;
  `pnpm --filter @gennety/bot exec tsx scripts/check-venue-photo-curation.ts` → "below 3 (re-audit): 0";
  after `--apply`, a curated place's card in the city guide opens on the photo its audit lists first (e.g. «Сенс»: the wide hall, not the crowd at a reading).
- **Откат:** revert the commits and restart the bot; the next nightly re-validation (or `apply` from the reverted code) restores Google's order.

**Deployed 2026-10-09 (was PENDING; production `dc1e2ccf`, 05:32–05:36 UTC) 2026-10-08 — Vibe Check: personal style picks for the iOS Shop (migration `20261008180000_style_picks`).**
Bot + one purely additive migration (`style_products`, `style_pick_sets`, `style_clicks`); old code never reads them,
so `db:deploy` may go before or after the restart. Then fill the catalog: `pnpm seed-style:import` (dry run) →
`pnpm seed-style:import --apply` (62 items since 2026-10-09, upsert on the slug). Since 2026-10-09 the response also carries `priceEur` (iOS shows it on the buy button) and badge kind `popular`. New env, both default OFF:
`STYLE_PICKS_ENABLED` (→ `features.stylePicks`; off → `GET /v1/me/style-picks` answers 204, no model call) and
`STYLE_PICKS_FREQUENT_PLACES_ENABLED` (keep off — founder rule 2026-10-04). `GET /v1/style/out/{itemId}` is live
regardless of the flag (redirect only; logs a click only for a signed link).
**Do NOT switch `STYLE_PICKS_ENABLED` on before the privacy policy discloses product recommendations with affiliate
links** — v4.2 says appearance tags are used "only" for matching and that there is no advertising profiling (decision
journal 2026-10-08). Demo: same code, flag off. iOS: the Shop's Vibe Check button reads `features.stylePicks`.
Ship only with the founder's go-ahead.
- **Проверка:** `pnpm --filter @gennety/bot exec vitest run src/services/style-picks src/public/routes/style-picks.test.ts src/services/music/ai-boundary.test.ts src/public/app-config.test.ts`;
  after deploy `pnpm --filter @gennety/db db:drift-check` → no drift; `SELECT count(*) FROM style_products WHERE active` → 35;
  `curl -s https://dating-api.gennety.com/v1/app/config | jq .features.stylePicks` → false;
  `curl -sI "https://dating-api.gennety.com/v1/style/out/kiehls-lip-balm-1"` → 302 with `utm_campaign=style_picks`.
- **Откат:** revert the commits and restart the bot; the tables may stay (nothing old reads them).

**Deployed 2026-10-09 (was PENDING; production `dc1e2ccf`, 05:32–05:36 UTC) 2026-10-08 — Music on the profile: Apple Music as the main provider, Spotify search only (migration `20261008120000_profile_music_providers`).**
Bot + one additive migration. `profile_music_tracks` gains `provider` / `track_id` / `track_url` / `storefront` / `isrc`
(backfilled from the Spotify columns, which become nullable and are no longer read). `MusicTrack` in the API is
provider-neutral (`provider`, `trackId`, `url`) and `PUT /v1/me/music` takes `{ tracks: [{ provider, trackId, storefront? }] }`
— no compatibility shim: the feature has never been on in production. New env (all three or none, boot refuses a partial set):
`APPLE_MUSIC_KEY_PATH`, `APPLE_MUSIC_KEY_ID`, `APPLE_MUSIC_TEAM_ID` — a MusicKit key from developer.apple.com → Keys → Media
Services (founder). With them set and `PROFILE_MUSIC_ENABLED=true`, `/v1/app/config` says `features.appleMusic: true`.
**Order: `db:deploy` BEFORE the bot restart** — the new process selects the new columns in `/v1/matches/current`.
Demo: the same code; no music flag there. iOS: the client that speaks the new shape lands with this (iOS journal 2026-10-08).
Decision journal 2026-10-08. Ship only with the founder's go-ahead.
- **Проверка:** `pnpm --filter @gennety/bot exec vitest run src/services/music src/public/routes/music.test.ts src/config.test.ts`;
  after deploy `pnpm --filter @gennety/db db:drift-check` → no drift; `curl -s https://dating-api.gennety.com/v1/app/config | jq .features`
  → `profileMusic` / `appleMusic` as configured; with the key set, one save from the app with an Apple Music song → the row has
  `provider = 'apple_music'`, `storefront`, `isrc`.
- **Откат:** revert the commits and restart the bot; the migration may stay (nullable columns and a unique index the old code ignores).

**Deployed 2026-10-09 (was PENDING; production `dc1e2ccf`, 05:32–05:36 UTC) 2026-10-07 — Premium: смена места «до двух раз» (Mini App + бот).**
Text only. The Mini App Premium screen (`apps/webapp/src/premium.ts`, `b3d`/`b3x`)
and the bot's Premium pitch (`packages/shared/src/i18n.ts`, `premiumPitch`) promised
free venue changes "as many times as you like"; the server allows two per date and
only until T-5h, Premium included. Needs the webapp bundle (`scripts/deploy-webapp.sh`;
demo — the same bundle) and a bot restart for the pitch. No schema or env change.
Decision journal 2026-10-07. Ship only with the founder's go-ahead. The «Premium после
покупки» bundle below is already on production (`f9648948`), so the webapp needs its own
deploy; the bot restart can ride with the PNG-cards bot release (`bd58c865`) below.
The same commit carries `?preview=purchase`
(preview only, never read inside Telegram).
- **Проверка:** `pnpm --filter @gennety/webapp typecheck`; on production open
  `premium.html?preview=offer&lang=ru` → «Бесплатная смена места» says «до двух раз»;
  in the bot, the Premium hub pitch's last bullet says «до двух раз за свидание».
- **Откат:** revert the commit and redeploy the webapp bundle / restart the bot.

**Deployed 2026-10-09 (was PENDING; production `dc1e2ccf`, 05:32–05:36 UTC) 2026-10-07 — Bot PNG cards: date card in Gennety Display, venue photo −3°, «Gennety» in the brand face; wish card without full stops (`bd58c865`, `1908ad59`).**
Bot only (production + demo, the same renderers); no schema, env or Mini App change. The date card's slogan
(800, 82 px, no full stops), venue name (700) and header word «Gennety» (800, 42 px) are set in Gennety Display —
before, Archivo Black had no Cyrillic and satori silently drew the slogan and venue name in thin Roboto. Venue photo
920×635 tilted −3°, butterfly lower and left. The venue-change wish card (same layout) reads «Her pick / Your move»,
no full stops (`1908ad59`). Every other card (expiry, proxy chat, referral, partner profile, locked
time) is byte-identical to production; the disabled rematch card is untouched. Approved by the founder 07.10 on the
comparison page. New files ride the standard bot rsync: `apps/bot/src/assets/fonts/GennetyDisplay-{Bold,ExtraBold}.ttf`.
- **Проверка:** `pnpm --filter @gennety/bot exec vitest run src/services/card-fonts.test.ts src/services/date-card`;
  on the host `pnpm tsx apps/bot/scripts/dev/verify-date-card-prod.ts --lang=ru --chat=skip --dump=/tmp` and look at
  the PNG: slogan and venue name heavy (not thin Roboto), «Gennety» in the same face as the slogan, photo tilted left;
  the same with `--slogan="Her pick\nYour move"` for the wish card (no full stops).
- **Rollback:** the previous bot release directory; nothing stored depends on it.
- **Demo:** identical — same renderers, mechanics unchanged; deploy both bots together.

**Deployed 2026-10-09 05:32–05:36 UTC — production `f9648948` → `dc1e2ccf` (whole `main`), music on the profile ON.**
Script `~/gennety-backups/deploy-1009-music.sh check|deploy` (outside the repo; this time the agent ran `deploy` itself
on the founder's «выкатывай»). Rode along: Music (Apple Music main, Spotify search only), Vibe Check code with
`STYLE_PICKS_ENABLED` off (catalog seed NOT run — only when the flag goes on, after the privacy policy), Premium
«до двух раз» (Mini App + bot pitch), bot PNG cards in Gennety Display.
- **Env added to `/opt/gennety/.env`:** `APPLE_MUSIC_KEY_PATH=/opt/gennety/keys/AuthKey_M7TUQFMKQ4.p8` (600, dir 700),
  `APPLE_MUSIC_KEY_ID=M7TUQFMKQ4`, `APPLE_MUSIC_TEAM_ID=ADWPKD5WZ7`, `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`
  (Spotify app «Gennety», Development mode, owner account needs active Premium — a lapse breaks search),
  `PROFILE_MUSIC_ENABLED=true`. `SPOTIFY_TOP_TRACKS_ENABLED` stays unset (off). No music key in `.env.local` / pm2 env.
- **Gates:** backup `prod-backup-2026-10-09T05-31-40Z.json` (62 tables, 2,650 rows); prod had all 20 migrations up to
  `20261007120000`, the two pending were ours; Rematch and Style Picks off; rsync dry run 72 files, 0 deletions.
- **Result:** live Apple Music catalog search and Spotify token + search from the server with the merged `.env` — 200
  before the restart; `db:deploy` applied 2 migrations, `db:drift-check` OK (5 foreign `canvas_*` tolerated);
  `profile_music_tracks` had 0 rows, `provider`/`track_id`/`track_url` NOT NULL, Spotify columns nullable; 3 style
  tables; pm2 online, restarts 7 → 7; `/v1/app/config` → `profileMusic=true appleMusic=true stylePicks=false`;
  `/v1/music/search` and `/v1/me/music` 401 without a token; Mini App pages 200; log clean, music refresh cron scheduled.
- **Rollback:** `/opt/gennety-prev-20261009-053259`, `/var/www/dating-app.prev-20261009-053259`,
  `/opt/gennety/.env.bak.20261009-053259` (restores env without the music keys); migrations can stay.
- **Demo:** not deployed.
- **iOS:** the client speaking the new music shape (`290d0b90`) can go to TestFlight; MusicKit is enabled on App ID
  `com.gennety.ios` (2026-10-09).

**Deployed 2026-10-07 06:30–06:33 UTC — production `6febc945` (+ Rematch-off files `7543d22c`) → `f9648948` (whole `main`).**
Script `~/gennety-backups/deploy-1007.sh check|deploy` (outside the repo; started by the founder — the agent's
auto-mode classifier refuses production deploys). Rode along: Profiler quick answers + «На потом» (migration
`20261007120000_profiler_quick_answers`, fixed before apply in `f9648948` — the first text had `option_ids NOT NULL`
and the drift gate would have stopped the deploy), calendar NULL-grid fix (demo had it since 10-05), Russian
partner-name declension in waiting statuses (`55057474`), Mini App city picker (Kyiv/Odesa/Dnipro) and
«Premium после покупки».
- **Gates:** backup `prod-backup-2026-10-07T06-18-23Z.json` (29 users); prod had all 20 migrations, the only
  pending one was ours; `REMATCH_FEATURE_ENABLED` not `true` in any env file nor pm2 env (stays off); rsync dry
  run 46 files, 0 deletions. Tests at `f9648948`: bot 6,497, shared 411, webapp 740 passed; typecheck clean.
- **Result:** `db:deploy` applied 1 migration, `db:drift-check` OK (5 foreign `canvas_*` tolerated); new columns
  nullable as in the schema; 55 existing `profiler_answers` kept (`option_ids = {}`); pm2 online, restarts 6 → 6;
  `/v1/ping` ok, `/v1/me/profiler` 401 without a token, calendar host pages incl. `premium.html` 200. Log after
  restart: only Telegram 403 «bot was blocked by the user» from fan-out.
- **Rollback:** `/opt/gennety-prev-20261007-063021`, `/var/www/dating-app.prev-20261007-063021`,
  `/opt/gennety/.env.bak.20261007-063021`; the three new columns can stay.
- **Demo:** not deployed (city picker and Premium bundle, Profiler code wait for a demo pass; demo is Telegram-only).
- **iOS:** the build with quick answers and «На потом» (iOS `55d7a17e` + `d4c7b8d6`) can now go to TestFlight.

**Deployed 2026-10-07 (production `f9648948`, 06:30–06:33 UTC; demo not deployed) 2026-10-07 — Mini App Premium: «Premium после покупки» (металл в воде).**
Webapp only (`scripts/deploy-webapp.sh`; demo — the same bundle): after `"paid"`
the offer dives "under water" and "Premium" surfaces as liquid metal letter by
letter, then "Done" → the active plate. No server, schema or env change; the
bot is untouched. Same motion as the iOS paywall (iOS `9b249424`). Commit
`846253d9`. Decision journal 2026-10-07. Ship only with the founder's go-ahead.
- **Проверка:** `pnpm --filter @gennety/webapp exec vitest run src/premium-reveal`;
  on production open `premium.html?preview=reveal&lang=ru` (no Telegram needed):
  the reveal plays over the mock offer, `&t=1.0` freezes the liquid phase,
  `&t=4` the set metal with «Активен до 24 ноября 2026 г.» and «Готово».
- **Откат:** redeploy the previous webapp bundle; nothing else changed.

**Deployed 2026-10-07 (production `f9648948`, 06:30–06:33 UTC; demo not deployed) 2026-10-07 — Profiler: быстрые ответы и «На потом» в приложении.**
Migration `20261007120000_profiler_quick_answers` (additive: enum
`profiler_answer_source`, `profiler_answers.option_ids` / `answer_source` /
`postponed_at`), then the bot. `GET /v1/me/profiler` gains `input` on questions
and `later`; `POST …/answer` accepts `optionIds`, `source`, `later`. Old iOS
builds ignore the new keys and never send them — safe to ship before the iOS
build; the iOS build needs this deployed. Telegram is unchanged. Decision journal
2026-10-07.
- **Проверка:** `pnpm --filter @gennety/shared exec vitest run src/profiler` and
  `pnpm --filter @gennety/bot exec vitest run src/public/routes/profiler-native src/services/profiler`;
  on production `GET /v1/me/profiler` without a token → 401; SQL after a day:
  `SELECT answer_source, count(*) FROM profiler_answers WHERE answered_at > now() - interval '1 day' GROUP BY 1;`
  and `SELECT count(*) FROM profiler_answers WHERE postponed_at IS NOT NULL AND answer_text IS NULL AND NOT skipped;`.
- **Migration fixed before any apply (2026-10-07):** the first version declared
  `option_ids TEXT[] NOT NULL`; Prisma keeps scalar lists nullable, so `db:drift-check`
  after `db:deploy` would have reported `DROP NOT NULL` (exit 2) and stopped the deploy.
  Now the DDL is `migrate diff` verbatim, checked on PGlite (old schema + migration =
  new schema, 812 columns/enums). Order: `db:deploy` → `db:drift-check` = 0 → restart.
- **Откат:** revert the commit; the columns can stay (nothing old reads them).
- **Демо:** same code; the demo bot is Telegram-only.

**Deployed 2026-10-07 (production `f9648948`, 06:30–06:33 UTC; demo not deployed) 2026-10-05 — Calendar NULL grid initialization.**
Deploy the shared scheduler backend fix: normalize SQL NULL `proposed_times`
before the existing grid-opening CAS. Already deployed and verified in demo;
no schema, env or static bundle change. See [demo release](./2026-10-05-calendar-null.md).

**Deployed 2026-10-07 (production `f9648948`, 06:30–06:33 UTC; demo not deployed) 2026-10-04 — Mini App city picker: Kyiv, Odesa and Dnipro only.**
Germany, Lviv and Kryvyi Rih are hidden from the list, search and geolocation
selection; the shared catalog remains intact. Odesa and Dnipro retain the
waitlist action with a borderless, softer “coming soon” badge. Requires the
static Mini App build to be released to production and demo; no bot restart,
schema or env changes. Demo has the same three-city picker; iOS is unaffected.
Verification: `pnpm --filter @gennety/webapp typecheck`, `lint` and `build` passed.
After release, check the three rows, hidden-city search and both waitlist badges.
Rollback: revert the change and release the static build again.


**Deployed 2026-10-04 (production + demo `6febc945`; see [release record](./2026-10-04-telegram.md)) 2026-10-04 — Портрет девушки в онбординге: продолжение руки (вариант 3).**
Обновлён только ассет `apps/webapp/src/gender/female.webp` и комментарий о его
подготовке. Для пользователей нужен выпуск статической сборки Mini App; БД,
env и бот не меняются. Демо использует тот же портрет. iOS содержит исправленные
@2x/@3x в своём `main`; до телефона правка доедет с новой сборкой приложения.
Проверки: 6 тестов экрана пола, typecheck, production build и визуальная проверка
настоящего экрана через dev-preview. Исходное лицо и плавные маски сохранены.
Откат — прежний портрет и повторная статическая сборка.

**Deployed 2026-10-04 (production + demo `6febc945`; see [release record](./2026-10-04-telegram.md)) 2026-10-04 — Profiler: контекстные вопросы вместо еженедельных повторов, карточка контекста над вопросом.**
Код бота и `@gennety/shared`, без миграций и env (новые вопросы — экземпляры с id `<f|m>_ctx:<семья>:<ключ>` в
существующей `profiler_answers`). Решения — журнал решений 2026-10-04 (две записи). Контракт `/v1/me/profiler`
расширен аддитивно (`question.context`); старые сборки iOS поле не читают и показывают текст вопроса как раньше.
- **Что изменится на проде сразу после рестарта:** еженедельные повторы «планы на выходные» / «лучшее за неделю» /
  «что смотришь» прекращаются, первые два вопроса и «общие интересы» уходят из банка (их старые ответы перестают
  попадать в промпты айсбрейкеров — так и задумано). Открывающий вопрос партии может быть контекстным (не больше 2 в
  неделю): «свежая тема» перед назначенным свиданием (6–72 ч), «тот же формат?» через 2–21 день после подтверждённого
  свидания, «похоже, твой формат — …» при 2+ свиданиях одного впечатления, продолжение своего плана через 30 дней,
  перепроверка через 60 дней. В Telegram карточка — цитата над вопросом; «свежая тема» переписывает ещё не раскрытый
  совет Wingman о человеке (один вызов модели на ответ).
- **Выкат:** rsync кода + `pm2 restart gennety-bot`; Mini App не меняется. От порядка других блоков не зависит.
- **Проверка:** `pnpm --filter @gennety/shared exec vitest run src/profiler` и
  `pnpm --filter @gennety/bot exec vitest run src/services/profiler src/services/wingman src/public/routes/profiler-native`;
  на проде — `GET /v1/me/profiler` без токена → 401; SQL «после» через сутки:
  `SELECT split_part(question_id, ':', 2) AS family, count(*) FROM profiler_answers WHERE question_id LIKE '%\_ctx:%' GROUP BY 1;`
  — семьи появляются, на человека за неделю не больше двух строк.
- **Откат:** вернуть коммит и рестарт. Строки `…_ctx:…`, записанные новым кодом, старый код не узнаёт и молча
  пропускает (`profilerQuestionById` → undefined): живой контекстный вопрос у приложения освобождается веткой
  «вопроса нет в банке», у Telegram — стоп-таймером через 6 ч.
- **Демо:** демо-бот использует тот же Profiler — поведение то же.
- **iOS:** карточка над вопросом — сборка iOS с `ProfilerQuestionContext` (тот же заход, `main` iOS); без неё вопрос
  показывается без карточки. Текст самодостаточен у «сигнатуры» и перепроверки; «свежая тема» и «формат» без
  карточки теряют, о каком свидании речь, а продолжение («Получилось начать — или пока откладываешь?») — сам
  предмет: тексты укорочены под карточку (2026-10-04, кадры стенда iOS) — выкатывать бэкенд вместе со сборкой или
  принять, что у пользователей старой сборки продолжения будут непонятны. Продолжения и перепроверки пойдут сразу
  после выката у всех, кто ответил на исходный вопрос больше 30 / 60 дней назад (по одному в партию, до двух в неделю).

---

**Deployed 2026-10-04 (production + demo `6febc945`; see [release record](./2026-10-04-telegram.md)) 2026-10-03 — APNs: доставка и sandbox-, и production-токенов с одного сервера.**
Только код бота (`apps/bot/src/services/apns.ts`): на `BadDeviceToken` один повтор на втором хосте Apple, подошедший
хост запоминается для токена в памяти; токен стирается, только если отказали оба хоста. Без миграций, без env,
без правки iOS и контракта `/v1`; от порядка других блоков не зависит. Решение — журнал решений 2026-10-03.
- **Выкат:** только рестарт бота (rsync кода + `pm2 restart gennety-bot`), Mini App не меняется.
- **Env (по желанию, не обязательно для этого блока):** к выходу в App Store — `APNS_ENVIRONMENT=production`, чтобы
  первый запрос шёл на хост большинства токенов.
- **Проверка:** `pnpm --filter @gennety/bot exec vitest run src/services/apns.test.ts` (блок «sandbox / production
  token routing»); на проде — пуш на сборку из Xcode и на сборку из TestFlight доходят оба, `pushToken` у обоих
  после пуша не обнулён.
- **Откат:** вернуть `apns.ts` из предыдущего коммита и рестарт.
- **Демо:** не затрагивается (APNs только у iOS).
- **iOS:** изменений не требует.

---

**Deployed 2026-10-02 — выкат A/B/C: прод `c372883f` (+ знак `f60f27b2`) → `52ab95f6` (весь `main`), 22:09–22:18 UTC.**
Скрипт `~/gennety-backups/deploy-abc-1002.sh a|b|c` (вне репо), по «Порядку» ниже. Бэкап до: `prod-backup-2026-10-02T22-08-09Z.json`
(28 users, 68 таблиц; таблицы мероприятий пусты). Гейты скрипта: бэкап < 6 ч; набор применённых миграций ровно под заход
(из `_prisma_migrations`); удаления rsync — только пути из git известных коммитов; `*.brand-backup-*` исключён (на
сервере лежит копия знака от 09-28).
- **A** `a4ac094d` — `db:deploy` (`user_block_reason`) → drift OK → рестарт `online 1 → 1`.
- **B** `c1644d50` — гейт мероприятий `{0,0,0,0}`; «до»: `ai_memory_export_preference` declined 1 / undecided 27, онбординг со
  старыми инструкциями 0, `negotiating` с предложенными слотами 0 → рестарт `online 2 → 2` → `db:deploy` трёх миграций
  (`drop_launch_events`, `retire_external_profile_import`, `time_agreement_activity`) → drift OK; `events` = NULL, колонок
  `ai_memory_export%` 0, `time_agreement_activities` есть; `/v1/events` → 404.
- **C** `52ab95f6` — «до»: 6 сообщений / 1 человек → `db:deploy` (`chat_sessions`) → drift OK → рестарт `online 3 → 3`;
  сообщений без чата 0, чатов 1; `/v1/date-map` без токена → 401.
Mini App пересобрана и залита на каждом заходе (страницы 200). **Проверка онбординга насквозь** (`~/gennety-backups/
deploy-verify-1002.sh`: синтетический мобильный аккаунт `findOrCreateMobileUserByPhone` + `signAccessToken`, живой API
`:3101`, затем `deleteUserAccount`): согласие → `conversational`; город `ua:kyiv` 200; `GET /interview` → `messages 0`,
`basics.complete false` (iOS по `basicsPending` показывает экраны анкеты — «Повторить» больше нет); `POST /basics` →
complete + вопрос об увлечениях; ответ → вопрос о партнёре; `photos/continue`, `chat/sessions`, `date-map`,
`profile-gaps`, `me/verification` — 200; аккаунт удалён. Фото и голосовая визитка не проверены (фото проходят проверку
лица; финал шлёт уведомление основателю). **Демо НЕ выкачено** (Mini App-блоки с `pnpm demo:deploy` — только прод).
**Откат:** снимки `/opt/gennety-prev-20261002-220906` (A), `…-221224` (B), `…-221556` (C), Mini App `/var/www/dating-app.prev-<те же>`;
миграции B односторонние (данные — из бэкапа).

---

**[ВЫПОЛНЕН 2026-10-02 — см. блок «Deployed 2026-10-02» ниже] ПОРЯДОК ВЫКАТА A/B/C (записано 2026-09-26 при посадке трёх забытых веток на ствол) — читать до любого PENDING ниже.**
В очереди четыре миграции (с 2026-09-30 — пять, пятая `20260930120000_chat_sessions` — выкат C в п. 5), и у них
противоположные требования к порядку:
- `20260926120000_user_block_reason` — аддитивная; новый код пишет колонку при каждом блоке → `db:deploy` ДО рестарта;
- `20260926200000_drop_launch_events` и `20260926200100_retire_external_profile_import` — деструктивные; работающий
  код читает то, что они удаляют (джойн `events`, колонки `users.ai_memory_export_*` в каждом чтении `user`) →
  `db:deploy` только ПОСЛЕ рестарта на новом коде;
- `20260926200200_time_agreement_activity` — аддитивная; новый код переживает её отсутствие (P2021 в лог, без отказов).

`prisma migrate deploy` применяет всё ожидающее разом, а скрипт `~/gennety-backups/deploy-*.sh deploy <коммит>` делает
`db:deploy` ДО рестарта — поэтому весь набор одним обычным прогоном скрипта катить НЕЛЬЗЯ. Порядок:
1. Бэкап прод-БД; SQL «до» из блоков Launch Events и Magic Prompt ниже (таблицы мероприятий пусты; сколько строк
   перепишет чистка импорта).
2. **Выкат A** — ствол ДО посадки (`a4ac094d`) обычным прогоном скрипта: `db:deploy` применит только
   `user_block_reason`, затем рестарт. Если A уже прошёл отдельно — пропустить.
3. **Выкат B** — ствол с посадкой: код + сборка Mini App + рестарт БЕЗ `db:deploy`, сразу следом `db:deploy` (три
   миграции в порядке имён) и `migrate status` → up to date. Окно между рестартом и миграцией безопасно: новый код не
   знает удаляемых таблиц и колонок, а без `time_agreement_activities` только пишет предупреждения. Для B нужен режим
   скрипта «рестарт, потом миграции» или ручные шаги — обычный прогон здесь неверен.
4. Проверки после выката — в каждом блоке ниже.
5. **Выкат C (добавлено 2026-09-30)** — чаты агента, миграция `20260930120000_chat_sessions` (аддитивная + бэкфилл).
   Требование ОБРАТНОЕ, чем у B: `db:deploy` ДО рестарта (новый код читает `messages.session_id` в `/v1/chat/history` и
   пишет в `chat_sessions` — без миграции чат приложения отвечает 500). Поэтому B катится на коммите ДО посадки чатов
   (`c1644d50` — ствол, от которого ветвились чаты, — или любой коммит ствола до коммита чатов), а C — любым коммитом
   после, ОБЫЧНЫМ прогоном скрипта (миграции, потом рестарт). Если B
   всё же катится коммитом, в котором уже есть чаты, окно между рестартом и `db:deploy` ломает чат приложения — держать
   его секундами и после выката выполнить починку из блока C ниже. Подробности — блок «чаты агента» ниже.

**iOS:** для выкатов A и B правок не требуется; сборке iOS с чатами (новый экран истории) нужен выкат C.

---

**Deployed 2026-10-04 (production + demo; catalog approved and reconciled, see [release record](./2026-10-04-telegram.md)) (2026-10-02) — Très Branché удалён из каталога Киева (DECISIONS 2026-10-02).**
Файлы каталога и витрина — в `main`. **Запись данных — выполнена на проде и демо 2026-10-04 после явного согласия основателя. Исторический план:** удалить строки `curated_venues` с
`place_id = 'ChIJ6ZKeqVnO1EARYnOXe-r0swY'` (5 на базу, по копии на вуз; координаты 50.4488, 30.5122) —
`deleteMany` из `/opt/gennety` и `/opt/gennety-demo` тем же способом, что выключение La Coupole в
`~/gennety-backups/deploy-showcase.sh`, предварительно сохранив строки в JSON (откат — `createMany`
из него). Внешних ключей на таблицу нет. Пока код не выкачен, на дроплете старый `approved.json` с
этими строками — ручной `seed-venues:import` там вернул бы их. Витрина: выбор, которого нет в базе,
выпадает сам — после удаления строк Très Branché исчезает и со старым кодом.
Проверка: `select count(*) from curated_venues where place_id = 'ChIJ6ZKeqVnO1EARYnOXe-r0swY'` → 0.
**Плюс ALTO в premium** (`ChIJ3bKJRaLP1EARiU6B6J-5siI`, 5 строк в `approved.json`): в базы попадёт только
импортом каталога (`seed-venues:import`, upsert по `universityDomain` + `placeId`) — после выката кода, когда на
дроплете новый `approved.json`; проверка — `count(*) … where place_id = 'ChIJ3bKJRaLP1EARiU6B6J-5siI' and active` → 5.
Пункт витрины ALTO без строк в базе просто выпадает — ошибки нет.
**Плюс 2026-10-03 — ещё пять мест удалить так же** (прод и демо, `deleteMany` по `place_id` с сохранением строк в
JSON): `ChIJmXMfBxHP1EARTERJS0iRjk0` (CAPULETI), `ChIJG_R5BxfS1EARkyPslwP59vs` (Prynada Ukrainian Cafe),
`ChIJy3gqpUvP1EARWs4eCSGAkxg` и `ChIJGWt6D0bP1EARZH8fF_Hozlo` (две Чорноморки), `ChIJ85hE68vN1EARS0XiBKJmu04`
(Trullo D'oro Cafe). Проверка — `count(*)` по этим `place_id` → 0.
**iOS:** не затрагивает. **Демо:** та же запись.

---

**Deployed 2026-10-02 (was PENDING; выкат A/B/C, прод `52ab95f6`) (2026-10-02) — Scratch Map снят, `GET /v1/date-map` — карта подтверждённых свиданий (DECISIONS 2026-10-02).**
**Рестарт бота + пересборка Mini App:** без миграции, env, флагов и зависимостей. От порядка A/B/C выше не зависит.
Что меняется на проде: `/v1/scratch`, `/v1/scratch/ping`, `/v1/scratch/opt-in` удалены (404); новая ручка
`GET /v1/date-map` (JWT или `tma`) — только чтение `matches` + `curated_venues`; Date Bump больше не пишет в
`user_scratch_maps`; доска смены места берёт «уже были» из посещённых свиданий. Mini App: туман и тумблер с канвы
сняты. **В БД ничего не пишется и не удаляется** — `user_scratch_maps` и `users.scratch_map_opt_in` остаются как
есть до отдельного решения основателя об удалении (деструктивная миграция, правило 5).
**Демо:** `GET /v1/date-map` отвечает `confirmedDates: 0` — демо не пишет `dateAttended*` (Bump недостижим).
**iOS:** старые сборки зовут `/v1/scratch` из настроек и канвы — получают 404, обе ошибки клиент глотает
(`CanvasModel` `loadScratchMap`/`pingScratch` — `try?`); как выглядит экран «Scratch Map» в настройках старой сборки
после 404 — не проверено (TestFlight-сборки обновятся сборкой с картой свиданий, где экрана нет).
Сборке iOS с разделом «Карта свиданий» в профиле выкат нужен; до него раздел не появляется.

Проверка после выката (JWT тестового аккаунта iOS):

```sh
curl -s -o /dev/null -w '%{http_code}\n' https://dating-api.gennety.com/v1/scratch   # 404
curl -s -H "Authorization: Bearer $JWT" https://dating-api.gennety.com/v1/date-map   # {"confirmedDates":…,"places":[…],"vibes":[…]}
psql "$DATABASE_URL" -c "select max(updated_at) from user_scratch_maps;"            # не растёт после выката
```

**Откат:** предыдущий коммит, рестарт, пересборка Mini App — схема не менялась.

---

**Deployed 2026-10-02 (was PENDING; выкат A/B/C, прод `52ab95f6`) (2026-10-01) — фото и проверка: `checking` в `GET /v1/me/verification`, `POST /v1/me/photos/remove`, пол удаления только у `active`, `photos_required` ниже минимума (DECISIONS 2026-10-01).**
**Только рестарт бота:** без миграции, env, флагов и зависимостей; Mini App не пересобирать. От порядка миграций
A/B/C выше не зависит — едет с любым заходом (A/B/C), в который попадёт коммит. Что меняется на проде:
`GET /v1/me/verification` добавляет `checking` (реестр запусков проверки лица в памяти процесса — после рестарта
пуст, это верно: запуски рестарт не переживают); новая ручка `POST /v1/me/photos/remove` `{paths}` (только JWT);
`DELETE /v1/me/photos/:index` больше не отказывает онбордингу после выхода со стадии фото — 409 `photo_minimum`
только у `active`; начало проверки (`native-init` и Mini App проверки) отвечает `photos_required` при 1–3 фото, а не
только при нуле. Пишет в БД то же, что DELETE: `profiles.photos` и выровненные массивы.
**Демо:** те же ручки, то же поведение (демо-проверка тоже отмечается в реестре).
**iOS:** старые сборки не ломаются (`checking` — лишнее поле, новую ручку не зовут). Сборке iOS с мультивыбором фото
и честным «проверяем» выкат нужен; до него `POST /v1/me/photos/remove` отвечает 404, а `checking` отсутствует.

Проверка после выката (JWT тестового аккаунта iOS):

```sh
curl -s -H "Authorization: Bearer $JWT" https://dating-api.gennety.com/v1/me/verification | jq
# → 200 {"status":"…","checking":false}
curl -s -o /dev/null -w '%{http_code}\n' -X POST -H "Authorization: Bearer $JWT" -H 'Content-Type: application/json' \
  -d '{"paths":[]}' https://dating-api.gennety.com/v1/me/photos/remove                    # → 400 (invalid-paths)
curl -s -X POST -H "Authorization: Bearer $JWT" -H 'Content-Type: application/json' \
  -d '{"paths":["no-such-photo.jpg"]}' https://dating-api.gennety.com/v1/me/photos/remove | jq '.photos | length'
#   → 200, список без изменений
```

**Rollback:** `git revert` коммита + рестарт бота; схема не менялась. Сборка iOS после отката получает 404 на
`POST /v1/me/photos/remove` и не видит `checking`.

---

**Deployed 2026-10-02 (was PENDING; выкат A/B/C, прод `52ab95f6`) (2026-10-01) — `GET /v1/me/profile-gaps`: незаполненные пункты профиля для подсказки «Сегодня» (DECISIONS 2026-10-01).**
**Только рестарт бота:** без миграции, env, флагов и зависимостей; Mini App не пересобирать. От порядка миграций
A/B/C выше не зависит — едет с тем заходом, в который попадёт коммит. Ручка новая и только читает: один запрос
пользователя (профиль + id голосовой записи) и при `PROFILE_MUSIC_ENABLED=true` один `count` треков; в БД ничего не
пишет. Попутно `GET /v1/radar/state` берёт свои ворота из общего `services/type-radar-availability.ts` — ответ тот же.
Пункты `music` / `voice` / `type_radar` / `video` появляются только при включённых `PROFILE_MUSIC_ENABLED` /
`VOICE_PROMPT_ENABLED` / `TYPE_RADAR_ENABLED` / `PROFILE_VIDEO_API_ENABLED`; `reward: "ticket"` — только у `video`
(бонус за видео не получен и `TICKET_FEATURE_ENABLED`), у `photos` награды нет (бонус за фото приложение не выдаёт).
**Демо:** та же ручка, то же поведение.
**iOS:** старые сборки ручку не зовут. Сборке iOS с подсказками профиля (план «Сегодня», этап C) выкат нужен; до него
она получает 404 и подсказок не показывает.

Проверка после выката (JWT тестового аккаунта iOS):

```sh
curl -s -H "Authorization: Bearer $JWT" https://dating-api.gennety.com/v1/me/profile-gaps | jq
# → 200 {"gaps":[...]} — kind только из video, photos, music, looking_for, age_range, about, interests, voice,
#   type_radar, major, в этом порядке; у photos есть remaining и нет reward; у video reward "ticket", пока бонус
#   за видео не получен. Пустой профиль после онбординга почти наверняка содержит "about" (заготовка онбординга).
curl -s -o /dev/null -w '%{http_code}\n' https://dating-api.gennety.com/v1/me/profile-gaps   # → 401 без токена
```

**Rollback:** `git revert` коммита + рестарт бота; в БД ничего не пишется. Сборка iOS с подсказками после отката
получает 404 и просто не показывает их.

---

**Deployed 2026-10-02 (was PENDING; выкат A/B/C, прод `52ab95f6`) (2026-10-01, ночь) — аудит текстов: Mini App + бот (`1fc84c42`; DECISIONS 2026-10-01).**
Без миграций. **Mini App:** `./scripts/deploy-webapp.sh` + `pnpm demo:deploy` (едет вместе с блоками Mini App ниже).
**Бот:** нужен рестарт бота на коммите не раньше `1fc84c42` — тексты живут в `packages/shared/src/i18n.ts`; рестарт
идёт в общем выкате по порядку вверху файла (A/B/C), отдельного требования к миграциям нет.
**Проверка:** Mini App — новый аккаунт: заголовки ворот крупные и жирные, у «Выбери язык» нет подзаголовка,
согласие «Прежде чем начать»; анкета — на маленьком телефоне фото предпочтения не наезжают на заголовок. Бот —
/start: первая строка «*Привет! Это Gennety*» жирная, звёздочек в тексте не видно; памятка перед свиданием —
подзаголовки пунктов жирные.
**Rollback:** `git revert 1fc84c42` и тот же прогон.

---

**Deployed 2026-10-02 (was PENDING; выкат A/B/C, прод `52ab95f6`) (2026-10-01, вечер) — Mini App: анкета «основ» без рывков (`ead97137`, `30eac0f2`; DECISIONS 2026-10-01).**
**Только Mini App**, без миграций и без рестарта бота: `./scripts/deploy-webapp.sh` + `pnpm demo:deploy`; едет вместе
с блоками Mini App ниже одним прогоном. Меняются `onboarding.tsx`, `onboarding-basics.tsx`, `onboarding.css`,
`keyboard-viewport.ts` — одна живая сцена онбординга, клавиатура на `transform` + `viewportChanged`, плитка цели на
`clip-path`, один `selectionChanged` на выбор.
**Проверка на телефоне в Telegram** (headless этого не видел): новый аккаунт → имя: клавиатура поднимает «Продолжить»
одним ходом, без подскока; возраст: заголовок и число не растут после ухода клавиатуры; пол → предпочтение → цель:
выбор без замирания, одна вибрация на касание; вернуться «назад» с темы на город — поиск сохранил набранное.
**Rollback:** `git revert 30eac0f2 ead97137` и тот же прогон.

---

**Deployed 2026-10-02 (was PENDING; выкат A/B/C, прод `52ab95f6`) (2026-10-01, позже) — Mini App: Gennety Display на резкости 50 (DECISIONS 2026-10-01).**
**Только Mini App**, тот же путь, что у блока ниже (`./scripts/deploy-webapp.sh` + `pnpm demo:deploy`), и едет
вместе с ним: в стволе это те же три файла `GennetyDisplay-*.woff2`, перерезанные из Geologica `SHRP` 50 вместо
100 (имена, `@font-face` и веса прежние, ~24,8 КБ каждый). Если блок ниже уже выкачен отдельно — повторить тот же
прогон; Vite даст файлам новые хеши, так что телефон с закэшированным старым шрифтом получит новый.
**iOS:** тот же шрифт в iOS-стволе — выходит с ближайшей сборкой приложения, от выката сервера не зависит.
Проверка — команды блока ниже (три файла, 200, immutable); глазами: в карточке места длинное название с «С»
(«Кафе «Старое место»») может уйти на вторую строку — известное следствие более широкой «С», а не поломка выката.
**Rollback:** `git revert` коммита и тот же прогон.

---

**Deployed 2026-10-02 (was PENDING; выкат A/B/C, прод `52ab95f6`) (2026-10-01) — Mini App: заголовки на Gennety Display вместо Space Grotesk (у того нет кириллицы) (DECISIONS 2026-10-01).**
**Только Mini App**: нет схемы, env, флагов и изменений сервера — дифф это `apps/webapp/**` плюс документация.
Путь **Deploy Mini App Only** (`./scripts/deploy-webapp.sh`), `pm2 restart` не нужен; обязательно ещё
`pnpm demo:deploy` — демо собирает свой бандл из того же исходника (поведение в демо то же, что в проде).
Независим от порядка миграций выше: можно выкатить отдельно или вместе с любым заходом. До выката на проде
по-прежнему смешанные заголовки (латиница Space Grotesk + кириллица запасным шрифтом) на страницах билета,
магазина билетов, Date Terminal, Type Radar и смены места. В бандле появляются три файла
`assets/GennetyDisplay-{SemiBold,Bold,ExtraBold}-<hash>.woff2` (~24,6 КБ каждый; качаются только нужные странице
веса); Caddy уже отдаёт `*.woff2` как immutable — правка Caddyfile не нужна.
**iOS:** не затронут.

Проверка после выката:

```sh
./scripts/deploy-webapp.sh
pnpm demo:deploy
curl -s https://dating-calendar.gennety.com/ticket.html | grep -c 'Space+Grotesk'          # 0
CSS=$(curl -s https://dating-calendar.gennety.com/ticket.html | grep -o 'assets/ticket-[^"]*\.css' | head -1)
curl -s "https://dating-calendar.gennety.com/$CSS" | grep -o 'assets/GennetyDisplay-[A-Za-z]*-[^)]*\.woff2' | sort -u
#   → три файла; каждый: curl -sI …/<файл> → 200, content-type font/woff2, cache-control … immutable
# На телефоне (Telegram, язык uk): Date Terminal / билет — «Ти на місці», «Це метч», корешок «ВХІД» одним шрифтом.
```

**Rollback:** `git revert` коммита и снова `./scripts/deploy-webapp.sh` + `pnpm demo:deploy`.

---

**Deployed 2026-10-02 (was PENDING; выкат A/B/C, прод `52ab95f6`) (2026-09-30, ночь) — нативный шаг фото открыт до «Продолжить»: `POST /v1/onboarding/photos/continue`, `PUT /v1/me/photos/order`, лимит загрузок 30/ч (DECISIONS 2026-09-30, ночь).**
**Только рестарт бота:** без миграции, env, флагов и зависимостей; Mini App и Telegram не затронуты (обе ручки — только
JWT, `/v1/me/photos` зовёт только натив). Едет вместе с двумя блоками анкеты ниже (тот же день) и с iOS той же даты:
её менеджер фото зовёт обе новые ручки, а без выката шаг фото закрывался бы сам на четвёртом фото. Старые сборки iOS
не ломаются: их «Продолжить» шлёт слово в чат, и коллектор на ≥ 4 фото идёт дальше. Пишет в БД: `profiles.photos` и
выровненные с ним массивы (порядок), `onboarding_progress.completed_fields` (`photos` на выходе со стадии).
**Демо:** те же ручки.

Проверка после выката (JWT тестового аккаунта iOS на шаге фото, ≥ 4 фото):

```sh
curl -s -H "Authorization: Bearer $JWT" https://dating-api.gennety.com/v1/onboarding/interview \
  | jq '{expectingPhoto, photoCount, hint: .uiHint.control}'
# → expectingPhoto true и после 4 фото, hint photo_upload
curl -s -X PUT -H "Authorization: Bearer $JWT" -H 'Content-Type: application/json' \
  -d '{"order":[1,0,2,3]}' https://dating-api.gennety.com/v1/me/photos/order | jq '.photos | length'
# → 4 (первые два поменялись местами); '{"order":[0]}' → 409 photos_changed
curl -s -X POST -H "Authorization: Bearer $JWT" https://dating-api.gennety.com/v1/onboarding/photos/continue \
  | jq '{expectingPhoto, question}'
# → expectingPhoto false, question — следующий вопрос (голос) или финал
```

**Rollback:** `git revert` коммита + рестарт бота (вместе с iOS той же даты). Порядок фото, уже заданный людьми, остаётся
валидным — это те же выровненные массивы.

---

**Deployed 2026-10-02 (was PENDING; выкат A/B/C, прод `52ab95f6`) (2026-09-30, ночь) — прокси-чат: присутствие («в сети», «печатает…») и долгий опрос `GET …/chat?after=`, `POST …/chat/presence`, `thread-id` у пушей прокси-чата (DECISIONS 2026-09-30).**
**Только рестарт бота:** без миграции, env, флагов и зависимостей; Mini App не пересобирать. От порядка миграций A/B/C
выше не зависит — едет с тем заходом, в который попадёт коммит. Что меняется: у `ProxyChatState` два новых поля
(`partnerPresence`, `version`); `GET /v1/matches/{id}/chat` с `?after=` держит запрос до 20 с (без `after` — как
раньше); новый `POST /v1/matches/{id}/chat/presence`; у `proxy.message`/`proxy.opened` в `aps` появляется `thread-id`.
Присутствие живёт только в памяти процесса — рестарт его забывает, следующий удар телефона восстанавливает.
Нагрузка: одно открытое соединение на открытый экран чата (вместо запроса раз в 4 с), удар присутствия раз в ~20 с
на человека в окне чата и раз в ~3 с, пока он печатает. Caddy держит 20-секундный запрос без настроек (таймауты по
умолчанию больше), глобальный лимит 600/мин на IP не задевается.
**Демо:** как в проде; кукла-партнёр присутствия не шлёт — всегда «не в сети».
**iOS:** старые сборки не шлют `after` и не замечают новых полей — ведут себя как раньше. Сборке iOS с «в сети» /
«печатает…» этот выкат нужен; до него она видит ответ без `version`, опрашивает раз в 4 с, на `POST …/presence`
получает 404 и перестаёт бить — точки и «печатает» просто нет.

Проверка после выката (JWT двух тестовых аккаунтов одной `scheduled`-пары в окне T-1ч…T+2ч):

```sh
M=<matchId>
curl -s -H "Authorization: Bearer $JWT_A" https://dating-api.gennety.com/v1/matches/$M/chat | jq '{open, version, partnerPresence}'
# → version — строка вида "<штамп>.<n>", partnerPresence — три false
curl -s -X POST -H "Authorization: Bearer $JWT_B" -H 'content-type: application/json' \
  -d '{"place":"chat","typing":true}' https://dating-api.gennety.com/v1/matches/$M/chat/presence | jq
V=$(curl -s -H "Authorization: Bearer $JWT_A" https://dating-api.gennety.com/v1/matches/$M/chat | jq -r .version)
curl -s -H "Authorization: Bearer $JWT_A" https://dating-api.gennety.com/v1/matches/$M/chat | jq .partnerPresence
# → {"online":true,"inChat":true,"typing":true} в течение ~6 с после удара B
time curl -s -H "Authorization: Bearer $JWT_A" "https://dating-api.gennety.com/v1/matches/$M/chat?after=$V" | jq .version
# → без событий отвечает через ~20 с той же версией; напечатать/отправить из второго телефона — ответ сразу
```

**Rollback:** `git revert` коммита + рестарт бота; в БД ничего не пишется, откатывать нечего. Сборка iOS с
присутствием после отката сама падает на опрос раз в 4 с (нет `version`) и без точки (404 на `presence`).

---

**Deployed 2026-10-02 (was PENDING; выкат A/B/C, прод `52ab95f6`) (2026-09-30) — чат агента: отдельные чаты как в ChatGPT (`chat_sessions`), заголовки/саммари маленькой моделью, инструменты `search_past_chats`/`read_past_chat` (DECISIONS 2026-09-30).**
**Миграция `20260930120000_chat_sessions` — `db:deploy` ДО рестарта (выкат C в «Порядке» выше).** Аддитивная: таблица
`chat_sessions` + `messages.session_id` (nullable, FK с каскадом, два индекса) и бэкфилл в той же транзакции — сообщения
каждого человека режутся на чаты по паузе >6 ч, каждому сообщению ставится чат. Старый код её переживает (про таблицу и
колонку не знает). Без новых env и зависимостей; необязательный `CHAT_SESSION_DIGEST_CRON_SCHEDULE` (по умолчанию
`2-59/5 * * * *`). Mini App не пересобирать. Что меняется: `GET /v1/chat/sessions`, `PATCH /v1/chat/sessions/{id}`,
`sessionId` у `/v1/chat/message`/`/voice` (ответ несёт `sessionId`) и `?sessionId=` у `/history`; агент видит только
текущий чат, прошлые — через два инструмента чтения; строки Pulse `chat_topic` — теперь чаты; `/history` подписывает
снимки страницы одним запросом к Storage; новый воркер `chat-session-digest` пишет заголовки и саммари молчащим 30 мин
чатам — сразу после выката это весь бэкфилл, по 10 чатов за тик (≈120/ч), каждый = один вызов `MODELS.fast` + один
эмбеддинг. `/v1/chat/topics` не изменён (старые сборки).
**Демо:** как прод (та же миграция и тот же код; отдельных веток поведения нет).
**iOS:** сборке с чатами нужен этот выкат — до него `/v1/chat/sessions` отвечает 404, и клиент должен это пережить.
Старые сборки не меняются: без `sessionId` ход идёт в последний чат моложе шести часов. Id чатов сервер отдаёт в нижнем
регистре — сравнивать как UUID, не как строки.

SQL «до» (оценка бэкфилла и очереди воркера; только чтение):

```sql
SELECT count(*) AS messages, count(DISTINCT user_id) AS people FROM messages;
```

Проверка после выката:

```sql
SELECT count(*) AS chats FROM chat_sessions;                        -- ≈ число бывших «тем» по всем людям
SELECT count(*) AS orphans FROM messages WHERE session_id IS NULL;  -- → 0
SELECT count(*) AS untitled FROM chat_sessions WHERE title IS NULL; -- убывает ~120/ч, пока воркер разбирает бэкфилл
```

Если `orphans` > 0 — это ходы, которые старый процесс успел записать между `db:deploy` и рестартом. Починка (кладёт их
в последний чат человека и двигает его `updated_at`; человек без единого чата остаётся без чата — ищется тем же SELECT):

```sql
UPDATE messages m SET session_id = (
  SELECT s.id FROM chat_sessions s WHERE s.user_id = m.user_id ORDER BY s.updated_at DESC, s.id DESC LIMIT 1
) WHERE m.session_id IS NULL;
UPDATE chat_sessions s SET updated_at = x.last
FROM (SELECT session_id, max(created_at) AS last FROM messages WHERE session_id IS NOT NULL GROUP BY session_id) x
WHERE x.session_id = s.id AND x.last > s.updated_at;
```

```sh
curl -s -H "Authorization: Bearer $JWT" "https://dating-api.gennety.com/v1/chat/sessions?limit=5" | jq '.sessions[] | {id, title, messageCount}'
# → чаты своего тестового аккаунта, новые сверху; у старых title сначала — первая реплика, через ~полчаса — заголовок модели
curl -s -H "Authorization: Bearer $JWT" "https://dating-api.gennety.com/v1/chat/history?sessionId=<id>&limit=5" | jq '.messages | length'
pm2 logs gennety-bot --lines 300 --nostream | grep -E "Chat-session digest scheduled|chat-session-digest\]|chat/history\]|chat-digest\]"
# → расписание при старте; строки "scanned=… digested=… failed=…" каждые 5 мин, пока есть бэкфилл;
#   строки "[chat/history] rows=… images=… sign_ms=… total_ms=…" — одна на запрос истории
```

**Rollback:** `git revert` коммита + рестарт бота; миграция остаётся (аддитивна, старый код её не видит). Сообщения,
записанные старым кодом после отката, будут без чата — при повторном выкате выполнить починку выше.

---

**Deployed 2026-10-02 (was PENDING; выкат A/B/C, прод `52ab95f6`) (2026-09-30, вечер) — нативная анкета сохраняется экранами: `POST /v1/onboarding/basics`, чат после неё с чистого листа (DECISIONS 2026-09-30, вечер).**
**Только рестарт бота:** без миграции, env, флагов и зависимостей; Mini App не пересобирать (её маршрут лишь переехал
на общий разбор тела). Едет вместе с блоком ниже (тот же день, те же файлы) и с iOS той же даты: iOS до неё шлёт
анкету в чат и с этим сервером увидит «Повторить». Что меняется: экраны анкеты iOS сохраняют ответы новой ручкой, «назад»
на них — пересохранение; завершающее сохранение сбрасывает `users.message_history` и задаёт первый свободный вопрос;
`GET /interview` открывает чат только после анкеты и несёт `basics`. Пишет в БД: колонки анкеты (`users`, `profiles`),
`onboarding_progress` и — на завершающем сохранении — `users.message_history` (сброс + одна реплика ассистента).
**Демо:** те же ручки в `demo-api`.

Проверка после выката (JWT нового тестового аккаунта iOS после согласия и города):

```sh
curl -s -H "Authorization: Bearer $JWT" https://dating-api.gennety.com/v1/onboarding/interview \
  | jq '{messages: (.messages | length), basics}'
# → messages 0, basics.complete false, basics.limits {18,55,140,220}
curl -s -X POST -H "Authorization: Bearer $JWT" -H 'Content-Type: application/json' \
  -d '{"firstName":"Test","age":25,"gender":"female","preference":"men","height":170,"relationshipIntents":["spark"]}' \
  https://dating-api.gennety.com/v1/onboarding/basics | jq '{messages, basics: .basics.complete}'
# → одна реплика ассистента (вопрос об увлечениях), basics true
pm2 logs gennety-bot --lines 200 --nostream | grep "opening turn"   # → пусто
```

**Rollback:** `git revert` коммита + рестарт бота (вместе с iOS той же даты). Сохранённые анкеты остаются валидными —
это те же колонки, что пишет Mini App.

---

**Deployed 2026-10-02 (was PENDING; выкат A/B/C, прод `52ab95f6`) (2026-09-30) — нативная анкета открывается первым вопросом: `GET /v1/onboarding/interview` делает ход `resume` (DECISIONS 2026-09-30).**
**Только рестарт бота:** без миграции, env, флагов и зависимостей; Mini App не пересобирать. От порядка миграций выше не
зависит — едет с тем заходом, в который попадёт коммит. Что меняется: новый человек из iOS после согласия и города больше
не попадает в пустой чат — первое чтение интервью задаёт вопрос «Имя и возраст» (ход коллектора `resume`, тот же, что при
передаче из Mini App), и iOS показывает экраны анкеты. Уже застрявшие аккаунты (согласие есть, реплик нет) открываются тем
же чтением при следующем входе на экран. Пишет в БД только у таких аккаунтов: `onboarding_progress` (создаётся) и одна
реплика ассистента в `users.message_history`.
**Демо:** та же ручка в `demo-api`, поведение одинаковое; Telegram-демо не затронуто.
**iOS:** правок не требует; экраны анкеты начинают показываться сами. Клиент с 2026-09-30 вместо пустого чата показывает
ожидание и «Повторить» — после выката повтор открывает анкету.

Проверка после выката (JWT нового тестового аккаунта iOS после согласия и города, до первого ответа):

```sh
curl -s -H "Authorization: Bearer $JWT" https://dating-api.gennety.com/v1/onboarding/interview \
  | jq '{stepIndex, question, messages: (.messages | length), uiHint}'
# → stepIndex 2, question — вопрос имени и возраста, messages 1, uiHint.control "name_age"
# повторный запрос: messages по-прежнему 1 (второй раз не открывается)
pm2 logs gennety-bot --lines 200 --nostream | grep "opening turn failed"   # → пусто
```

**Rollback:** `git revert` коммита + рестарт бота. Записанные реплики-вопросы остаются в истории и безвредны: это тот же
вопрос, который коллектор задал бы первым ответом.

---

**Deployed 2026-10-02 (was PENDING; выкат A/B/C, прод `52ab95f6`) (2026-09-29) — счётчик непрочитанного анонимного чата: `SerializedMatch.proxyChatUnreadCount` (DECISIONS 2026-09-29).**
**Только рестарт бота:** без миграции (запрос покрыт существующим индексом `proxy_messages (match_id, created_at)`),
без env, флагов и зависимостей; Mini App не пересобирать. От порядка миграций выше не зависит — едет с тем заходом, в
который попадёт коммит. Что меняется: у `/v1/matches/current` новое поле — число сообщений партнёра после собственного
курсора вызывающего, null без окна чата. Поле только читает: курсоры `proxy_read_at_*` и отметки доставки двигает
по-прежнему лишь открытие чата (`GET /v1/matches/{id}/chat`). Нагрузка — один `count` на опрос и только у
`scheduled`-пары с флагом `COORDINATION_FEATURE_ENABLED`; до открытия чата запроса нет.
**Демо:** как в проде (поле только читает).
**iOS:** поле необязательное, старые сборки его не замечают; значок «N новых» на кнопке чата — задача iOS «Chat Hub»,
которой нужен этот выкат (до него поля в ответе нет — клиент читает как null, значка нет).

Проверка после выката (JWT своего тестового аккаунта в `scheduled`-паре):

```sh
curl -s -H "Authorization: Bearer $JWT" https://dating-api.gennety.com/v1/matches/current \
  | jq '.match | {proxyChatOpensAt, proxyChatUnreadCount}'
# → до T-1ч: число 0; без пары или вне `scheduled`: оба null
# прод-БД, только чтение: два опроса /current подряд курсоры не меняют
SELECT proxy_read_at_a, proxy_read_at_b FROM matches WHERE id = '<matchId>'::uuid;
# на свидании: партнёр пишет 2 сообщения → поле 2; открыть чат в приложении → на следующем опросе 0
```

**Rollback:** `git revert` коммита + рестарт бота; в БД ничего не пишется, откатывать нечего.

---

**Deployed 2026-10-02 (was PENDING; выкат A/B/C, прод `52ab95f6`) (2026-09-29) — экран свидания Mini App: удержание вместо встряхивания + церемония встречи (DECISIONS 2026-09-29).**
**Только Mini App**: нет схемы, env, флагов; дифф — `apps/webapp/**` плюс документация. Путь **Deploy Mini App Only**
(`./scripts/deploy-webapp.sh`), `pm2 restart` не нужен; обязательно ещё `pnpm demo:deploy` (демо собирает свой бандл из
того же исходника; экран в демо не достижим, поведение то же, что в проде).
**Порядок с ботом:** синхронная сцена на двух телефонах требует серверной половины — `hold: true` с долгим ожиданием и
`ceremony` в ответе `POST /v1/dates/:id/bump` (работа в `apps/bot`, свой PENDING-блок). Выкатывать Mini App **вместе с
ботом или после него**. Если Mini App уедет раньше, экран всё равно работает: старый сервер игнорирует `hold`, спаривает
по `at` как встряхивание и отвечает сразу без `ceremony`; сцена тогда играет на каждом телефоне локально (ролью B), когда
опрос состояния увидит подтверждение, — не в такт, но целиком. Смешанная пара «новый Mini App + старый iOS со
встряхиванием» подтверждается как раньше.
**iOS:** не затронут этим выкатом (перенос церемонии в Swift — отдельная работа в репо iOS).

Проверка после выката:

```sh
./scripts/deploy-webapp.sh
pnpm demo:deploy
JS=$(curl -s https://dating-calendar.gennety.com/date-terminal.html | grep -o 'assets/date-terminal-[^"]*\.js' | head -1)
curl -s "https://dating-calendar.gennety.com/$JS" | grep -c 'hold-capsule'   # ≥ 1 (новый экран)
# На двух телефонах (Telegram iOS/Android) у места свидания в окне T-15м…T+2ч:
# 1) открыть «Date Terminal» из бота на обоих; внизу — рисунок двух телефонов и капсула «Удерживай»;
# 2) положить телефоны верхними краями друг к другу, на первом удержать капсулу 0,6 с — капсула
#    «Ждём партнёра…» с бликом; на втором удержать в течение 10 с;
# 3) после выката бота: на первом маскот прыгает с капсулы и исчезает, на втором падает сверху,
#    подмигивает и становится знаком плашки «Встреча подтверждена»; вибрации — толчок на первом,
#    щелчок на втором, «успех» на первом; затем разорванный билет и темы разговора;
#    до выката бота: сцена на обоих ролью B, с задержкой до ~1,5 с после подтверждения.
```

**Rollback:** `git revert` коммита и снова `./scripts/deploy-webapp.sh` + `pnpm demo:deploy` (вернётся встряхивание;
сервер его по-прежнему принимает).

---

**Deployed 2026-10-02 (was PENDING; выкат A/B/C, прод `52ab95f6`) (2026-09-29) — Mini App не закрывается вертикальным свайпом; корень страниц не пружинит (DECISIONS 2026-09-29).**
**Только Mini App**: нет схемы, env, флагов и изменений сервера — дифф это `apps/webapp/**` плюс документация.
Путь **Deploy Mini App Only** (`./scripts/deploy-webapp.sh`), `pm2 restart` не нужен; обязательно ещё
`pnpm demo:deploy` — демо собирает свой бандл из того же исходника (поведение в демо то же, что в проде).
Независим от порядка миграций выше: можно выкатить отдельно или вместе с любым заходом.
**iOS:** не затронут.

Проверка после выката:

```sh
./scripts/deploy-webapp.sh
pnpm demo:deploy
curl -s https://dating-calendar.gennety.com/index.html | grep -c 'overscroll-behavior-y'   # 1
# На телефоне (Telegram iOS/Android ≥ 7.7) открыть календарь, смену места (и просмотр фото в ней),
# билеты, Premium: потянуть вниз от верха страницы — лист остаётся на месте; «Закрыть»/⋯ закрывают.
```

**Rollback:** `git revert` коммита и снова `./scripts/deploy-webapp.sh` + `pnpm demo:deploy`.

---

**Deployed 2026-10-02 (was PENDING; выкат A/B/C, прод `52ab95f6`) — Date Bump: удержание (`hold: true`) и общий старт церемонии встречи (2026-09-29).**
Коммит «feat(bump): hold gesture with a common ceremony start» на стволе. **Только рестарт бота** — без
миграций (схема не менялась), без env, без новых зависимостей; Mini App не пересобирать (терминал
переходит на удержание отдельным коммитом). В сводном выкате порядок безразличен. Решение — журнал
решений, 2026-09-29.

**Что изменится на проде сразу:** `POST /v1/dates/:matchId/bump` с `hold: true` становится долгим запросом
(до 10 с) и отвечает `ceremony { startAt, role, serverNow }`. Без `hold` — ответ байт в байт прежний: старые
сборки iOS и закешированный Mini App не замечают выката. Пользователей удержания до выхода новых клиентов нет.

**Проверка после выката:**
- `pm2 logs gennety-bot --lines 50 --nostream` — без ошибок `[bump-ceremony]` / `[date-bump]` на старте.
- Живой смоук (нужна назначенная пара в окне T-15м…T+2ч у заведения — обычно проверяется на свидании
  основателя): два удержания в пределах 10 с → оба ответа с одинаковым `ceremony.startAt`, роли `A`/`B`;
  одиночное удержание → через ~10 с `{ ok: true, verified: false, deck: null }`; колода появляется в
  `GET /v1/date/state` через несколько секунд после подтверждения.
- Регрессия встряхивания: `pnpm --filter @gennety/bot exec vitest run src/public/date-bump-api.test.ts
  src/services/date-bump.test.ts` зелёные на выкатываемом коммите.

**Откат:** `git revert` коммита + рестарт бота; данных не пишет ничего нового, откатывать в БД нечего.
**Демо:** не затронуто — демо не входит в `DATE_BUMP_PENDING`, удержание получает `too-early`.
**iOS:** клиент переходит на удержание по фазе 5 плана `docs/architecture/meet-ceremony-plan.md` (репо iOS);
спека — `hold`, `BumpCeremony`, `ceremony` в `openapi/gennety-v1.yaml`. Таймаут запроса клиента > 10 с.

---

**Deployed 2026-10-02 (was PENDING; выкат A/B/C, прод `52ab95f6`) — время свидания: пятичасовой запас + Live Activity `time_agreement` (2026-09-23, на ствол посажено 2026-09-26).**
Ветка `time-agreement` посажена на ствол 2026-09-26: коммиты «feat(db): time_agreement_activities …»
(таблица + миграция), «feat(scheduler): the five-hour rule, and the `time_agreement` lock-screen card»
(правило и карточка) и следующий за ними `fix(land)`. **Миграция + рестарт бота:**
`20260926200200_time_agreement_activity` (до посадки — `20260923090000_…`) — чисто аддитивная (новая
таблица `time_agreement_activities`, старый код её не читает). Сама по себе допускает любой порядок: если
код поднимется раньше миграции — синхронизация карточек пишет предупреждение в лог (P2021) и ничего не
ломает: хуки календаря «выстрелил и забыл», развёртка в тике обёрнута `.catch`. **В сводном выкате с двумя
деструктивными миграциями — код первым, `db:deploy` сразу следом** (общий порядок — в начале файла). Без
env, без новых зависимостей; Mini App не пересобирать. Решение — журнал решений, 2026-09-23.

**Что изменится на проде сразу, для ВСЕХ (это не за флагом):**
- Сетка календаря начинается сегодня, пока в сегодняшнем дне остаётся слот дальше пяти часов
  (с 19:30 как последним — до 14:29 по Киеву), и всегда содержит шесть дней.
- Слот ближе пяти часов больше не отдаётся в `proposedTimes` и отвергается при отправке —
  тем же 409 `StaleActionConflict`, что и закрытый календарь, но с `currentMatchStatus:
  negotiating` (внутри сервера причина по-прежнему `slot-in-past`). Раньше граница была минутой. Пары, у которых календарь ОТКРЫТ в
  момент выката, сетку не перегенерируют — она пишется один раз; у них просто перестанут
  отдаваться ближние слоты, а новые сетки пойдут по новому правилу. Отметки, уже стоящие на
  ближнем слоте, остаются в `availableTimes*` (это факт), но зафиксировать по ним свидание
  сервер больше не даст — пара доотметит что-то дальше. Проверить масштаб до выката:
  `select count(*) from matches where status='negotiating' and proposed_times <> '{}';`
- Карточки `time_agreement` начнут ходить только когда iOS-сборка начнёт регистрировать
  токены `activityType: time_agreement`. До этого — один поиск токена на синхронизацию и ни
  одного пуша.

**Проверка после выката** (JWT своего тестового аккаунта):

```
pnpm --filter @gennety/db db:migrate:status          # → Database schema is up to date
curl -s -o /dev/null -w '%{http_code}\n' -X POST -H "Authorization: Bearer $JWT" \
  -H 'Content-Type: application/json' -d '{"activityType":"time_agreement","kind":"start","token":"probe"}' \
  https://dating-api.gennety.com/v1/me/live-activity-token                            # → 200
curl -s -o /dev/null -w '%{http_code}\n' -X DELETE -H "Authorization: Bearer $JWT" \
  https://dating-api.gennety.com/v1/me/live-activity-token/time_agreement/start       # → 204
# Пятичасовое правило на живой паре в `negotiating` (свой матч):
curl -s -H "Authorization: Bearer $JWT" \
  https://dating-api.gennety.com/v1/matches/$MATCH/calendar | jq '.proposedTimes[0], .serverNow'
#   → первый слот не ближе 5 ч к serverNow; до 14:29 по Киеву первый слот — сегодняшний
curl -s -X POST -H "Authorization: Bearer $JWT" -H 'Content-Type: application/json' \
  -d '{"slots":["<слот через 2 часа из старой сетки>"]}' \
  https://dating-api.gennety.com/v1/matches/$MATCH/calendar
#   → 409 {"error":"stale_action","currentMatchStatus":"negotiating"}
```

Насквозь — только с iOS-сборкой, которая умеет `TimeAgreementActivity`: два тестовых аккаунта
в одной паре, отметка времени с одного → у второго на экране блокировки «{имя} предлагает
чт 18:30» за секунды, у первого — «Ждём, когда {имя} ответит»; тап по слоту партнёра → обе
карточки гаснут, и ждавшая сторона получает «Время назначено: …». Живые карточки:
`select count(*) from time_agreement_activities;`

**Откат:** ревертнуть коммит «feat(scheduler): the five-hour rule, and the `time_agreement`
lock-screen card» и рестарт — вернутся минутный запас и сетка «с завтра». Таблицу не трогать:
старый код её не читает, уже запущенные карточки умрут сами на 8-м часу. Коммит с таблицей можно
оставить (одна пустая таблица).
**Влияние на iOS:** новое значение `time_agreement` в enum `activityType` (регистрация и
удаление токена) — клиент перегенерировать; старые сборки не затронуты, новая сборка на
старом сервере получит 400 на регистрацию и должна молча это пережить. Контракт календаря:
409 на отправку — всегда `StaleActionConflict` (так со стволом 2026-09-26, «stale match
actions»); `currentMatchStatus: negotiating` = слот ушёл за пятичасовую черту, выбрать другой;
любой другой статус = календарь закрыт. iOS это уже читает. `proposedTimes` сокращается по ходу
жизни одной сетки, кэшировать его на часы нельзя.
**Demo-mode:** своей логики нет — демо-бот телеграмный, токенов Live Activity у его людей
нет. Пятичасовой запас касается демо как всех: сетка демо-матча строится тем же
`generateProposalSlots`.

---

**Deployed 2026-10-02 (was PENDING; выкат A/B/C, прод `52ab95f6`) — внешний импорт AI-контекста (Magic Prompt / ai-memory export) удалён из онбординга (2026-09-24, на ствол посажено 2026-09-26).**
**Бот + Mini App + СХЕМА (деструктивная миграция, переписывает данные).** Решение основателя, запись в журнале решений
2026-09-24. Коммит «refactor(onboarding): purge magic prompt and ai-memory export pipeline» и следующий за ним
`fix(land)`. Ветка своего блока в очереди не написала — этот блок дописан при посадке. Онбординг теперь: анкета (с двумя
vibe-ответами) → необязательный Type Radar → фото → верификация; голосовое остаётся после фото. Ушли экран выбора в Mini
App, `POST /v1/telegram-onboarding/ai-memory` (теперь 404), вставка/парсер дампа, инструмент агента, флаг
`AI_MEMORY_EXPORT_ENABLED`. В проде ветка и так была выключена (`AI_MEMORY_EXPORT_ENABLED=false`).

**Миграция `20260926200100_retire_external_profile_import`:** ДРОПАЕТ `users.ai_memory_export_preference`,
`users.ai_memory_export_preference_at` и enum `AiMemoryExportPreference`; убирает ключи `ai_memory`/`context_dump` из
`onboarding_progress` (`revision + 1`), `awaitingContextDump`/`contextDumpBuffer` из `bot_sessions.data`; обнуляет
`users.message_history` только у `status = 'onboarding'`, чья история несёт старые инструкции (ответы анкеты и фото
остаются — коллектор выводит следующий вопрос из них). Переписанное без бэкапа не вернуть.

**Порядок: сначала КОД, потом `db:deploy`.** Работающий сейчас код выбирает обе колонки в каждом `user.findUnique` /
`findMany` без `select` — миграция раньше рестарта роняет P2022 почти каждую ручку старого процесса. Новый код колонок не
знает и живёт с ними и без них; в окне до миграции он читает старые ключи прогресса как незнакомые и пропускает их.

0. Бэкап прод-БД. Снять «до» (только чтение):
```sql
SELECT ai_memory_export_preference, count(*) FROM users GROUP BY 1;
SELECT count(*) FROM onboarding_progress
 WHERE completed_fields && ARRAY['ai_memory','context_dump'] OR skipped_fields && ARRAY['ai_memory','context_dump']
    OR asked_fields && ARRAY['ai_memory','context_dump'] OR current_question IN ('ai_memory','context_dump');
SELECT count(*) FROM bot_sessions WHERE data ?| ARRAY['awaitingContextDump','contextDumpBuffer'];
SELECT count(*) FROM users WHERE status = 'onboarding' AND EXISTS (
  SELECT 1 FROM unnest(message_history) AS m WHERE m::text ~* 'context_dump|Magic Prompt|AI.memory export|CONTEXT_DUMP_SAVED');
```
1. Бот + Mini App: выкладка кода, пересборка Mini App (из онбординга уходит экран выбора), рестарт.
2. БД: `db:deploy` сразу после рестарта; `migrate status` → up to date.
3. `.env`: `AI_MEMORY_EXPORT_ENABLED` можно удалить — его больше никто не читает.

**Проверка после выката** (только чтение): три последних запроса из шага 0 → `0`, и
```sql
SELECT count(*) FROM information_schema.columns
 WHERE table_name = 'users' AND column_name LIKE 'ai_memory_export%';   -- 0
SELECT count(*) FROM pg_type WHERE typname = 'AiMemoryExportPreference';  -- 0
```
`POST /v1/telegram-onboarding/ai-memory` → 404; новый пользователь в Telegram проходит анкету → Type Radar → фото без
экрана «импортировать память из AI».

**Откат:** код — снимок `/opt/gennety-prev-<ts>`, но старый код без колонок не живёт: сначала вернуть колонки руками
(`CREATE TYPE "AiMemoryExportPreference" AS ENUM ('undecided','accepted','declined')`, обе колонки с дефолтом
`'undecided'` / `NULL`, как в `0_baseline`), затем код. Переписанные прогресс, сессии и истории — только из бэкапа.
**Демо:** то же, что прод (миграция при следующем выкате демо).
**iOS:** правок не требует. В спеке: из `UiHint.control` ушло значение `magic_prompt` (сервер его не шлёт — флаг был
выключен), у `POST /v1/onboarding/interview/answer` поле `text` теперь `maxLength: 4000` вместо 32000 (сервер и раньше
пропускал больше 4000 только для `context_dump`). Приложение зеркалит спеку.

---

**Deployed 2026-10-02 (was PENDING; выкат A/B/C, прод `52ab95f6`) — Launch Events удалены из кода и из схемы (2026-09-16).**
**Бот + webapp + СХЕМА (деструктивная миграция).** Решение основателя, запись в журнале решений
2026-09-16. Подсистема офлайн-мероприятий вырезана целиком, а не выключена флагом: ушли сервисы
`services/event-*`, роутер `/v1/events/*`, портал двери `/gk/*`, админ-хаб `/admin/events/*`,
воркеры раундов и пост-ивент свипа, экраны `event.html` / `gatekeeper.html`, флаги
`EVENTS_FEATURE_ENABLED`, `EVENT_QR_SECRET`, `EVENT_FEEDBACK_DISCOUNT_PCT`,
`EVENT_FEEDBACK_DISCOUNT_TTL_DAYS`, `EVENT_ROUND_TICK_MS`, `EVENT_RECAP_CRON_SCHEDULE`.

**Миграция `20260926200000_drop_launch_events` ДРОПАЕТ 8 таблиц** (`events`,
`waitlist_applications`, `event_ticket_tiers`, `event_tickets`, `event_staff_tokens`,
`event_rounds`, `event_round_pairings`, `event_feedback`) и колонку `announcements.event_id`.

**ПЕРЕД выкатом — убедиться, что таблицы пусты.** `EVENTS_FEATURE_ENABLED` в прод-`.env`
никогда не добавлялся, поэтому строк там быть не должно, но проверяется это одной командой,
а не памятью:

```sql
SELECT count(*) FROM events;                -- ожидается 0
SELECT count(*) FROM waitlist_applications; -- ожидается 0
SELECT count(*) FROM event_tickets;         -- ожидается 0
SELECT count(*) FROM announcements WHERE event_id IS NOT NULL;  -- ожидается 0
```

Если хоть где-то не ноль — **выкат остановить** и вернуться к основателю: миграция удалит эти
строки безвозвратно.

**Порядок: сначала КОД, потом `db:deploy`** (исправлено при посадке ветки на ствол 2026-09-26 — раньше
здесь стояло «БД первой»). Работающий сейчас код читает то, что миграция удаляет: `GET /v1/inbox/:id`
джойнит `announcements.event` → `events`, любой `announcement.findMany` без `select` выбирает
`event_id`, ретеншен в 03:45 подметает `event_feedback`. Миграция раньше рестарта = P2021/P2022 у
старого процесса в окне до рестарта. Новый код этих таблиц и колонки не знает, поэтому живёт и до,
и после миграции.

0. Бэкап прод-БД (как перед каждым деструктивным выкатом) и проверка пустоты выше.
1. Бот + webapp: выкладка кода, пересборка Mini App (из бандла уходят две точки входа), рестарт.
2. БД: `db:deploy` — сразу после рестарта; затем `migrate status` → up to date.
3. Переменные окружения: перечисленные выше ключи можно удалить из прод-`.env`; оставленные
   ни на что не влияют.

Эта миграция едет в одной очереди с другими — общий порядок следующего выката записан в начале
этого файла.

**Проверка после выката:** `GET /v1/events` и `GET /gk/...` отвечают 404 (роутов нет, а не
«фича выключена»); `GET /v1/pulse` и `GET /v1/inbox/:id` отвечают как прежде для обычного
пользователя; в логах старта нет строк `[worker] Party Mode rounds` и `[cron] Event recap`;
создание и правка анонса в админке проходят без поля `eventId`. В прод-БД (только чтение):

```sql
SELECT to_regclass('public.events'), to_regclass('public.event_feedback');   -- обе NULL
SELECT count(*) FROM information_schema.columns
 WHERE table_name = 'announcements' AND column_name = 'event_id';            -- 0
SELECT migration_name, finished_at FROM _prisma_migrations
 WHERE migration_name = '20260926200000_drop_launch_events';                 -- одна строка, finished_at не NULL
```

**Откат:** ревертом коммита возвращается код, но НЕ таблицы — миграция односторонняя.
Откат до состояния «подсистема на месте» = ревертнуть коммит и накатить схему из `a9d1e74d`
заново. Поскольку таблицы уезжают пустыми, терять в них нечего.

**Влияние на iOS:** два необязательных поля уходят из ответов — капсула `event` в
`InboxAnnouncement` и строка `event_application` в `/v1/pulse`. Ни одно не было в `required`,
а виды строк ленты клиент обязан читать как строки и пропускать незнакомое, поэтому текущая
сборка деградирует молча. Правок в Gennety-iOS эта задача не делала.
**Demo-mode:** `EVENT_QR_SECRET` убран из списка `MUST_DIFFER` в `scripts/deploy-demo.sh`.

---

**Deployed 2026-10-02 (was PENDING; выкат A/B/C, прод `52ab95f6`) (2026-09-26) — необязательная причина блокировки, только для модерации: `user_blocks.reason` + тело `{ reason?: string }` у `POST /v1/matches/:id/block`. НУЖНА МИГРАЦИЯ.**
Коммит 2026-09-26 «блокировка: необязательная причина…» (этот блок в том же пуше). **Миграция
`20260926120000_user_block_reason`** — `ALTER TABLE "user_blocks" ADD COLUMN "reason" TEXT;`, чисто аддитивная
(nullable, без дефолта, строки не переписываются). **Порядок: `db:deploy` ДО рестарта бота** — новый клиент Prisma
выбирает колонку при каждом upsert блока, и без неё блок упадёт с P2022. Без env, Mini App не пересобирать. Едет тем же
выкатом, что и блок «анонимный чат у каждой пары» ниже (тот — только код).

**Выкат (скриптом, весь `main`):** `bash ~/gennety-backups/deploy-<…>.sh deploy <коммит>` — скрипт делает `db:deploy`
перед рестартом и `migrate status` после; drift-гейт терпит чужие `canvas_*`, как и раньше.

**Что изменится на проде:** блок из приложения может нести причину; она пишется в `user_blocks.reason` и больше
никуда не выходит (ни заблокированному, ни в `GET /v1/me/blocks`). Блок без тела ведёт себя ровно как раньше.

**Проверка после выката:**
```
ssh root@167.172.178.229 "cd /opt/gennety/packages/db && npx prisma migrate status"   # Database schema is up to date
# прод-БД, только чтение: колонка есть и пуста до первого блока с причиной
SELECT column_name, data_type, is_nullable FROM information_schema.columns
 WHERE table_name = 'user_blocks' AND column_name = 'reason';        -- reason | text | YES
SELECT count(*) FILTER (WHERE reason IS NOT NULL) FROM user_blocks;
```
**Откат:** код — снимок `/opt/gennety-prev-<ts>`; колонку можно оставить (старый код её не читает и не пишет).
**Демо:** то же, что прод (миграция при выкате демо).
**iOS:** шлёт `{ reason }` из листа блокировки; старые сборки шлют пустое тело — это «без причины».

---

**Deployed 2026-10-02 (was PENDING; выкат A/B/C, прод `52ab95f6`) (2026-09-26) — до свидания только анонимный чат, у каждой пары; опросник T-3ч и обмен Telegram-хэндлами удалены; отмена — в любой момент (копия).**
Коммиты 2026-09-26 «координация: …» (этот блок в том же пуше). **Только код бота:** без миграций (колонки `coord*`
оставлены, в схеме правка только комментариев), без env, Mini App не пересобирать. Флаг `COORDINATION_FEATURE_ENABLED`
на проде уже `true` (проверено `/v1/app/config` 2026-09-26) — остаётся как рубильник чата.

**Что изменится на проде:** в T-3ч больше не приходит карточка «как найти друг друга» (поделиться Telegram / попросить
контакт / анонимный чат); в T-1ч «Войти в чат» получают ОБЕ стороны КАЖДОГО назначенного свидания — включая
Telegram-пары, которые раньше без выбора C оставались без чата. Тап по кнопке старой карточки опросника только снимает
клавиатуру. Сообщение T-5ч больше не говорит «окно экстренной отмены открыто» (напоминание + кнопка, 5 языков); агент
не говорит «отмена с ~5ч до свидания». `/v1/matches/current` отдаёт `proxyChatOpensAt/ClosesAt` каждой `scheduled`-паре
(раньше — только с `coordMethod = proxy`, т. е. приложение и так их получало для пар с приложением). Логика отмены,
возвраты билетов, Prime Time, буст Elo — без изменений (гейта T-5ч в коде не было и нет).

**Проверка после выката:**
```
curl -s https://dating-api.gennety.com/v1/app/config | jq .features.coordination   # true
# в логах бота после ближайшего свидания: строка "[coordination] proxyOpened=1 …", без "offers="
ssh root@167.172.178.229 "grep -c COORD_OFFER_HOURS /opt/gennety/packages/shared/src/constants.ts"   # 0
```
В прод-БД (только чтение): у свиданий, назначенных после выката, `coord_offer_sent_at IS NULL`, а
`proxy_opened_at` появляется в окне T-1ч:
`SELECT id, agreed_time, coord_offer_sent_at, proxy_opened_at FROM matches WHERE status='scheduled' ORDER BY agreed_time;`
**Откат:** снимок `/opt/gennety-prev-<ts>` из вывода скрипта выката; выключить чат целиком —
`COORDINATION_FEATURE_ENABLED=false` + `pm2 restart gennety-bot --update-env`.
**Демо:** своего «форка» координации больше нет, чат играется сразу после предсвиданной части; старые `demo:coord:*`
кнопки снимаются. Демо не выкачено — войдёт со следующим выкатом демо.
**iOS:** без обязательных правок — клиент берёт окно чата из `proxyChatOpensAt/ClosesAt` и уже показывает отмену всё
время `scheduled`; в спеке поменялись только описания (`proxyChatOpensAt`, `getProxyChat`).

---

**Deployed 2026-09-26 — сводный выкат всего `main` (`c372883f`) на прод 08:43–08:46 UTC; Tempo Sync включён 08:56 UTC.**
Скрипт `~/gennety-backups/deploy-tempo-sync.sh` (прод до этого — `4315bc66`). **`deploy c372883f`** (запустил
основатель): git archive → сухой rsync (141 файл, удалений нет) → снимок `/opt/gennety-prev-20260926-084315` →
`pnpm install --frozen-lockfile`, `db:generate`, сборка Mini App → `db:deploy` — 3 миграции
(`20260922120000_referral_ticket_rewards`, `20260922180000_venue_change_activity`,
`20260925090000_tempo_sync_life_rhythm`), `migrate status` up to date → drift-гейт OK (5 чужих `canvas_*`
терпятся) → рестарт, `online 4 → online 4` → Mini App в `/var/www/dating-app` (прежний —
`/var/www/dating-app.prev-20260926-084315`). Публично: `/v1/ping` ok, 8 страниц Mini App — 200,
`/v1/me/profiler` — 401, `features.tempoSync` — false, `user_rhythm_profiles` — 0 строк.
**`enable`** (запустил агент по правилу `Bash(bash ~/gennety-backups/deploy-*.sh:*)` в
`settings.local.json`): шлюз — сайт «Version 4.2» + штамп `2026-09-26` на проде; OSM Киева — один запрос
Overpass (один 504 и повтор), 341 вход в метро, записаны факты 1231 места (≤400 м — 593, 401–800 — 404,
801–1200 — 133, >1200 — 91, без метро в 2,5 км — 10; прогулочное место в 150 м — 767); 5 строк дальше
40 км от центра не тронуты (выбросы каталога, Tier 2 читает их как «нет сигнала»); `.env`:
`TEMPO_SYNC_ENABLED=true`, `RHYTHM_MATCH_WEIGHT=0.05` (снимок `.env.bak.<ts>` рядом), рестарт `online 5 →
online 5`. Проверено снаружи: `features.tempoSync` — `true`, `/v1/me/rhythm` без токена — 401 (было 404).
**Ложные тревоги скрипта, исправлены в нём же:** (1) `printf | grep -q` под `pipefail` не видел «Version 4.2»
на странице в 227 КБ (SIGPIPE 141) — первый `enable` остановился на шлюзе, ничего не меняя; (2) Node под
`FORCE_COLOR=3` вывел `true` с цветом, и финальная сверка написала CHECK FAILED при включённом флаге.
**Не проверено — нужен телефон основателя:** строка «Connect Apple Health» на «Сегодня», загрузка меток,
`afterDatePlace` на карточке свидания. **Откат:** флаги — `TEMPO_SYNC_ENABLED=false` + `pm2 restart gennety-bot
--update-env`; код — снимок `/opt/gennety-prev-20260926-084315` (миграции только добавляют). Демо не выкачено.

---

**Deployed 2026-09-26 (was PENDING; сводный выкат `c372883f`) — политика v4.2 и условия v3.0: `LEGAL_DOCS_VERSION` → `2026-09-26`; включение Tempo Sync (2026-09-26).**
Коммит `0baa406a` (штамп + тексты `legal/`); `7461944e`/`ac293d5a` — `scripts/legal-md-to-tsx.py`, в рантайме
не участвует. **Только код бота:** без миграций, без env, Mini App не пересобирать. Сайт уже опубликован
(`gennetydating-website` `b46d5d6`, Vercel success 2026-09-26: privacy v4.2, terms v3.0 — до этого сайт стоял
на v3.0 / v2.0).

**Выкат — скриптом, весь `main` разом** (этот блок и все PENDING ниже, 3 миграции, Mini App рефералки):
`bash ~/gennety-backups/deploy-tempo-sync.sh deploy <коммит>` → потом `… enable`. `enable` сам проверяет, что
`gennety.com/privacy` показывает «Version 4.2» и что на проде штамп `2026-09-26`, иначе ничего не меняет;
делает OSM Киева (`enrich-venues-osm.mjs --city=ua:kyiv --prod --apply`), `TEMPO_SYNC_ENABLED=true`,
`RHYTHM_MATCH_WEIGHT=0.05`, рестарт с health-гейтом и откатом `.env`.

**Что изменится на проде:** новые согласия пишут `policyVersion = "2026-09-26"`; старые записи не
трогаются, повторного согласия никто не увидит. После `enable` — `features.tempoSync: true`, строка
«Connect Apple Health» в iOS-сборках с Tempo Sync (сейчас — только сборки основателя), ритм в мэтчинге с
весом 0.05, Tier 2 мест по фактам OSM.

**Проверка:** `ssh root@167.172.178.229 "grep LEGAL_DOCS_VERSION /opt/gennety/packages/shared/src/constants.ts"`
→ `2026-09-26`; `curl -s https://dating-api.gennety.com/v1/app/config | jq .features.tempoSync` → `true` после
`enable`; `select count(*) from curated_venues where city_key='ua:kyiv' and active and osm_enriched_at is null`
→ 0.
**Откат:** флаги — `TEMPO_SYNC_ENABLED=false` (или `.env.bak.<ts>` из вывода) + `pm2 restart gennety-bot
--update-env`; штамп откатывать незачем — тексты опубликованы. **Влияние на iOS:** нового контракта нет.
**Demo-mode:** не затронут.

---

**Deployed 2026-09-26 (was PENDING; сводный выкат `c372883f`) — Tempo Sync (Apple Health): ритм, Tier 2 мест, пост-сценарий, аналитика (2026-09-25).**
Коммиты `07323761`, `6bdb9f49`, `5ea43d76`, `517b10e8`, `39062ca0` (тип клиентского события
`tempo_sync` — воронка подключения), `0fcd7d15` (отсутствующий `chronotype` = `null`: iOS-клиент
опускает nil-поле). **Миграция + рестарт бота:**
`20260925090000_tempo_sync_life_rhythm` — чисто аддитивная (таблица `user_rhythm_profiles`,
колонки `match_score_logs.score_rhythm/rhythm_similarity`, `curated_venues.transit_walk_m/
pedestrian_nearby/osm_enriched_at`, `matches.after_date_place`), через `db:deploy` ДО рестарта. Mini App
не пересобирать. **Env — ничего не выставлять:** по умолчанию `TEMPO_SYNC_ENABLED=false`,
`RHYTHM_MATCH_WEIGHT=0`, `VENUE_TIER2_WEIGHT=0.5`. Решения — журнал решений, 2026-09-24 и 2026-09-25.

**Что изменится на проде сразу:** ничего видимого. Флаг выключен: `/v1/me/rhythm` → 404,
`features.tempoSync: false`, ни одного чтения таблицы ритма. Скоринг пишет в `match_score_logs`
`score_rhythm = 1` и `rhythm_similarity = null` (профилей нет). В `/v1/matches/current` появляется
необязательное `afterDatePlace` — всегда `null`, пока нет профилей. Новый админ-маршрут
`/admin/analytics/rhythm-outcomes` (агрегаты, пока все ячейки `<20`). Ночной ретеншен получает
строку `rhythmProfiles=0`. `POST /v1/client/events` принимает тип `tempo_sync` (props: `step`). Rematch теперь видит `relationshipIntents` ищущего — при `INTENT_FLOOR=1`
на проде без эффекта.

**Проверка после выката:**

```
curl -s https://dating-api.gennety.com/v1/app/config | jq '.features.tempoSync'        # → false
curl -s -o /dev/null -w '%{http_code}\n' -H "Authorization: Bearer $JWT" \
  https://dating-api.gennety.com/v1/me/rhythm                                            # → 404
curl -s -H "Authorization: Bearer $JWT" https://dating-api.gennety.com/v1/matches/current \
  | jq '.match.afterDatePlace // "null"'                                                 # → "null"
curl -s -H "Authorization: Bearer $ADMIN_API_KEY" https://dating-api.gennety.com/admin/analytics/rhythm-outcomes \
  | jq '.outcomes'                                                                       # → 4 корзины, pairs "<20"
psql "$DATABASE_URL" -c "select count(*) from user_rhythm_profiles;"                     # → 0
```

**Включение — НЕ часть этого выката** (порядок в `legal/tempo-sync-draft.md`): политика v4.2 +
`LEGAL_DOCS_VERSION` → App Privacy (Health & Fitness → Fitness) → `tsx
scripts/enrich-venues-osm.mjs --city=ua:kyiv --prod --apply` → `TEMPO_SYNC_ENABLED=true` → и только
после публикации политики `RHYTHM_MATCH_WEIGHT=0.05`.
**Откат:** `git revert` четырёх коммитов + рестарт; миграция остаётся (старый код новые колонки не
читает). Если флаг уже включали — `TEMPO_SYNC_ENABLED=false` гасит и сбор, и чтение без релиза.
**Влияние на iOS:** новые `GET/PUT/DELETE /v1/me/rhythm`, `features.tempoSync`, необязательное
`afterDatePlace` в `SerializedMatch` — клиент перегенерировать. Старые сборки не затронуты; новая
сборка на старом сервере видит `tempoSync` отсутствующим → false и ничего не показывает.
**Demo-mode:** своего поведения нет; демо-драйвер пишет нейтральный `breakdown` (`rhythm: 1`).

---

**Deployed 2026-09-26 (was PENDING; сводный выкат `c372883f`) — лист места на доске смены места: `profile` у карточек и у `original` (2026-09-22).**
Коммит `009461b9`. **Только код бота:** без миграций, без env, без зависимостей; Mini App не
пересобирать (поле он не читает). Каждая карточка `GET /v1/venue-change/catalog` и
`original` в `GET /v1/venue-change/state` получают необязательное `profile` — объект
`ShowcaseVenue` «Городского гида» для той же строки каталога (часы, галерея до 10, цена,
вайб, рейтинг, `mapsUri`), либо `null`, если активной строки нет. Один запрос к
`curated_venues` на доску, затем кэш в памяти на место на 10 мин. Галерея до десяти — из
`afc88e07` (он раньше в стволе и тоже PENDING; выкат этого коммита привозит и его).
Решение — журнал решений, 2026-09-22.

**Что изменится на проде сразу:** ответы доски чуть толще (каталог — до 21 профиля, `/state`
— один, ~2 КБ); новых платных вызовов нет — фото из листа тянутся, только когда клиент его
открыл, существующим маршрутом `/v1/venues/:id/photo[/slot]`. Видно станет с iOS-сборкой,
которая рисует лист места.

**Проверка после выката** (JWT тестового аккаунта с назначенным свиданием, `$MATCH` — его матч):

```
curl -s -H "Authorization: Bearer $JWT" "https://dating-api.gennety.com/v1/venue-change/catalog?match=$MATCH" \
  | jq '[.venues[] | {name, tier, profile: (.profile.id // null), photos: (.profile.photoUrls | length?)}]'
# → у кураторских карточек profile = uuid строки, photos ≤ 10; у Places-фолбэка profile = null
curl -s -H "Authorization: Bearer $JWT" "https://dating-api.gennety.com/v1/venue-change/state?match=$MATCH" \
  | jq '.original.profile | {id, priceLevel, hours: (.openingHours | length)}'
LINK=$(curl -s -H "Authorization: Bearer $JWT" "https://dating-api.gennety.com/v1/venue-change/catalog?match=$MATCH" \
  | jq -r '[.venues[] | .profile.photoUrls[1]? // empty][0]')
curl -s -o /dev/null -w '%{http_code} %{content_type}\n' "$LINK"             # → 200 image/jpeg, без заголовка
```

**Откат:** `git revert 009461b9` + рестарт бота. Поле необязательное — iOS-сборка без него
рисует лист по полям карточки.
**Влияние на iOS:** два новых необязательных поля `profile: ShowcaseVenue?`
(`VenueChangeVenue`, `VenueBoardOriginal`) — клиент перегенерировать; старые сборки не
затронуты. Новая сборка на старом сервере получит `profile == nil` и должна это пережить.
**Demo-mode:** своего поведения нет — демо-бот телеграмный, Mini App поле игнорирует; новых
платных вызовов нет.

---

**Deployed 2026-09-26 (was PENDING; сводный выкат `c372883f`) — Live Activity смены места на iOS: `venue_change` (2026-09-22).**
Коммиты `e7bb0906` (таблица + миграция), `633ee715` (регистрация токенов, OpenAPI),
`9b1cb060` (карточка). **Миграция + рестарт бота:** `20260922180000_venue_change_activity` —
чисто аддитивная (новая таблица `venue_change_activities`, старый код её не читает), через
`db:deploy` ДО рестарта. Без env, без новых зависимостей; Mini App не пересобирать. Если код
всё же поднимется раньше миграции — синхронизация карточек пишет предупреждение в лог
(P2021) и ничего не ломает: хуки доски «выстрелил и забыл», развёртка в тике обёрнута `.catch`.
Решение — журнал решений, 2026-09-22.

**Что изменится на проде сразу:** ничего, пока iOS-сборка не регистрирует токены
`activityType: venue_change`. Когда начнёт — на каждую запись доски смены места (сердечко,
согласие, keep, пожелание, отказ, любая оплата, лапс/откат) сервер пересчитает обе
карточки и пошлёт push-to-start / update / end через APNs; тик `date-lifecycle` раз в 2 мин
гасит карточки после отсечки T − 5h и перезапускает те, что живут дольше 7,5 ч. Работает
только при `VENUE_CHANGE_FEATURE_ENABLED=true` (флаг выключен → живые карточки гаснут).

**Проверка после выката** (JWT своего тестового аккаунта):

```
pnpm --filter @gennety/db db:migrate:status          # → Database schema is up to date
curl -s -o /dev/null -w '%{http_code}\n' -X POST -H "Authorization: Bearer $JWT" \
  -H 'Content-Type: application/json' -d '{"activityType":"venue_change","kind":"start","token":"probe"}' \
  https://dating-api.gennety.com/v1/me/live-activity-token                          # → 200
curl -s -o /dev/null -w '%{http_code}\n' -X DELETE -H "Authorization: Bearer $JWT" \
  https://dating-api.gennety.com/v1/me/live-activity-token/venue_change/start       # → 204
```

Насквозь — только с iOS-сборкой, которая умеет `VenueChangeActivity`: два тестовых аккаунта в
одной паре, сердечко с одного → у второго на экране блокировки «{имя} предлагает …» за секунды,
у первого — «Ждём ответ по месту». Живые карточки: `select count(*) from venue_change_activities;`.

**Откат:** `git revert 9b1cb060 633ee715` и рестарт. Таблицу не трогать — старый код её не
читает; уже запущенные карточки сами станут «устаревшими» в свой срок (`stale-date`) и умрут
на 8-м часу. `e7bb0906` можно оставить (одна пустая таблица).
**Влияние на iOS:** новое значение `venue_change` в enum `activityType` (регистрация и удаление
токена) — клиент перегенерировать; старые сборки не затронуты. Новая сборка на старом сервере
получит 400 на регистрацию `venue_change` — клиент должен молча это пережить.
**Demo-mode:** своей логики нет — демо-бот телеграмный, токенов Live Activity у его людей нет,
каждая синхронизация — один поиск токена и ни одного пуша; выкатывается отдельно, как всегда.

---

**Deployed 2026-09-26 (was PENDING; сводный выкат `c372883f`) — медиана времени ответа в дашборде здоровья снова считается (2026-09-22).**
Коммит `07d424fa`. **Только код бота:** без миграций, без env; Mini App не пересобирать.
`medianResponseSeconds` (`admin/utils/user-health-source.ts`) с `a232ee20` (09-07) падал на
`uuid = text` и тихо отдавал «ни одного ответа» каждому пользователю; теперь
`user_id = ANY(…::uuid[])`. Предупреждения модуля печатают первую непустую строку ошибки.
Выкат: обычный рестарт бота.

**Что изменится на проде сразу:** в админке (здоровье пользователей) у тех, кто отвечал боту,
появится медиана ответа; классификация аккаунтов, опирающаяся на неё, начнёт её учитывать.

**Проверка после выката:**

```
ssh root@167.172.178.229 'pm2 logs gennety-bot --lines 2000 --nostream | grep -c "reply timing skipped"'
```

После открытия дашборда здоровья счётчик не растёт, а у активного пользователя в
`GET /admin/users/:id/health` медиана ответа не null.

**Откат:** `git revert 07d424fa` + рестарт бота.

---

**Deployed 2026-09-26 (was PENDING; сводный выкат `c372883f`) — время в промпте агента в `RENDER_TZ`, а не в поясе хоста (2026-09-22).**
Коммит `9fda38f0`. **Только код бота:** без миграций, без env, без зависимостей; Mini App не
пересобирать. `formatClock` / `formatWhen` / `formatEventClock` в `services/prompt-builder.ts`
теперь форматируют явно в `RENDER_TZ` (Europe/Kyiv) — как карточка свидания. Решение — журнал
решений, 2026-09-22 (запись про CI). Выкат: обычный рестарт бота.

**Что изменится на проде сразу:** если дроплет живёт в UTC (не проверено), агент перестанет
называть время свидания, открытия чата и событий хронологии на 3 часа раньше карточки. Если
пояс дроплета уже Europe/Kyiv — не изменится ничего.

**Проверка после выката:** пояс хоста (для записи) и живой ответ агента:

```
ssh root@167.172.178.229 'timedatectl | grep "Time zone"'
```

Затем в Телеграм у аккаунта с назначенным свиданием спросить агента «во сколько откроется
чат?» — названный час обязан быть временем свидания с карточки минус 1 ч.

**Откат:** `git revert 9fda38f0` + рестарт бота.

---

**Deployed 2026-09-26 (was PENDING; сводный выкат `c372883f`) — вопросы Profiler'а в iOS: `GET /v1/me/profiler` + `POST /v1/me/profiler/answer` (2026-09-22).**
Коммит `bc196757`. **Только код бота:** без миграций (все колонки `profiler_*` давно есть),
без env, без новых зависимостей; Mini App не пересобирать — он эти маршруты не читает.
Два новых JWT-маршрута (`services/profiler-native.ts`): GET отдаёт живой вопрос или открывает
положенный батч, POST принимает ответ / Skip / отказ. Телеграм-путь переписан только
структурно — общие функции вынесены из `services/profiler.ts`, поведение то же (все тесты
Profiler'а зелёные). Решение — журнал решений, 2026-09-22. Выкат: обычный рестарт бота.

**Что изменится на проде сразу:** ничего, пока iOS-сборка не зовёт `GET /v1/me/profiler`.
Когда начнёт — мобильные аккаунты (`platform = mobile`) впервые получат вопросы; у кого
`profiler_next_at` ещё null (никогда не взводился), первый вопрос появится при первом же
открытии «Сегодня». Воркер Profiler'а не изменён.

**Проверка после выката** (JWT активного аккаунта с завершённым онбордингом и полом):

```
curl -s -H "Authorization: Bearer $JWT" https://dating-api.gennety.com/v1/me/profiler | jq
# → {} или {"question":{"id":"f_…","text":"…"},"remaining":3}; повторный GET — тот же вопрос
curl -s -X POST -H "Authorization: Bearer $JWT" -H 'Content-Type: application/json' \
  -d '{"questionId":"<id из GET>","skip":true}' https://dating-api.gennety.com/v1/me/profiler/answer | jq
# → {"outcome":"next","question":{…},"remaining":2}  (или "done" на последнем)
curl -s -o /dev/null -w '%{http_code}\n' -X POST -H "Authorization: Bearer $JWT" -H 'Content-Type: application/json' \
  -d '{"questionId":"<тот же id>","skip":true}' https://dating-api.gennety.com/v1/me/profiler/answer
# → 409 (question_not_active)
curl -s -o /dev/null -w '%{http_code}\n' -X POST -H "Authorization: Bearer $JWT" -H 'Content-Type: application/json' \
  -d '{}' https://dating-api.gennety.com/v1/me/profiler/answer        # → 400
```

Проверять лучше на своём тестовом аккаунте: GET открывает настоящий батч, а Skip пишет
настоящую строку `profiler_answers` (вопрос вернётся один раз, как после Skip в Телеграм).

**Откат:** `git revert bc196757` и рестарт. Ответы, записанные из приложения, остаются
обычными строками `profiler_answers` — старый код читает их как телеграмные. Живой вопрос,
открытый приложением у `both`-пользователя, заберёт штатная 6-часовая зачистка воркера; у
мобильного он просто повиснет до следующего выката (воркер мобильных не трогает) — вреда нет.
**Влияние на iOS:** новые маршруты; старые сборки их не зовут. Новая сборка на старом сервере
получит 404 от `/v1/me/profiler` (маршрут падает в `/v1/me`) — клиент должен молча скрыть блок.
**Demo-mode:** своей логики нет — демо-бот телеграмный, маршруты работают тем же кодом для
любого JWT демо-API; выкатывается отдельно, как всегда.

---

**Deployed 2026-09-26 (was PENDING; сводный выкат `c372883f`) — галерея профиля места «Городского гида»: до 10 фото вместо 5 (2026-09-22).**
Коммит `afc88e07`. **Только код бота:** без миграций, без env, без новых
зависимостей; Mini App не пересобирать — витрину он не читает. Правка чтения:
каталог и так хранит до десяти ссылок на место (`CURATED_PHOTO_REFS_MAX = 10`),
повторный импорт или скан не нужен. `SHOWCASE_GALLERY_MAX` 5 → 10: `photoUrls[]`
в `GET /v1/venues/showcase` — до десяти ссылок, `GET /v1/venues/:id/photo/:slot`
принимает слоты 1…9 (слот ≥ 10 — 400). LRU байтов фото: записи 384 → 704
(следуют за константой), байтовый потолок 48 → 96 МБ — на дроплете ~1,2 ГБ
свободно при боте ~250 МБ. Решение — журнал решений, 2026-09-22. Выкат: обычный
рестарт бота.

**Цена:** каждое фото галереи, до которого человек долистал, — один платный
запрос Places Photo, если процесс ещё не качал его для кого-то другого; дальше
12 ч живёт в памяти для всего города. Новые слоты 5…9 оплачиваются только при
пролистывании — список витрины их лишь подписывает (бесплатно).

**Проверка после выката** (JWT любого аккаунта с городом `ua:kyiv`):

```
curl -s -H "Authorization: Bearer $JWT" "https://dating-api.gennety.com/v1/venues/showcase?cityKey=ua:kyiv" \
  | jq '[.venues[].photoUrls | length] | max'                       # → 10 (было 5)
curl -s -o /dev/null -w '%{http_code} %{content_type}\n' "<photoUrls[9] из ответа>"   # без заголовка → 200 image/*
# ссылка слота 9 с путём, заменённым на /photo/10 → 400 bad-link
```

**Откат:** `git revert afc88e07` и рестарт. Уже выданные ссылки слотов 5…9
после отката отвечают 400 — клиент показывает то, что загрузилось.
**Влияние на iOS:** совместимо в обе стороны. Старый сервер шлёт ≤ 5 — новый iOS
рисует сколько пришло; новый сервер шлёт ≤ 10 — новый iOS показывает первые пять
на карточке и все в профиле, старый iOS сам режет до пяти.
**Demo-mode:** своей логики нет — демо отдаёт витрину тем же кодом из своего
каталога (там тоже до десяти ссылок на место); выкатывается отдельно, как всегда.

---

**Deployed 2026-09-26 (was PENDING; сводный выкат `c372883f`) — обложка места свидания в `/v1/date/state`: `venue.photoUrl` / `venue.thumbnailUrl` (2026-09-22).**
Коммит `49b8bc35`. **Только код бота:** без миграций (колонка `venue_photo_name`
давно есть), без env, без новых зависимостей; Mini App не пересобирать — он новые
поля не читает. Ответ аддитивный: `DateStateVenue` получил два НЕОБЯЗАТЕЛЬНЫХ поля —
подписанные ссылки на `/v1/venue-change/photo/:token` (тот же подписант, что у
борда смены места), `null`, когда у места нет фото. Решение — журнал решений,
2026-09-22. Выкат: обычный рестарт бота.

**Проверка после выката** (JWT любого аккаунта с назначенным свиданием):

```
curl -s -H "Authorization: Bearer $JWT" https://dating-api.gennety.com/v1/date/state | jq '.match.venue'
# → есть photoUrl/thumbnailUrl вида https://dating-api.gennety.com/v1/venue-change/photo/<base64url>?w=1200&e=…&sig=…
curl -s -o /dev/null -w '%{http_code} %{content_type}\n' "<photoUrl из ответа>"   # без заголовка → 200 image/*
```

**Откат:** `git revert 49b8bc35` и рестарт. **Влияние на iOS:** панель свидания на
карте показывает фото места; старые сборки поля не декодируют и не замечают.
**Demo-mode:** своей логики нет — демо назначает место тем же путём V2, поле просто
появляется в ответе.

---

**Deployed 2026-09-26 (was PENDING; сводный выкат `c372883f`) — реферальная программа платит только билетами; приглашение убрано из воронок Premium (2026-09-22).**
**Бот + СХЕМА + Mini App.** Флаг `REFERRAL_FEATURE_ENABLED` в проде выключен и
остаётся выключенным — пользователи ничего не увидят, пока основатель его не
включит. Решение: `docs/architecture/decisions/` → 2026-09-22.

1. **База:** миграция `20260922120000_referral_ticket_rewards` — две новые таблицы
   (`referral_qualifications`, `referral_identities`), ничего не переписывает и не
   удаляет; едет общим `db:deploy`. Старый код новых таблиц не читает, поэтому
   порядок «миграция, потом рестарт» безопасен и обратно.
2. **Окружение:** новые необязательные `REFERRAL_TICKETS_PER_FRIEND` (1),
   `REFERRAL_INVITEE_TICKETS` (1), `REFERRAL_MAX_REWARDED_FRIENDS` (20) —
   умолчания верны, ставить не нужно. `REFERRAL_LADDER` и
   `REFERRAL_INVITEE_PREMIUM_MONTHS` больше не читаются — убрать из `.env`, если есть.
3. **Бот:** рестарт процесса. **Mini App:** пересобрать (`referral.html`,
   `premium.html`, `venue-change.html`, `ticket.html`, `tickets.html`, `onboarding.html`).

**Проверка после выката (при выключенном флаге):** `GET /v1/me/referral` → 404
(как и было); экран Premium и доска смены места без чипа приглашения;
`GET /v1/venue-change/...` отдаёт `referralEnabled: false`. **Когда основатель
включит флаг:** друг проходит верификацию → у пригласившего и у друга по +1 в
`ticket_balance`, в `ticket_ledger` две строки `referral_reward` с ключами
`referral:<qualificationId>:referrer|invitee`, строка `referral_qualifications`
со статусом `credited`; `premium_until` обоих не изменился, в
`subscription_ledger` строк не прибавилось.

**Откат:** `git revert` и рестарт; таблицы можно оставить — старый код их не
читает. Выплаченные билеты остаются у пользователей.

**Влияние на iOS:** `ReferralState` сменил форму (только билеты). Старые сборки
при выключенном флаге его не запрашивают (404), при включённом — не декодируют и
просто не показывают чип/хаб; премиальных обещаний они больше не увидят.
`VenueBoardState.referralEnabled` оставлен (обязателен в контракте) и всегда `false`.
**Demo-mode:** отдельной логики нет.

---

**Deployed 2026-09-22 07:15 UTC (попытка 2) — витрина «Городского гида» = топ города.**
Прод = `4315bc66` (рефералка `5bd5dcfc` — не выкачена, PENDING у своей сессии); сухой rsync — 13 файлов,
удалений нет; drift-гейт `OK`; бот `online`, рестарты стабильны (3 → 3 за окно
гейта), ошибок в логе нет; **La Coupole: прод — активных 5 → 0; демо — активных
копий не было (0 → 0)**; витрина `ua:kyiv` с дроплета — 62 места, первые Кафе Fandom,
Steakhouse, Très Branché, без фото 0, предупреждений `[showcase]` нет; публичный
ping 200, `/v1/venues/showcase` без токена 401. Откат-копия
`/opt/gennety-prev-20260922-071457`. На iPhone основателя — ещё не подтверждено.

Было PENDING — витрина «Городского гида» = топ города (2026-09-22). Только код бота:
без миграций, без новых зависимостей, без env. `GET /v1/venues/showcase` для
`ua:kyiv` отдаёт ручной список основателя — 62 места (`SHOWCASE_PICKS` в
`apps/bot/src/services/showcase-curation.ts`) вместо 24 лучших по приоритету;
город без списка — правило (premium первым, одна карточка на бренд, без
`alternative` и грузинской/крымскотатарской/узбекской кухни, плова, шаурмы).
Потолок 64, строки дальше радиуса города отброшены. Кэш фото-прокси вырос до
384 записей / 48 МБ. Решение — журнал решений, 2026-09-22.

**Плюс одна запись данных — прод И демо:** парижская La Coupole
(`place_id = 'ChIJYafZxs5x5kcRiDaXQXadCBY'`, 5 строк на базу, по копии на вуз)
выключается `active = false` — решение основателя. Из файлов каталога она уже
убрана (`excludedPlaces` манифеста, `approved.json`), так что импорт её не
вернёт. Откат этой записи: тот же `updateMany` с `active: true`.

Выкат: `git archive 4315bc66` — **ровно этот коммит, не свежий `main`**: следом
в `main` лёг `5bd5dcfc` (реферальная программа другой сессии со своей миграцией),
и её выкат — решение её владельца; парижская La Coupole в `7321c620` — только
файлы каталога, боту в рантайме не нужны. Скрипт основателя:
`bash ~/gennety-backups/deploy-showcase.sh` (сухой rsync с остановкой на любом
удалении → копия `/opt/gennety-prev-<ts>` → rsync `--checksum` → drift-гейт →
`pm2 restart gennety-bot` → health с автооткатом → La Coupole off → проверка витрины).

**Попытка 1 — 2026-09-22 07:07 UTC, ложный откат.** Сухой rsync чистый (13 файлов,
ни одного удаления), drift-гейт `OK` (новый скрипт терпит `canvas_*`), рестарт — и
health-гейт пинговал `127.0.0.1:3100/v1/ping`: это АДМИН-API (bearer на всём → 401),
публичный — `:3101` (Caddy `dating-api` → `localhost:3101`, `environments.md`).
401 прочитан как «бот мёртв» → код откачен из `/opt/gennety-prev-20260922-070749`,
второй рестарт. Бот всё время был жив: в 07:10 `online`, публичный ping 200. На
проде — прежний код, La Coupole не тронута. Скрипт исправлен: ping на `:3101` с
проверкой `"ok":true`. Цена попытки — два рестарта бота подряд.
`pnpm install` и `db:deploy` не нужны (lockfile и схема не менялись); drift-гейт —
по ранбуку.

Проверка на сервере (без JWT, читает прод-БД с самого дроплета):

```sh
cd /opt/gennety && ./apps/bot/node_modules/.bin/tsx -e \
  'import("./apps/bot/src/config.ts").then(() => import("./apps/bot/src/services/curated-venue.ts")).then(async (m) => { const p = await m.getShowcaseVenues("ua:kyiv"); console.log(p.length, p.slice(0, 3).map((x) => x.name)); process.exit(0); })'
# ожидается: 62 [ 'Кафе Fandom', 'Steakhouse', 'Très Branché' ]
pm2 logs gennety-bot --lines 300 --nostream | grep '\[showcase\]'   # пусто = все 62 нашлись
```

На iPhone: первая карточка — Кафе Fandom, в карусели 62 места, нет Mama Gochi /
CHINA MA / Софры. Откат: вернуть `/opt/gennety-prev-<ts>` + `pm2 restart
gennety-bot` (данные не менялись). **Демо:** та же логика, демо на старом коде до
своего выката. **iOS:** без изменений — клиент рисует сколько пришло (проверить
на телефоне плотность 62 булавок).

**Deployed 2026-09-22 — сводный выкат всего `main` (`28313fb6`) на прод, 00:31–00:57 UTC.**
**Бот + СХЕМА + Mini App.** Каждый блок ниже с пометкой «Deployed 2026-09-22 (was
PENDING; сводный выкат `28313fb6`)» уехал этим выкатом — живо состояние `main` на
`28313fb6`. **Демо НЕ выкачено.** Решение и отступления: `docs/architecture/decisions/`
→ 2026-09-21 и 2026-09-22.

1. **Страховка.** JSON-бэкап всех 54 таблиц (`scripts/dump-prod-backup.mjs`) у
   основателя на Mac, вне репо: `~/gennety-backups/prod-backup-2026-09-21T23-06-31Z.json`.
   Копия прод-дерева для отката: `/opt/gennety-prev-20260922` (с `node_modules`,
   `.env`, `keys/`).
2. **Код.** `git archive 28313fb6` → rsync с исключениями ранбука. Удалён ровно один
   файл — `apps/webapp/src/ticket/MockPayment.tsx` (снят в `983b7f1e`).
3. **Дроплет.** `pnpm install --frozen-lockfile`, `db:generate`, сборка Mini App —
   **не** `pnpm build` (ранбук, «Not `pnpm build` on the droplet»).
4. **База.** `db:deploy` — 8 миграций (`20260908120000_virality_tracking` …
   `20260921120000_message_image_urls`), `migrate status` — up to date. До наката
   чтением проверено: ни одного их объекта в базе не было (`proxy_messages.reaction`
   тоже).
5. **Drift-гейт** остановил первый прогон до рестарта: в базе пять чужих таблиц
   `canvas_*` с данными. Не удалены; `db:drift-check` теперь их терпит
   (`FOREIGN_TABLES`), любое другое расхождение — по-прежнему DRIFT.
6. **Окружение.** `.env` не менялся (снимок `.env.bak.20260922-003108`), сверен по
   именам со всеми 23 проверками старта нового кода — проходят. `gennety-bot`
   пересоздан с `--kill-timeout 30000` (дренаж 20 с).
7. **Mini App** собран на дроплете → `/var/www/dating-app`; прежний —
   `/var/www/dating-app.prev-20260922-005609`.

**Проверено после выката:** через 2,5 ч `online`, 0 рестартов; в логе
`Bot @gennetybot started`, API на `127.0.0.1:3100`/`3101`, `Announcement fan-out
scheduled`, `Venue re-validation scheduled`; `/v1/ping` — ok;
`/v1/venues/showcase`, `/v1/inbox`, `/v1/frequent-places` — 401 (до выката 404);
шесть страниц Mini App и `date-terminal.html` — 200; `radar/a/{fp1,ma3,fa2,mp1}.jpg`
— `image/jpeg`. `WEBAPP_URL` — https; `PUBLIC_BASE_URL` не задан (дефолт
`https://dating-api.gennety.com`). `curated_venues.city_key` заполнен у всех 1712
(Киев — 1278), бэкфилл города не нужен.

**Проверено на iPhone основателя (2026-09-22):** каталог города (витрина
`/v1/venues/showcase`) появился в iOS-приложении — то, ради чего выкат затевался.

**Не проверено — нужен телефон или JWT:** несколько снимков в одном ходе чата, инбокс, часто посещаемые места, email-OTP и
429, прокси-чат после отмены — по пунктам «проверка после выката» в блоках ниже.

**Откат кода** (миграции остаются — они только добавляют):
`pm2 delete gennety-bot`, `mv /opt/gennety /opt/gennety-failed-<ts>`,
`cp -a /opt/gennety-prev-20260922 /opt/gennety`, затем команда пересоздания из
ранбука; Mini App — `rsync -a --delete /var/www/dating-app.prev-20260922-005609/
/var/www/dating-app/`. **Безопасен только до первого удаления аккаунта** (A13): после
него в журналах покупок и жалобах появятся строки с `NULL` в связях, которые старый
Prisma-клиент считает обязательными.

**Осталось — решения и руки основателя:**
- Чьи пять таблиц `canvas_*` в прод-базе (их нет ни в коде, ни в миграциях).
- Политика конфиденциальности: `LEGAL_DOCS_VERSION` поднят в коде и уже пишется в
  новые согласия — опубликовать §4/§11/§16 на сайте (`src/app/privacy/page.tsx`) и
  `legal/privacy-policy.md`.
- Twilio: Fraud Guard и ограничения по странам (A13, кодом не делается).
- История активности: `pnpm activity:backfill` (пробный) → `pnpm
  activity:backfill:apply` — `chat_events` хранятся 30 дней, окно закрывается.
- Флаги, выключенные в коде: `SHORT_VIDEO_LINKS_ENABLED`, `MEME_REVEAL_ENABLED`;
  тёмные по замыслу: `VOICE_PROMPT_ENABLED`, `PRIME_TIME_APPSTORE_ENABLED`,
  `PROFILE_MUSIC_ENABLED`, `HDYHAU_SURVEY_ENABLED`, `EVENTS_FEATURE_ENABLED`,
  `PRIME_TIME_ENABLED`, `CAMPUS_DROP_ENABLED`.
- Через ~10 ночей, когда `photo_refs` Киева заполнятся: `VENUE_REVALIDATION_BATCH_SIZE=10`.
- Внешний админ-дашборд должен переживать `reporter` / `reported` / `userId` = `null`.
- Контрольное удаление тестового аккаунта — чистка во всех четырёх бакетах.

**Демо — отдельным выкатом, не сделано:** `scripts/deploy-demo.sh` не запускать из
воркtree (корневой `node_modules` там симлинк — rsync заменит им настоящий); в
скрипте `pnpm build` (память дроплета) и `db:push` — решить push или migrate для
демо-базы; бакеты `voice-prompts-demo` и объявлений в демо-Supabase и их явные имена
в `.env.demo`; пересоздать `gennety-demo` с `--kill-timeout 30000`; `pnpm demo:seed
-- --photos=<dir>` для восьми новых кукол.

**Как выкатывали:** записи на прод автоклассификатор Claude Code агенту не дал —
скрипты (стоп до рестарта при любой ошибке, автооткат по health-гейту) запускал
основатель через `!`; агент готовил их и разбирал вывод.

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — чат: один ход несёт до десяти снимков (`imageUrls`), 2026-09-21.**
**Бот + СХЕМА.** Схема: колонка `messages.image_urls` (`text[]`, дефолт `{}`) —
добавление, ничего не переписывает и не удаляет. Webapp и переменные окружения
не меняются.

1. **База:** миграция `20260921120000_message_image_urls` (дописана 2026-09-21
   перед сводным выкатом — изначально блок велел `db push`, а миграции не было;
   `db push` против прода больше не используется, см.
   `packages/db/prisma/migrations/README.md`) — едет общим `db:deploy`.
2. Бот: сборка и рестарт процесса публичного API.
3. Webapp: не нужен — Mini App чат приложения не читает.

**Проверка после выката:** `POST /v1/chat/message` с `imageUrls` из двух своих
путей (`<userId>/<ts>.jpg`) — 200 и ОДИН ответ агента, в котором он видел оба
кадра; `GET /v1/chat/history` на тот же ход — `imageUrls` из двух путей и
`signedImageUrls` из двух ссылок, а `imageUrl` / `signedImageUrl` — первый из
них. Чужой путь в списке — 403 всему ходу, одиннадцать путей — 413. Старая
сборка, шлющая одно `imageUrl`, работает как раньше.

**Откат:** `git revert` коммита и рестарт бота. Колонку сносить не нужно:
пустой `text[]` старому коду не мешает, а данные в ней — снимки уже
отправленных ходов.

**Влияние на iOS:** приложение шлёт список и рисует альбом в пузыре (своя
запись в Gennety-iOS). До выката клиент обязан слать один снимок — лимит
выбора в чате держится числом `ChatModel.attachmentLimit`.
**Demo-mode:** отдельной логики нет.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — брифинг перед свиданием уходит с экранов в T+2ч: верхняя граница гейта `iceBreakers` / `wingmanHint` (2026-09-15).**
**Только бот (публичный API).** Коммит `74c642cc`. Схема, миграции, webapp и переменные окружения не
меняются. `/v1/matches/current` отдаёт `iceBreakers: []` и `wingmanHint: null` начиная с
`agreedTime + 2ч` (`preDateBriefingVisibility`); раскрытие подсказки в T-1.5ч прежнее. Telegram-рассылка
айсбрейкеров и wingman не затронута.

1. Бот: сборка и рестарт процесса публичного API.
2. Webapp: не нужен — Mini App эти поля не читает.

**Проверка после выката:** матч в `scheduled` с `agreedTime` больше двух часов назад (dev-БД или
Sandbox) — `GET /v1/matches/current` его стороной: `iceBreakers` пустой, `wingmanHint` `null`, хотя
колонки `iceBreakersA/B` и `wingmanHintA/B` в строке заполнены. Тот же матч с `agreedTime` через час —
оба поля на месте.

**Откат:** `git revert 74c642cc` и рестарт бота — состояния нет.

**Влияние на iOS:** клиент рисует брифинг на «Сегодня», пока сервер его отдаёт (своя запись в
Gennety-iOS). До выката карточка «Темы на вечер» после свидания висит до T+24ч, пока матч не станет
`completed`; после — уходит в T+2ч. Контракт OpenAPI по форме не менялся, только описания полей.
**Demo-mode:** отдельной логики нет.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — маскот входного экрана: кисти за спиной, пока он спиной (2026-09-15).**
**Только webapp.** Коммит `47cfb812`. Схема, миграции, бот и переменные окружения не меняются.
Меняется только порядок слоёв в SVG маскота (`apps/webapp/src/mascot-welcome.ts`): в петле и
в приветствии до поворота белые кисти рисуются ЗА телом, с кадра поворота — перед ним, как раньше.

1. Webapp: `pnpm --filter @gennety/webapp build` и выкладка `dist/` — меняется бандл
   `onboarding.html`. Демо собирает свой бандл — пересобрать и его.
2. Бот: рестарт не нужен.

**Проверка после выката:**

```
# в бандле онбординга группа кистей стоит перед телом в разметке — ожидается 1:
grep -o 'mw-gloves"></g><g class="mw-body"' dist/assets/onboarding-*.js | wc -l
```

Руками: новый аккаунт (маскот играет один раз на пользователя) или dev-превью
`?preview=welcome:loop:6150` — он спиной, правая кисть на нижнем крыле спрятана за телом, не
белый кружок поверх крыла. `?preview=welcome:greet:1300` — лицом к нам, кисти перед нижними
крыльями, как раньше.

**Откат:** `git revert 47cfb812` и пересборка webapp — состояния нет.

**Влияние на iOS:** та же правка в нативном порте (`MascotRenderer`/`MascotFrame` в
Gennety-iOS), своя запись; контракт OpenAPI не менялся.
**Demo-mode:** отдельной логики нет — демо показывает тот же входной экран.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — Prime Time на iOS: App Store-пропуск `prime_time_pass`, `POST /v1/prime-time/appstore/transaction` (2026-09-14).**
**Схема Prisma не меняется, миграций нет.** Новые переменные окружения, обе необязательные:
`PRIME_TIME_APPSTORE_ENABLED` (по умолчанию `false` — выкатывается ВЫКЛЮЧЕННЫМ) и
`PRIME_TIME_APPSTORE_PRODUCT_ID` (по умолчанию `prime_time_pass`). Код: новый маршрут и сервис
(`services/appstore-prime-time.ts`), ветка Prime Time в вебхуке App Store, фильтр `appstore:` в
Stars-свипе и возврате при смерти матча, `features.primeTimePass` + `primeTimeProduct` в
`/v1/app/config`, правило «нет пути покупки» учитывает приложение (только при включённом флаге).
Спека: `reportPrimeTimePurchase`, `PrimeTimePurchaseAck`, `AppStoreRefusal`. Журнал решений —
запись 2026-09-14 «Prime Time на iOS».

**Порядок выката:** обычный рестарт бота с флагом `false` — поведение прода побитово прежнее (есть
тест). **Включение — отдельным шагом и только в таком порядке:** (1) consumable `prime_time_pass`
одобрен в App Store Connect; (2) вышла iOS-сборка со шторкой пропуска; (3)
`PRIME_TIME_APPSTORE_ENABLED=true` + рестарт. Включить раньше (2) — пары из двух
приложенческих аккаунтов увидят замок, а старая сборка предложит им только Premium. На старте с
флагом `true` без `APPSTORE_KEY_PATH`/`APPSTORE_KEY_ID`/`APPSTORE_ISSUER_ID` бот откажется
запускаться (`runtimeConfigurationErrors`).

**Проверка после выката** (флаг выключен):

```
curl -s "$API/v1/app/config" | jq '{pass: .features.primeTimePass, product: .primeTimeProduct}'
curl -s -o /dev/null -w '%{http_code}\n' -X POST -H "Authorization: Bearer $JWT" \
  -H 'content-type: application/json' -d '{}' "$API/v1/prime-time/appstore/transaction"
```

Ожидается: `{pass: false, product: null}`; маршрут — `404`. **После включения:** тот же `config`
отдаёт `{pass: true, product: "prime_time_pass"}`, пустое тело — `400 Missing jws`; настоящая
покупка из TestFlight-песочницы → `200`, в `prime_time_purchases` строка `settled` с
`external_payment_id = 'appstore:<id>'`, у матча `prime_time_unlocked_at` не null, основателю пришло
«💰 Покупка — …» с пометкой Sandbox.

**Откат:** `PRIME_TIME_APPSTORE_ENABLED=false` + рестарт. Уже открытые полосы остаются открытыми
(это свойство матча); строки `refund_manual` разбираются руками по алертам.

**Demo-mode:** без изменений — демо-бот телеграмный, JWT-маршрута не видит, флаг там не
включается. **iOS:** клиент в Gennety-iOS той же датой; до включения флага он показывает только
путь в Premium.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — голосовые визитки, нативная половина: signed PUT, потолок 30 с, выход из шага онбординга, свежая ссылка партнёра (2026-09-14).**
**Схема Prisma не меняется, миграций нет, новых переменных окружения нет.** Только код:
`/v1/me/voice-prompt/upload-url` чеканит signed PUT Supabase, коммит принимает `uploadPath`
(base64 остаётся запасным путём), новые `POST /v1/onboarding/interview/voice-prompt` и
`GET /v1/matches/:id/partner-voice-prompt`, `VOICE_PROMPT_MAX_DURATION_SECONDS` 60 → 30 (оба рельса;
копия `voicePromptTooLong` ×5). Журнал решений — запись 2026-09-14 «голосовые визитки, нативная
половина».

**Порядок выката:** обычный рестарт бота. **Флаг `VOICE_PROMPT_ENABLED` остаётся выключенным** —
пока он выключен, все маршруты отвечают 404 и поведение прода не меняется ни для кого. Включение —
отдельное решение основателя; перед ним: бакет `SUPABASE_VOICE_BUCKET` (по умолчанию `voice-prompts`)
должен существовать и быть приватным — signed upload на несуществующий бакет отвечает отказом, и
клиент уйдёт на base64 молча.

**Проверка после выката** (флаг выключен): `curl -s -o /dev/null -w '%{http_code}' -X POST
-H "Authorization: Bearer $JWT" -H 'Content-Type: application/json' -d '{"contentType":"audio/mp4"}'
"$API/v1/me/voice-prompt/upload-url"` → `404`. **После включения флага** (на тестовом аккаунте):

```
curl -s -X POST -H "Authorization: Bearer $JWT" -H 'Content-Type: application/json' \
  -d '{"contentType":"audio/mp4"}' "$API/v1/me/voice-prompt/upload-url" | jq
# → uploadUrl — https://…/storage/v1/object/upload/sign/voice-prompts/<userId>/<ts>-<hex>.m4a?token=…,
#   uploadPath — <userId>/<ts>-<hex>.m4a, maxDurationSec — 30
curl -s -X PUT -H 'Content-Type: audio/mp4' --data-binary @clip.m4a "$UPLOAD_URL"   # 200
curl -s -X POST -H "Authorization: Bearer $JWT" -H 'Content-Type: application/json' \
  -d "{\"uploadPath\":\"$UPLOAD_PATH\",\"durationSec\":12}" "$API/v1/me/voice-prompt" | jq
# → voicePrompt.durationSec ≈ 12, waveform — 40 чисел 0..100, audioUrl подписан
```

Чужой `uploadPath` → 403; `uploadPath` без PUT → 409 `upload-missing`.

**Откат:** свободный, только код — `git revert` и рестарт; уже сохранённые записи совместимы с обеими
версиями (строка та же). **Влияние на iOS:** клиент голосовых визиток (Gennety-iOS, запись 2026-09-14)
пользуется новыми маршрутами; без этого выката он видит 404 и прячет фичу — ровно как при выключенном
флаге. **Demo-mode:** не затронут — у куклы голосового нет, демо ходит телеграм-рельсом.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — Type Radar на iOS: JWT на `/v1/radar/*`, `GET /v1/radar/state`, `imageUrl` в колоде (2026-09-14).**
**Схема Prisma не меняется, миграций нет, новых переменных окружения нет** (`WEBAPP_URL` уже
задан — по нему бот строит ссылки мини-аппа). Только код: `routes/radar.ts` принимает оба рельса,
отдаёт абсолютный `imageUrl` и новую ручку состояния; продолжение онбординг-чата после сабмита —
только для `tma`. Спека: три пути + схемы `Radar*`. Журнал решений — запись 2026-09-14 «Type Radar
поехал на iOS».

**Порядок выката:** обычный рестарт бота; мини-апп пересобирать не нужно (его провод не менялся).
**Но картинки для iOS есть только вместе с блоком «Type Radar v2» ниже (тоже PENDING).** Колода
ствола отдаёт id архетипов (`fp1…ma3`), а на `dating-calendar.gennety.com/radar/a/` до выката v2
лежат файлы старой деки: проверено 2026-09-14 — `fp1.jpg` отвечает `200 text/html` (заглушка
`try_files`). Выкатывать этот блок вместе с v2 (сервер → `deploy-webapp.sh`, как там описано) или
после; раньше — iOS получит колоду с неоткрывающимися снимками.

**Проверка после выката** (`$JWT` — аккаунт с возрастом ≤ 28 и заданным предпочтением; `$TMA` —
initData того же человека из мини-аппа):

```
curl -s -H "Authorization: Bearer $JWT" "$API/v1/radar/state" | jq
curl -s -H "Authorization: Bearer $JWT" "$API/v1/radar/deck" | jq '{band, n: (.cards|length), first: .cards[0].imageUrl}'
curl -sI "$(curl -s -H "Authorization: Bearer $JWT" "$API/v1/radar/deck" | jq -r '.cards[0].imageUrl')" | grep -i '^content-type'
curl -s -H "Authorization: tma $TMA" "$API/v1/radar/deck" | jq '[.cards[].photoId]' > tma.json
curl -s -H "Authorization: Bearer $JWT" "$API/v1/radar/deck" | jq '[.cards[].photoId]' | diff - tma.json
```

Ожидается: `state` — `available: true` (или `false` с `band-not-live` у 29+); колода из 12 (24
при `both`); `imageUrl` отвечает `content-type: image/jpeg` — **не `text/html`**: Caddy
`try_files` отдаёт `index.html` со статусом 200 на отсутствующий файл, так что 200 сам по себе
ничего не доказывает; `diff` пуст (один порядок на обоих рельсах). Сабмит из мини-аппа во время
онбординга по-прежнему проигрывает последовательность «думаю» — проверять одним прогоном
dev-бота, как раньше.

**Откат:** свободный, только код — `git revert` и рестарт. Мини-апп рельс `tma` не терял ни в
одной точке. **Влияние на iOS:** клиент перегенерирует спеку и открывает радар из профиля
(Gennety-iOS, своя запись); до выката у клиента `GET /v1/radar/state` → 401/404, и вход не
показывается. **Demo-mode:** не затронут — демо ходит в мини-апп по `tma`, путь прежний.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — координаты места в блоке партнёра: `latitude`/`longitude` в `partnerFrequentPlaces` (2026-09-14).**
**Схема Prisma не меняется, миграций нет.** Только код: `services/frequent-places.ts` отдаёт месту
точку заведения из каталога (`curated_venues.lat/lng` той строки, что называет место) — оба ключа
или ни одного; необязательные `PartnerFrequentPlace.latitude/longitude` в `openapi/gennety-v1.yaml`.
Новых переменных окружения и вызовов Google нет. Журнал решений — запись 2026-09-14 «координаты
места в блоке партнёра».

**Порядок выката:** отдельного шага нет — обычный рестарт бота. Сама функция ещё в очереди: блоки
«часто посещаемые места» (миграция `20260911200000_frequent_places` СТРОГО до кода) и «миниатюры
мест в блоке партнёра» ниже. Все уже в стволе и уезжают одним выкатом.

**Проверка после выката** (`$JWT` — участник активного матча, у партнёра которого блок не пуст):

```
curl -s -H "Authorization: Bearer $JWT" "$API/v1/matches/current" \
  | jq '.match.partnerFrequentPlaces[] | {name, latitude, longitude}'
```

Ожидается: у каждого места либо обе координаты (точка заведения, совпадает с
`curated_venues.lat/lng` строки с этим `place_id` и наименьшим `priority`), либо ни одной; никогда
одна без другой и никогда `null`. Пустой блок у всех до выпуска iOS-трекера — норма (визитов ещё
нет), координаты тогда проверяются только тестами.

**Откат:** свободный, только код — `git revert` коммита и рестарт. Поля необязательные: клиент без
них просто не открывает место на карте. **Влияние на iOS:** клиент перегенерирует спеку и открывает
место на своей карте (Gennety-iOS, своя запись). **Demo-mode:** не затронут — блок в демо пуст по
построению.

---

<!-- A13-REMEDIATION-START -->
**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — ремедиация аудита 2026-09-13 (коды `A13-*`): захват аккаунта по email, прокси-чат после отмены, лимиты кодов (2026-09-14).**
**Все пакеты в стволе. СХЕМА МЕНЯЕТСЯ — одна миграция (пакет 9), порядок выката ниже.** Отчёт аудита вне репо
(`~/Desktop/Gennety-отчёт/Аудит логики 2026-09-13/отчёт.md`), развилки — журнал решений
2026-09-14 «аудит 2026-09-13: ремедиация утверждена».

**Пакет 1 — личность и авторизация (A13-C1, M8, M9, M10, L13, L15).** Схема не меняется.
- **Порядок выката: Mini App РАНЬШЕ бота или одновременно.** `POST /v1/telegram-onboarding/email/verify`
  теперь требует `email` в теле (адрес больше не хранится на пользователе до проверки кода).
  Старый закэшированный бандл после выката бота получит 400 `invalid-email`; новый бандл со
  старым сервером работает.
- `User.email` пишется только вместе с `isEmailVerified: true` (`services/verified-email.ts`).
  Строки прода со старым неподтверждённым адресом безопасны: кто докажет ящик — снимает адрес.
- Новые ответы: Mini App `400 email-plus-alias`, `429 otp-daily-limit`; iOS `/v1/auth/otp/request`
  400 на адрес с `+` (если нет подтверждённого аккаунта ровно с ним), 429 на суточный лимит;
  телефон — 429 при превышении лимита по IP (10/ч) или глобального потолка (100 кодов/ч,
  одно уведомление основателю в час). Константы — `packages/shared/src/constants.ts`.
- Бан / заморозка / расследование отзывают refresh-сессии; `/v1/auth/refresh` для них — 401.
  Access-токен живёт до своих 15 минут.
- Twilio: Fraud Guard и ограничения стран — в консоли Twilio, кодом не делается.
- **iOS:** ничего не ломается; новые 400/429 уже обрабатываются как ошибки ввода/лимита.
- **Демо:** любой код по-прежнему принимается; лимиты те же.

**Пакет 2 — прокси-чат и координация (A13-H1, H3-часть, M7, M13, L22).** Схема не меняется.
- Один гейт для Telegram и приложения (`proxyChatAcceptsMessages`): отменённое, замороженное
  или заблокированное свидание перестаёт пересылать сразу. Telegram-реле идёт через тот же
  `relayProxyMessage` — теперь штампует `deliveredAt` и шлёт пуш app-only партнёру.
- Отказ или молчание на запрос контакта (Variant B) переводят пару на анонимный чат в T-1h.
- При выключенном `COORDINATION_FEATURE_ENABLED` Telegram-реле тоже отказывает (как приложение).
- Раскрытие мема — только для `scheduled`/`completed` без блокировки между парой.
- **Демо:** чат визитёра работает (окно открыто и по штампам тика); уведомление о закрытии в +25h приходит.

**Пакет 3 — Premium и платежи (A13-H2, H15-сервер, M1, M2, M3, M4, M26, L1–L5).** Схема не меняется.
- **Новый крон** `referral-release` (раз в час, `REFERRAL_RELEASE_CRON_SCHEDULE`), только при
  `REFERRAL_FEATURE_ENABLED`: выпускает реферальные награды, придержанные суточным лимитом.
- Истечение App Store больше не обнуляет `premiumUntil`; возврат вычитает только своё; продление
  кладёт период поверх бонусных месяцев; выдачи идут под `FOR UPDATE` строки пользователя.
- Новые ответы: `409 premium-already-active` на `POST /v1/premium/stars-invoice` (регулярный план при
  живой автопродлеваемой подписке); `409 promo-not-eligible` на `POST /v1/me/promo/claim-deferred`.
- Sandbox-покупки App Store засчитываются, как раньше, но в фаундер-фиде помечены «Sandbox — не выручка».
- Возврат App Store без списания пишет маркер `delta: 0`; история билетов его не показывает.
- **iOS:** 409 на `claim-deferred` новый — перегенерировать клиент по `openapi/gennety-v1.yaml`
  (до этого приложение видит недокументированный ответ и молча ничего не показывает).
- **Демо:** визитёр с уже оформленной подпиской получает отказ вместо второго списания; остальное без изменений.

**Пакет 4 — Mini App (A13-H15-клиент, H16, M28–M33, L16, L23–L25).** Схема не меняется.
- **Выкатывать Mini App вместе с ботом** (как и пакет 1): доска смены места и гейт билета теперь
  получают подписанные ссылки фото из `/state`/`/catalog` (`photoUrls`) и из состояния гейта
  (`myPhotoSignedUrl`/`partnerPhotoSignedUrl`). Старые адреса с initData (`?tma=`, `?a=`) сервер пока
  принимает — для закэшированных бандлов. Ссылки строятся от `PUBLIC_BASE_URL`.
- OpenAPI: необязательные `photoUrls` у мест доски, `kept` у результата лайка — только добавления.
- Premium при сбое загрузки показывает экран ошибки с повтором, а не оффер; бесплатная экспресс-смена
  места сразу показывает итог; кнопки оплаты защищены от двойного нажатия.
- **Демо:** экспресс-смена в демо бесплатна и раньше упиралась в тот же дефект — теперь доходит до итога.

**Пакет 5 — жизненный цикл матча и площадки (A13-H3, H4, H5, H6, M14–M16, M19, M20, L6, L19–L21, L28).** Схема не меняется.
- **Эффект сразу после рестарта:** app-only аккаунты с Telegram Login, ошибочно помеченные
  `botBlockedAt`, возвращаются в подбор (фильтр не смотрит на флаг у `platform = mobile`) — ручной
  записи в базу не нужно. Telegram-пользователи, заблокировавшие бота, теперь исключены и из
  одиночного подбора (реметч, пул исчерпания).
- **Первый тик `match-nudge` может отменить старые застрявшие пары:** потолок стагнации теперь
  проверяется на каждой строке планирования, включая «несколько общих слотов» и мёртвый V2-поиск.
  Перед выкатом посмотреть масштаб: `pnpm audit:stuck-matches` (только чтение).
- Свип `negotiating_venue` с истёкшим временем — внутри тика `date-lifecycle` (каждые 2 мин):
  такие пары возвращаются в календарь с объяснением.
- **Счета смены места, выписанные до выката, отклоняются** (нет отпечатка соглашения); пользователь
  перевыпускает счёт на доске. Если такой проскочит — возвращается автоматически.
- Экстренная отмена после начала свидания — отказ (`409 date_started` в приложении).
- **iOS:** возврат в календарь приходит пушем `match.both_accepted`; `409 date_started` — новый код
  отказа отмены (приложение покажет общую ошибку до обновления).
- **Демо:** без заметных изменений (слоты демо начинаются завтра, доска смены места бесплатна).

**Пакеты 6–7 — рантайм бота и верификация (A13-H7, H8, H9, H10, H11, H12, M11, M17, M18, M21–M25, L12, L14, L17, L18, L26, L27).** Схема не меняется.
- **PM2 обязательно пересоздать с `--kill-timeout 30000`** (`gennety-bot` и `gennety-demo`), затем
  `pm2 save`: остановка теперь дренирует очередь до 20 с, а дефолтные 1,6 с убьют процесс посреди
  расчёта. После первого рестарта в логах должно быть `[shutdown] done`.
- **HTTP-серверы слушают `127.0.0.1`** (`HTTP_BIND_HOST`). Проверить, что Caddy проксирует на
  `localhost:3100/3101` и демо — на `localhost:3102`; прямой доступ к портам снаружи пропадёт (так и задумано).
- **До выката посчитать застрявшие строки:** `status='proposed' AND dispatched_at IS NULL` старше 30 минут —
  первый старт их разошлёт (свип застрявшей рассылки).
- Новые необязательные env: `HTTP_BIND_HOST`, `STRANDED_DISPATCH_CRON_SCHEDULE`,
  `NO_MATCH_NOTICE_RETRY_CRON_SCHEDULE`. **Кривое значение любого `*_CRON_SCHEDULE` теперь не даёт
  процессу стартовать.**
- Кроны экспирации и `date-lifecycle` теперь пробрасывают ошибки — фаундер может впервые получить по
  ним алерты; дроп и «пары нет» алертят с первой ошибки.
- «Пары нет» уходит сразу после рассылки дропа и только людям без живой пары.
- Верификация: без фото проверка не стартует (`409 photos_required`), до завершения онбординга с
  подтверждённым контактом — тоже (`409 onboarding_incomplete`); инфраструктурные сбои — повтор, а не
  `pending_review`; реферальная награда требует завершённого онбординга и контакта.
- Новый `POST /v1/auth/logout`; регистрация push-токена снимает его с других аккаунтов; голосовой
  промпт — 10 загрузок в час на пользователя.
- **iOS:** все изменения OpenAPI — добавления. Выпущенный клиент декодирует новые коды 409 как общую
  ошибку (без падения); после перегенерации нужно показать `photos_required`/`onboarding_incomplete`.
- **Демо:** без изменений поведения; интервал демо-драйвера регистрируется при старте, баннер печатается как раньше.

**Пакет 8 — ИИ-агенты и фидбек (A13-M5, M6, M27, L8–L11).** Схема не меняется.
- Фидбек после свидания: форма отвечается один раз на сторону (`409 already-submitted`), рассказ агенту
  её не закрывает; рассказ и голосовая заметка — только в пустую сторону.
- Кнопка экстренной отмены скрыта после начала свидания. Транскрипт меню-агента дописывается (до 200 сообщений).
- **iOS:** 409 на повторную форму описан в OpenAPI.

**Пакет 9 — удаление аккаунта и схема (A13-H13, H14, M12, L7, L29, L30). ЕСТЬ МИГРАЦИЯ.**
- **Порядок строго: миграция `20260914120000_a13_deletion_retention` непосредственно перед рестартом
  кода, в том же выкате, на проде И на демо.** Старый Prisma-клиент считает новые nullable-связи
  обязательными — миграция без нового кода рискует падениями на чтении.
  ```
  cd /opt/gennety/packages/db
  export DATABASE_URL="$(sed -n 's/^DATABASE_URL=//p' /opt/gennety/.env | tail -1 | tr -d '"')"
  ./node_modules/.bin/prisma migrate deploy
  ./node_modules/.bin/prisma migrate status   # Database schema is up to date
  ```
  Миграция только ослабляет ограничения и добавляет таблицу/колонки/индексы — строки не переписываются.
- **`JWT_SECRET` должен быть задан** (прод уже требует): из него выводится ключ хешей надгробий.
  **Ротация `JWT_SECRET` молча осиротит все надгробия** — внести в ранбук ротации секретов.
- **Бакеты Supabase:** удаление аккаунта теперь листает все четыре (selfies, profile-photos,
  chat-attachments, voice-prompts). Отсутствующий бакет без ссылок на него считается пустым; но
  недоступное хранилище или отказ листинга = 503 на удалении. После выката один раз проверить удаление
  тестового аккаунта.
- **Политику конфиденциальности (`legal/privacy-policy.md`) опубликовать вместе с деплоем**; версию,
  «Last Updated» и `LEGAL_DOCS_VERSION` решает основатель (не повышены).
- Удаление аккаунта с возвратом младше 7 дней — `409 refund-in-progress` (`DELETE /v1/me`) / сообщение в
  Telegram; бан/жалобы/блокировки восстанавливаются при повторной регистрации тем же Telegram/телефоном/email.
- Scratch Map начинает реально сохраняться (SQL раньше не разбирался Postgres).
- **Внешний админ-дашборд:** в списке жалоб возможны `reporter: null`/`reported: null`, в покупках — `userId: null`.
- **iOS:** `409 refund-in-progress` на удаление — нужен текст «попробуйте позже»; вход может вернуть
  `status: banned` для повторно зарегистрированного забаненного (значение не новое).
- **Демо:** миграция накатывается и туда; бесплатные платежи демо не создают строк возврата — отложенного удаления там не бывает.

**Проверка после выката.**
```
pm2 logs gennety-bot --lines 80   # старт без ошибок конфигурации
```
Вручную: в Mini App онбординга ввести университетский email → код приходит → verify проходит;
повторный запрос кода 11 раз за сутки → 429. Отменить тестовое свидание в окне T-1h и написать
в прокси-чат из Telegram → «чат недоступен», партнёр ничего не получает.

**Откат.** Код — `git checkout` предыдущего тега и рестарт; Mini App откатывать вместе с ботом.
Схему откатывать не нужно и не следует, но есть оговорка: после выката удаление аккаунта оставляет
строки платежей с `user_id = NULL` и жалобы/блоки с NULL-сторонами — старый код с такими строками
читал бы связи как обязательные. Откатывать код стоит только до первого удаления аккаунта после
выката (проверка: `SELECT count(*) FROM ticket_ledger WHERE user_id IS NULL` и то же для
`subscription_ledger`, `reports`, `user_blocks`); позже — только вперёд.
<!-- A13-REMEDIATION-END -->

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — миниатюры мест в блоке партнёра: `thumbnailUrl` в `partnerFrequentPlaces` (2026-09-13).**
**Схема Prisma не меняется, миграций нет.** Только код: выборка каталога в
`services/frequent-places.ts` читает `photo_refs` и отдаёт месту подписанную ссылку 240 px
на `/v1/venues/:id/photo`; необязательное поле `PartnerFrequentPlace.thumbnailUrl` в
`openapi/gennety-v1.yaml`. Новых переменных окружения нет — те же, что у витрины: подпись
`BOT_TOKEN`, база ссылок `PUBLIC_BASE_URL`, фото `PLACES_API_KEY`. Журнал решений — запись
2026-09-13 «фото мест в блоке партнёра».

**Порядок выката:** отдельного шага нет — обычный рестарт бота. Но сама функция и маршрут
фото ещё в очереди: блоки «часто посещаемые места» (миграция `20260911200000_frequent_places`
СТРОГО до кода) и «витрина ожидания» ниже. Все три уже в стволе и уезжают одним выкатом.

**Проверка после выката** (`$JWT` — участник активного матча, у партнёра которого блок не пуст):

```
curl -s -H "Authorization: Bearer $JWT" "$API/v1/matches/current" | jq '.match.partnerFrequentPlaces'
# ссылка из ответа открывается БЕЗ заголовка авторизации:
curl -s -o /dev/null -w '%{http_code} %{content_type}\n' "<thumbnailUrl из ответа>"
```

Ожидается: у места с фото в каталоге — `thumbnailUrl` вида
`https://dating-api.gennety.com/v1/venues/<uuid>/photo?w=240&e=<ms>&sig=<24 hex>`, у места
без фото ключа нет; по ссылке `200 image/jpeg`. Пустой блок у всех до выпуска iOS-трекера —
норма (визитов ещё нет), миниатюры тогда проверяются только тестами.

**Откат:** свободный, только код — `git revert` коммита и рестарт. Поле необязательное:
клиент без него просто не рисует миниатюру.

**Стоимость:** Place Photo оплачивается только при промахе байтового кэша маршрута (LRU
96 записей / 24 МБ / 12 ч, общий с витриной). **Влияние на iOS:** клиент перегенерирует
спеку и рисует миниатюру (Gennety-iOS, своя запись). **Demo-mode:** не затронут — блок в
демо пуст по построению.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — видео профиля из приложения: `POST/DELETE /v1/me/video`, `video` в `GET /v1/me/photos` и в `partner-photos`, отправка нативного видео в Telegram-питч (2026-09-13).**
**Изменения схемы Prisma нет** — видео ложится в существующий `profiles.profile_media`.
Журнал решений — запись 2026-09-13 «видео профиля из приложения».

1. Бот: обычный рестарт. Webapp не меняется. Бакет — существующий
   `SUPABASE_PHOTO_BUCKET`, новых бакетов нет.
2. На хосте уже обязаны стоять `ffmpeg`/`ffprobe` (валидация видео бота) — ручка ими же
   меряет длительность; без них загрузка отвечает 503 `processing_unavailable`.

**Переменные окружения:** одна новая и необязательная — `PROFILE_VIDEO_API_ENABLED`
(по умолчанию ВКЛ; `"false"` — рубильник: ручки 404, секция в приложении скрыта).

**Проверка после выката:**

```
# ручка жива (без токена — 401, а не 404):
curl -s -o /dev/null -w '%{http_code}\n' -X DELETE https://dating-api.gennety.com/v1/me/video
# приложение увидит секцию:
curl -s -H "Authorization: Bearer $TOKEN" https://dating-api.gennety.com/v1/me/photos | jq '.videoEnabled'
```

**Откат:** `PROFILE_VIDEO_API_ENABLED=false` + рестарт — ручки гаснут, уже загруженные
видео остаются в профиле и уходят партнёрам в Telegram. Полный откат — `git revert`
коммита; нативные видео тогда останутся в `profile_media` путями, и старый код отправит их
в Telegram как `file_id` (альбом партнёра упадёт) — перед полным откатом удалить их:
`DELETE /v1/me/video` за владельцев или вычистить элементы `video` со слэшем.

**Демо-режим:** не затронут. **iOS:** клиентская половина в Gennety-iOS (журнал 2026-09-13);
сборка без выката сервера секцию не показывает (`videoEnabled` отсутствует).

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — инбокс, объявления, пульс и контекст чата: `/v1/inbox*`, `/v1/pulse`, `context` в чате, `/admin/announcements*` (2026-09-13).**
**Есть изменение схемы Prisma** — миграция `20260913090000_inbox_announcements`, аддитивная:
`messages.context` (JSONB, nullable), таблицы `announcements` и `inbox_items`. Проверена на
живом Postgres: база из схемы ствола + эта миграция = схема ветки (`migrate diff` пуст), и
настоящий код рассылки, инбокса, пульса и блока контекста прогнан против таблиц (522
получателя — больше одной пачки `createMany`).

**Порядок выката — миграция СТРОГО ДО кода.** История чата теперь читает `messages.context`,
а `sendPushToUser` пишет в `inbox_items` на каждом пуше из аллоулиста — без миграции это
P2022/P2021 в главном экране iOS и в каждом матч-пуше.

1. **Бакет Supabase `announcements`, ПРИВАТНЫЙ** — создать до первой загрузки медиа
   (Storage → New bucket, public = off). Без него загрузка медиа отвечает 502, остальное
   работает. **✓ Прод: создан 2026-09-21** (Storage API, `public=false`, проект
   `ophztqjrabwemkqwidkq`). Демо — ещё нет.
2. Миграция: `pnpm --filter @gennety/db db:deploy`.
3. Бот: обычный рестарт. Webapp не меняется.

**Переменные окружения:** одна новая и необязательная — `SUPABASE_ANNOUNCEMENT_BUCKET`
(по умолчанию `announcements`). **В `.env.demo` назвать явно**, как все бакеты: иначе демо
унаследует продовый.

**Проверка после выката:**

```
# таблицы на месте:
psql "$DATABASE_URL" -c "select count(*) from inbox_items"
psql "$DATABASE_URL" -c "select count(*) from announcements"
# воркер поставлен (одна строка при старте):
pm2 logs gennety-bot --lines 200 --nostream | grep "Announcement fan-out scheduled"
# инбокс и пульс отвечают (JWT любого тестового аккаунта):
curl -s -H "Authorization: Bearer $JWT" https://dating-api.gennety.com/v1/inbox | head -c 200
curl -s -H "Authorization: Bearer $JWT" https://dating-api.gennety.com/v1/pulse | head -c 200
# админка: черновик → превью на свой телефон (userId своего аккаунта в приложении):
curl -s -X POST -H "Authorization: Bearer $ADMIN_API_KEY" -H "Content-Type: application/json" \
  -d '{"title":"Проверка","teaser":"Тест инбокса","body":"Проверка выката.","audience":{"cityKeys":["kyiv"]},"sendPush":true}' \
  https://api-admin.gennety.com/admin/announcements
```

Ожидается: `{"items":[],"unreadCount":0,"hasMore":false}` на пустом аккаунте, `{"rows":[…],"serverNow":…}`,
`201` с `status: "draft"`. Превью — `POST …/:id/preview {"userId":"<свой>"}` → строка в
инбоксе и пуш на телефон.

**Откат:** `git revert` коммита «Инбокс, объявления, пульс и контекст чата» и рестарт бота.
Миграцию откатывать не нужно: она аддитивная, старый код новых таблиц и колонки не читает.

**Влияние на iOS:** в спеке четыре новые операции (`getInbox`, `markInboxRead`,
`getInboxItem`, `getPulse`), необязательное `context` в `sendChatMessage` и `ChatMessage`,
поля `contextKind`/`contextId` у `sendChatVoice`. Всё аддитивно: текущая сборка iOS
продолжает работать. Колокольчик, капсула, лист, чип и пульс едут своей сборкой iOS и ждут
этого выката; до него новые ручки отвечают 404.
**Demo-mode:** воркер рассылки в демо не ставится; инбокс, пульс и контекст работают как в
проде (`docs/product/domains/inbox-and-announcements.md` → Demo mode).

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — часто посещаемые места: `/v1/frequent-places/*` и блок партнёра в `/v1/matches/current` (2026-09-11).**
**Есть изменение схемы Prisma** — миграция `20260911200000_frequent_places`, аддитивная:
`users.frequent_places_opt_in` (`NOT NULL DEFAULT true`), таблицы `user_place_visits` и
`user_hidden_places`. Коммит `11cf3118`. Идёт ПОСЛЕ миграции музыки
(`20260911190000_profile_music_tracks`) — порядок имён совпадает с порядком приземления.

**Порядок выката — миграция СТРОГО ДО кода.** Prisma без `select` читает все колонки
`users`, так что новый код против базы без миграции падает P2022 на любом чтении
пользователя, а не только в новых местах.

1. Миграция: `pnpm --filter @gennety/db db:deploy`.
2. Бот: обычный рестарт. Webapp не меняется.

**Переменные окружения:** новых нет. Флага у функции нет — она включена сразу, но сбор
идёт только с клиента, который шлёт точки; выпущенного такого клиента сегодня нет
(iOS-трекер едет своей сборкой).

**Проверка после выката:**

```
# колонка и таблицы на месте, все включены по умолчанию:
psql "$DATABASE_URL" -c "select frequent_places_opt_in, count(*) from users group by 1"
psql "$DATABASE_URL" -c "select count(*) from user_place_visits"
# геозоны Киева отдаются (JWT любого тестового аккаунта):
curl -s -H "Authorization: Bearer $JWT" https://dating-api.gennety.com/v1/frequent-places/fences | head -c 300
```

Ожидается: одна строка `t | <все>`, `0` визитов, `"optIn":true` и массив `fences` с
`radiusM` 35/40/50.

**Откат:** `git revert 11cf3118` и рестарт бота. Миграцию откатывать не нужно: она
аддитивная, и старый код новые колонку и таблицы не читает.

**Влияние на iOS:** в спеке пять новых операций (`/v1/frequent-places/*`) и
необязательное поле `SerializedMatch.partnerFrequentPlaces`. Сборка iOS с трекером и
блоком ждёт этого выката; до него ручки отвечают 404, и клиент молчит.
**Demo-mode:** ветки нет; блок в демо пуст по построению (`docs/product/demo-mode.md` →
«Frequently visited places stay empty»).

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — Музыка в профиле (Spotify), оба флага выключены (2026-09-11).**
**Есть изменение схемы Prisma** — миграция `20260911190000_profile_music_tracks`,
чисто аддитивная: новая таблица `profile_music_tracks` (FK на `users`, каскад).
Проверена на живом Postgres: база ствола + эта миграция = схема ветки
(`migrate diff` пуст), настоящий код сервиса прогнан против таблицы.

**Порядок выката — миграция СТРОГО ДО кода.** `/v1/matches/current` теперь выбирает
`musicTracks` у партнёра при любом значении флага, и без таблицы это P2021 на
главном экране iOS. Старый код таблицу не видит, так что «схема раньше кода»
безопасна.

1. Миграция: `pnpm --filter @gennety/db db:deploy` (если baseline на проде ещё не
   принят — сначала шаги из `packages/db/prisma/migrations/README.md`).
2. Бот: обычный рестарт. Webapp не менялся.

**Переменные окружения** — все новые и все необязательные, пока флаг выключен:
`PROFILE_MUSIC_ENABLED=false`, `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`,
`SPOTIFY_TOP_TRACKS_ENABLED=false`, `SPOTIFY_REDIRECT_URI`,
`MUSIC_TRACK_REFRESH_CRON_SCHEDULE` (по умолчанию `20 4 * * *`). С
`PROFILE_MUSIC_ENABLED=true` без ключей бот не стартует (`runtimeConfigurationErrors`),
с `SPOTIFY_TOP_TRACKS_ENABLED=true` — без redirect URI и без первого флага.

**Включение — отдельный шаг основателя, не часть выката:**
1. Приложение на developer.spotify.com/dashboard (владельцу нужен Spotify Premium —
   правило development mode с 2026-02). Ключи — в `/opt/gennety/.env`.
2. `PROFILE_MUSIC_ENABLED=true`, рестарт. Поиск работает у всех.
3. Импорт топа — только для ≤5 тестовых аккаунтов: redirect URI
   `https://dating-api.gennety.com/v1/integrations/spotify/callback` на приложении
   (байт в байт), аккаунты — в User Management приложения,
   `SPOTIFY_TOP_TRACKS_ENABLED=true`. Остальным Spotify отвечает 403, приложение
   показывает «импорт недоступен, найди поиском».

**Проверка после выката:**

```
# таблица на месте
psql "$DATABASE_URL" -c '\d profile_music_tracks'
# флаги видны клиенту и выключены
curl -s https://dating-api.gennety.com/v1/app/config | jq '.features | {profileMusic, spotifyTopTracks}'
# выключенная фича — 404 до авторизации
curl -s -o /dev/null -w '%{http_code}\n' 'https://dating-api.gennety.com/v1/music/search?q=ab'
# главный экран не упал на новом select
curl -s -o /dev/null -w '%{http_code}\n' -H "Authorization: Bearer <jwt>" https://dating-api.gennety.com/v1/matches/current
```

После включения: `GET /v1/music/search?q=radiohead` с JWT → 200 и до 10 треков;
в логе бота на старте — `[cron] Music track refresh scheduled`.

**Откат:** выключить `PROFILE_MUSIC_ENABLED` — ручки 404, поле партнёра пропадает,
cron не планируется, строки остаются. Откат кода при применённой миграции безопасен:
таблицу старый код не видит. Удалять таблицу не нужно.

**Демо:** наследует флаги прода, которые не переопределяет. Включённая на проде
музыка включится и в демо с теми же ключами — это поиск по каталогу, безвредно.
Импорт топа в демо не работает (redirect URI указывает на прод) и включать его там
незачем.

**iOS:** контракт аддитивный — новые пути (тег `music`),
`AppConfig.features.profileMusic` / `spotifyTopTracks`, необязательное
`SerializedMatch.partnerMusicTracks`. Старая сборка ничего не замечает; новая
прячет секцию, пока `features.profileMusic` = false.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — транспортный док на канве Mini App: Uber и карты в одно касание (2026-09-11).**
**Только webapp.** Коммит `d9cd0798`. Схема, миграции и бот не меняются: доку хватает
того, что `/v1/date/state` уже отдаёт (точка и имя места).

1. Webapp: `pnpm --filter @gennety/webapp build` и выкладка `dist/` — меняется бандл
   `canvas.html`. Демо собирает свой бандл — пересобрать и его.
2. Бот: рестарт не нужен.

**Переменные окружения:** одна новая, необязательная и только для СБОРКИ webapp —
`VITE_UBER_CLIENT_ID` (client id нашего developer-приложения Uber; уходит в
Uber-ссылку как `client_id`, атрибуция поездки). Не задана — ссылка уходит без неё;
сейчас её нет, и собирать можно без неё.

**Проверка после выката:**

```
# в бандле канвы есть док:
grep -l "m.uber.com/looking" dist/assets/canvas-*.js
```

Руками: открыть канву в окне радара (T-45m … начало свидания) — над шторкой два
стеклянных острова, «N min by car / You're X km away». «Uber» открывает Uber с местом
свидания в пункте назначения; кнопка карт — Apple Maps на iPhone, Google Maps на
Android, маршрут в выбранном режиме. В пределах 100 м от места док уходит сам; в
`DATE_SCHEDULED` он поднимается тапом по булавке.

**Откат:** `git revert d9cd0798` и пересборка webapp — состояния нет.

**Влияние на iOS:** нет — нативная канва и контракт OpenAPI не менялись.
**Demo-mode:** отдельной логики нет — док идёт за состоянием `/v1/date/state`, как вся
канва.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — Date Terminal (Contact Sync), Stripe и mock-рельс вычищены, хаб вместо `no_candidates` (2026-09-11).**
**Есть изменение схемы Prisma** — миграция `20260911120000_date_terminal_and_hub_fallback`,
аддитивная: `matches.terminal_invite_sent_at`, `matches.terminal_reminder_sent_at`
(обе nullable), `curated_venues.is_hub_fallback` (`NOT NULL DEFAULT false`), плюс одна
строка данных — `UPDATE`, закрепляющий киевский хаб по `place_id`. Коммиты: `983b7f1e`
(платежи), `5e3275a5` (схема + хаб), `af758831` (терминал) и коммит с документацией.

**Порядок выката — миграция СТРОГО ДО кода.** Prisma без `select` читает все колонки
модели, так что новый код против базы без миграции падает P2022 на любом чтении
`matches` и `curated_venues`, а не только в новых местах.

1. Миграция: `pnpm --filter @gennety/db db:deploy` (если baseline на проде ещё не
   принят — сначала шаги из `packages/db/prisma/migrations/README.md`).
2. Webapp: `pnpm --filter @gennety/webapp build` и выкладка `dist/` — в нём новая
   страница `date-terminal.html`. ДО бота или вместе с ним: кнопка T-45m ведёт на
   `${WEBAPP_URL}/date-terminal.html`. Демо собирает свой бандл — пересобрать и его.
3. Бот: обычный рестарт.

**Переменные окружения:** новых нет. `TICKET_PAYMENT_MODE` код больше не читает —
строку можно удалить из `.env` прода и демо (оставленная безвредна).
`TICKET_STARS_ENABLED=true` на проде обязателен, как и был (ассерт на старте). Демо
остаётся с `TICKET_STARS_ENABLED=false`.

**Проверка после выката:**

```
# хаб закреплён (строк по числу доменных копий места):
psql "$DATABASE_URL" -c "select distinct name from curated_venues where is_hub_fallback"
# страница терминала отдаётся:
curl -s -o /dev/null -w '%{http_code}\n' "$WEBAPP_URL/date-terminal.html"
# сообщения терминала и хаб видны в логе бота:
pm2 logs gennety-bot --lines 400 --nostream | grep -E "\[date-terminal\]|hub fallback"
```

Ожидается `ТРІШКИ БІЛЬШЕ на Золотих Воротах` и `200`. На проде
`POST /v1/matches/:id/ticket/settle-no-charge` и `/v1/tickets/store/settle-no-charge`
любому валидному вызову отвечают `404 no-charge-unavailable` — это и есть проверка,
что no-charge не открыт там, где двигаются деньги.

**Откат:** код — свободно; миграцию не откатывать — nullable-колонки и колонка с
дефолтом старому коду безвредны (он перечисляет только известные ему поля).

**Влияние на iOS:** нет — контракт OpenAPI и нативные маршруты не менялись; нативная
канва по-прежнему трясёт сама через `/v1/dates/:id/bump`. **Demo-mode:** платный гейт
и магазин закрываются тапом без экрана оплаты (no-charge вместо mock); сообщений
Date Terminal в демо нет (демо проигрывает жизненный цикл на сдвинутых часах); хаб
работает и в демо, если в демо-базе есть каталог города.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — витрина ожидания на iOS-канве: `/v1/venues/showcase` + подписанные фото мест (2026-09-11).**
**Схема Prisma не меняется, миграций нет.** Только код: роутер `/v1/venues`
(`public/routes/venues.ts`), выборка в `services/curated-venue.ts`, подписи ссылок
в `public/showcase-photos.ts` и общий фото-прокси `public/places-photo.ts` — в него
вынесен цикл ретраев из venue-change, поведение Mini App не меняется. Новых
переменных окружения нет: подпись — `BOT_TOKEN`, база ссылок — `PUBLIC_BASE_URL`,
фото — `PLACES_API_KEY`.

**Проверка после выката** (`$JWT` — токен любого пользователя с городом):

```
curl -s -H "Authorization: Bearer $JWT" "$API/v1/venues/showcase" \
  | jq '.cityKey, (.venues | length), .venues[0].name, .venues[0].thumbnailUrl'
# ссылка из ответа открывается БЕЗ заголовка авторизации:
curl -s -o /dev/null -w '%{http_code} %{content_type}\n' "<thumbnailUrl из ответа>"
```

Ожидается `"ua:kyiv"`, число до 24, имя места и `200 image/jpeg`. **Пустой список
при `cityKey: "ua:kyiv"`** значит, что у строк каталога нет `city_key` — прогнать
`scripts/backfill-venue-city-key.mjs`. Все `thumbnailUrl: null` — ночная
ревалидация ещё не заполнила `photo_refs`.

**Откат:** свободный, только код. iOS до выката (и после отката) получает 404 на
`/v1/venues/showcase` и показывает прежнюю шторку ожидания — клиент к этому устойчив
по построению.

**Влияние на iOS:** парный релиз — витрина на канве (Gennety-iOS, ветка
`standby-showcase`). **Demo-mode:** не затронут.

**Дополнено 2026-09-15 — профиль места «Городского гида», выкатывается тем же блоком.**
Схема и миграции не меняются. В каждом месте ответа витрины новые поля `photoUrls[]`
(галерея, до 5 фото по 1200 px), `priceLevel`, `rating`, `userRatingCount`, `mapsUri`; новый
маршрут `GET /v1/venues/:id/photo/:slot` (слоты 1…4, подпись с номером слота). Подпись
обложки не менялась — выданные ссылки живы. LRU фото: 192 записи (было 96), байтовый
потолок прежний, 24 МБ. **Цена:** каждое фото галереи вне кэша — платный запрос Place
Photo, грузится только при пролистывании профиля. Проверка после выката:

```
curl -s -H "Authorization: Bearer $JWT" "$API/v1/venues/showcase" \
  | jq '.venues[0] | {n: (.photoUrls | length), first: (.photoUrls[0] == .photoUrl), priceLevel, rating, mapsUri}'
# второе фото галереи открывается без авторизации:
curl -s -o /dev/null -w '%{http_code} %{content_type}\n' "<photoUrls[1] из ответа>"
```

Ожидается `n` от 0 до 5, `first: true`, `200 image/jpeg`. Старая сборка iOS новые поля
игнорирует.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — прокси-чат: реакции-эмодзи, закрытый набор из пяти (2026-09-09).**
**Есть изменение схемы Prisma** — миграция `20260909000000_proxy_chat_reactions`,
**чисто аддитивная**: две nullable-колонки в `proxy_messages`, ни одной изменённой
или удалённой. Коммиты бэкенда: `dbfdc803`, `b7db6916`. Парный релиз iOS: `4aa91d4`.

```sql
ALTER TABLE "proxy_messages" ADD COLUMN "reaction" TEXT,
ADD COLUMN "author_chat_message_id" BIGINT;
```

**Миграция написана отдельно от кода, и это важно:** коммит с реакциями принёс
колонки в `schema.prisma`, но файла миграции не завёл. `migrate deploy` оставил бы
прод без обеих колонок, которых слитый код ждёт, — P2022-крашлуп, ровно тот класс,
ради которого заведена находка H02. Найдено сверкой миграций со схемой на живом
PostgreSQL 16 уже после сведения веток в ствол.

**Проверка перед выкатом** (пусто = миграции точно описывают схему):

```
prisma migrate diff --from-migrations prisma/migrations \
  --to-schema-datamodel prisma/schema.prisma --shadow-database-url "$SHADOW_URL"
```

**Проверка после выката:**

```
psql "$DATABASE_URL" -c "\d proxy_messages" | grep -E 'reaction|author_chat_message_id'
```

**Откат:** код откатывается свободно — колонки nullable, при откате их просто
никто не читает. Снимать миграцию не требуется и не рекомендуется.

**Demo-режим:** не затрагивает. **iOS:** требует сборки с `4aa91d4` и новее —
жест реакции обращается к обеим колонкам.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — агентская сессия 2026-09-08: гейт `/v1/chat`, счётчик города,
маршрут языка.** Схема Prisma НЕ меняется, миграций нет. Четыре коммита:
`925d01b`, `07e2fd0`, `59b6414`, `1bb665f`.

**Одна новая переменная окружения, необязательная:**

```
SEARCHERS_COUNTER_MIN=250     # по умолчанию 250; ставить только чтобы отличалось
```

Ниже этого числа `GET /v1/countdown` отдаёт `searchersInCity: null`, и клиент
не рисует строку «в поиске в городе». Значение выбрано основателем; менять его
можно выкатом бэкенда, без релиза в App Store — ради этого оно и на сервере.

**Изменение поведения, заметное клиенту:** `POST /v1/chat/message` и
`POST /v1/chat/upload` теперь спрашивают `evaluateAgentAccess`, как это давно
делают `/v1/assistant` и меню бота. Забаненный, приостановленный, под
расследованием и удерживаемый верификационной картой аккаунт получает 403
(недоонбордившийся — 409) вместо хода модели. До этого он гонял мультимодальные
ходы и писал в профиль, просто находясь в iOS, а не в Telegram. Читающие
`/v1/chat/history` и `/v1/chat/topics` намеренно оставлены открытыми.

**Проверка после выката:**

```
# гейт: живой токен обычного пользователя обязан по-прежнему получать 200
curl -sS -o /dev/null -w '%{http_code}\n' -X POST https://<host>/v1/chat/message \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"text":"привет"}'                       # ожидается 200

# счётчик: поле присутствует и равно null, пока город не набрал порог
curl -sS https://<host>/v1/countdown -H "Authorization: Bearer $TOKEN" \
  | python3 -c 'import json,sys; print("searchersInCity:", json.load(sys.stdin)["searchersInCity"])'

# язык: сохраняется и отдаётся обратно
curl -sS -X PATCH https://<host>/v1/me/language -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' -d '{"language":"uk"}' \
  | python3 -c 'import json,sys; print(json.load(sys.stdin)["user"]["language"])'
```

**Откат:** отдельного отката не требует — схемы не трогает, переменная
необязательная. Если гейт окажется слишком строгим, снимается возвратом
`925d01b`; остальные три коммита независимы.

**Влияние на iOS:** `searchersInCity` и `patchLanguage` появились в контракте —
клиент их ещё не читает, обе клиентские половины не сделаны (CL1 и один вызов
в настройках). Пустой ответ приложение переживает: поле nullable.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — виральность: K-фактор, воронка шеринга, опрос HDYHAU и четыре
эндпоинта для Hermes, ветка `worktree-virality-k-factor` (2026-09-08).**
**Есть изменение схемы Prisma** — миграция `20260908120000_virality_tracking`,
**чисто аддитивная**: четыре новые таблицы, ни одной изменённой или удалённой
колонки. Существующие данные не трогаются, откат кода при уже применённой
миграции безопасен (новые таблицы просто никем не читаются).

**Что накатить:**

```
cd /opt/gennety/packages/db
export DATABASE_URL="$(sed -n 's/^DATABASE_URL=//p' /opt/gennety/.env | tail -1 | tr -d '"')"
./node_modules/.bin/prisma migrate deploy
./node_modules/.bin/prisma migrate status   # ожидается: up to date
```

Идёт ПОСЛЕ блока ремедиации аудита выше (он вводит сам каталог `migrations/`).
Если тот ещё не выкачен — сначала он, иначе `migrate deploy` не найдёт baseline.

**Новые переменные окружения** (обе можно не задавать — дефолты рабочие):

```
VIRALITY_ROLLUP_CRON_SCHEDULE=40 3 * * *   # UTC, пересчёт предагрегата
HDYHAU_SURVEY_ENABLED=false                # опрос выключен, см. ниже
```

**Первый прогон.** Крон в 03:40 UTC заполнит `virality_days` /
`virality_cohorts` за 120 дней назад. **До первого прогона все четыре
эндпоинта отвечают `200` с пустыми массивами и `stale: true`, а не `404`** —
это ожидаемое состояние, а не поломка. Чтобы не ждать ночь, прогон можно
вызвать вручную тем же кодом, что и крон.

**Проверка после выката** (только чтение):

```
KEY="$(sed -n 's/^ADMIN_API_KEY=//p' /opt/gennety/.env | tail -1 | tr -d '"')"
for p in summary cohorts clusters anomalies; do
  echo "== $p"; curl -sS -o /dev/null -w '%{http_code}\n' \
    -H "Authorization: Bearer $KEY" \
    "https://api-admin.gennety.com/admin/analytics/virality/$p"
done
```

Все четыре обязаны дать `200`. Затем один содержательный:

```
curl -sS -H "Authorization: Bearer $KEY" \
  "https://api-admin.gennety.com/admin/analytics/virality/summary?from=2026-08-01&to=2026-09-08" \
  | head -c 800
```

Смотреть в ответе `rollupAt` (не `null` после первого прогона) и `stale`
(`false`). Числа в первые дни будут скудными — воронка шеринга наполняется
только с момента выката, `K_direct` при этом считается исторически честно,
потому что стоит на `referralCountedAt`, который был всегда.

**Откат:** `git revert` кода. Миграцию откатывать не нужно и не следует —
таблицы аддитивные и никем, кроме этого кода, не читаются. Если всё же нужно
убрать: `DROP TABLE virality_cohorts, virality_days, hdyhau_responses,
referral_events;` — ни одна из них не является источником правды ни для чего
другого.

**Демо-режим:** не затронут. Сбор виральности — серверное наблюдение уже
существующих действий (`/start` с реферальным payload, шеринг из Mini App), а
опрос выключен флагом. Демо-бот ведёт себя ровно как до выката.

**iOS:** изменений в приложении не требуется. `POST /v1/hdyhau` принимает
`Bearer <JWT>` и готов к использованию, но пока `HDYHAU_SURVEY_ENABLED=false`
отвечает `404`, и клиент ничего о нём знать не обязан.

**Дашборд:** отдельный репозиторий, коммит `0f4a6d6` уже в `main` и
задеплоится сам. Вкладка «Virality» до выката бэкенда покажет плашку «Not on
this server yet», а не ошибку.

**Открытый продуктовый вопрос — НЕ блокирует выкат.** Где в онбординге
спрашивать HDYHAU (экран Mini App / сообщение бота после завершения / iOS) не
решено; до решения флаг остаётся выключенным, `K_wom` считается по базовой
линии. Подробности — журнал решений, запись 2026-09-08.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — ремедиация аудита 2026-09-06: 75 находок, обе ветки
`fix/audit-remediations-p1` (2026-09-07).** **Есть изменение схемы Prisma И
изменение способа её накатывания.** 47 коммитов в бэкенде, 8 в iOS.

**Схема идёт МИГРАЦИЯМИ, а не `db push` — это и есть находка H02.** У
`packages/db/prisma/` появился каталог `migrations/`: `0_baseline` (слепок
живой базы), `20260907120000_trunk_catchup` (модели ствола, которых на проде
ещё нет: `city_waitlist_entries`, `short_video_analyses`, `place_cache`, два
перечисления, три поля `profiler_answers`) и
`20260907120100_audit_indexes_and_bot_blocked` (`users.bot_blocked_at` плюс
восемь индексов). Последовательность на дроплете:

```
cd /opt/gennety/packages/db
export DATABASE_URL="$(sed -n 's/^DATABASE_URL=//p' /opt/gennety/.env | tail -1 | tr -d '"')"
./node_modules/.bin/prisma migrate resolve --applied 0_baseline
./node_modules/.bin/prisma migrate deploy
./node_modules/.bin/prisma migrate status   # ожидается: Database schema is up to date
```

`resolve` объявляет baseline применённым — он и есть слепок текущей базы и на
проде НЕ проигрывается; выполняются ровно два догоняющих шага. **Не запускать
`db push`**: он снова разойдётся с историей, ради чего всё это и делалось.

**Проверено против ЖИВОЙ базы 2026-09-07, только чтение.** `migrate diff` от
прода к схеме ветки даёт 20 инструкций, совпадающих статемент в статемент с
объединением двух миграций — ни лишних, ни недостающих; `db:drift-check` на
проде отвечает `OK`. Изменения только добавляющие (CREATE TYPE/TABLE/INDEX,
ADD COLUMN nullable): удалений и смен типов нет, поэтому **старый код переживает
новую схему** и порядок «схема раньше рестарта» безопасен. Таблицы крошечные —
индексы строятся мгновенно.

**Новые зависимости — нужен `pnpm install` до рестарта.**
`@grammyjs/auto-retry` и `@grammyjs/transformer-throttler` (находка H06:
глобальный троттлинг и ретраи на исходящих вызовах Telegram). Без установки
процесс не поднимется — импорт не разрешится.

**Появился загрузочный ассерт, который МОЖЕТ не дать боту стартовать.**
`assertRuntimeConfiguration()` в `index.ts` (находка M112) валит запуск, если
не хватает ключей: `JWT_SECRET` и `OPENAI_API_KEY` всегда; Twilio при
`PHONE_AUTH_ENABLED`; App Store при `TICKET_FEATURE_ENABLED`; APNs проверяется
на СОГЛАСОВАННОСТЬ — три ключа или ни одного. Ассерт молчит только при
`NODE_ENV=test|development`, **а на проде `NODE_ENV` не выставлен ни на одном
процессе**, то есть он сработает. Все двенадцать ключей на проде проверены
2026-09-07 — деплой не заблокируется, — но при правке `.env` это первое, что
надо перечитать. Рядом `assertPaymentTrustConfiguration()` (находка S1/H20).

**Влияние на iOS.** Клиентская половина L51 (внятный текст «достигнут лимит
фотографий» вместо «что-то пошло не так») ждёт серверного `code: "photo_limit"`
на 409 — до выкатки бэкенда приложение продолжит показывать общий текст, без
поломки. Обратной зависимости нет: старое приложение с новым сервером работает
как раньше.

**Влияние на демо.** Отдельных действий не требуется: изоляция демо-бота уже
покрыта MUST_DIFFER в `scripts/deploy-demo.sh`. Демо ходит в свою базу, поэтому
миграции ему накатываются тем же способом отдельно.

**Проверка после рестарта.** `pm2 logs gennety-bot --lines 50` — старт без
«Incomplete runtime configuration». Тапнуть Accept на живом мэтче: тост
приходит ПОСЛЕ проверки статуса, а по мёртвой карточке — алерт «карточка
неактивна» и кнопки исчезают (L134). Тап по протухшему callback больше не даёт
«Что-то пошло не так» (L72). В Mini App календаря время слота обязано совпадать
с временем в карточке чата (L133).

**Откат.** Кода — обычный `git checkout` предыдущего тега и рестарт. Схемы —
откатывать не нужно и не следует: изменения добавляющие, предыдущий код с ними
совместим. Единственное, что стоит снять при подозрении на троттлинг Telegram, —
это `installApiLimits` в `bot.ts` (один вызов).

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — статусы доставки в прокси-чате + координация без развилки для пар
с приложением (2026-09-07).** **СХЕМА PRISMA МЕНЯЕТСЯ — три новые колонки.**
Новых env нет. Порядок обязателен: сначала схема, потом код, иначе бот на
рестарте начнёт спрашивать колонки, которых в базе ещё нет.

**Что едет.**
1. `proxy_messages.delivered_at` — штамп, когда рельса партнёра приняла
   сообщение (Telegram `sendMessage` разрешился либо APNs взял пуш).
2. `matches.proxy_read_at_a` / `proxy_read_at_b` — курсоры прочтения. Двигает
   их только `readProxyChat`, то есть только открытый экран чата в приложении.
3. `ProxyChatMessage.status` в `/v1/matches/{id}/chat` — `sent` / `delivered` /
   `read`, только на своих сообщениях.
4. `sendOffers` больше не показывает развилку паре, в которой есть приложение
   (`pushReachable` на любой из сторон) — молча выбирает вариант C.

**Все три колонки nullable, значений по умолчанию нет, backfill не нужен.**
Существующие сообщения останутся с `delivered_at = NULL`, то есть в статусе
`sent`, — и это верно: доставку этих строк никто не наблюдал, а придумывать её
задним числом значило бы соврать. Первое же прочтение партнёром поднимет их до
`read` без всякого backfill.

**Последовательность.**

```bash
cd /opt/gennety && git pull
pnpm --filter @gennety/db db:push      # три колонки; аддитивно, без потери данных
pnpm --filter @gennety/db db:generate
pm2 restart gennety-bot
```

**Проверка после рестарта.** Развилка: у пары, где хоть один участник
`platform` = `mobile`/`both`, за три часа до свидания карточки-оффера быть НЕ
должно, а `coord_method` должен стать `proxy` сам:

```sql
SELECT id, coord_method, coord_chosen_at, coord_offer_sent_at
FROM matches WHERE status = 'scheduled' AND agreed_time > now()
ORDER BY agreed_time LIMIT 5;
```

Статусы: отправить сообщение из приложения и убедиться, что `delivered_at`
заполнился, а после открытия чата вторым участником сдвинулся его курсор:

```sql
SELECT id, delivered_at FROM proxy_messages ORDER BY created_at DESC LIMIT 3;
SELECT proxy_read_at_a, proxy_read_at_b FROM matches WHERE id = '<matchId>';
```

**Откат.** `git revert` + `pm2 restart`. Колонки при откате НЕ удалять: они
nullable и старый код их просто не читает, а `DROP COLUMN` — единственная
необратимая часть всей поставки.

**Demo-mode: не затронут.** Демо владеет своей развилкой целиком (карточку
шлёт оно, коллбэки `demo:coord:*`, `coord_method` пишется до прохода свипа), а
продакшен там и раньше ничего не слал — кукла недостижима в Telegram. Статусы в
демо тоже не видны: отправляет кукла, получатель — живой Telegram-визитёр, а
галочки существуют только в iOS-приложении.

**iOS: требует этой поставки.** Клиент рисует галочки из поля `status`. До
деплоя поле не приходит, и приложение показывает пузыри без галочек — то есть
деградирует молча, а не ломается.
**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — «Мои билеты» открывают магазин без промежуточного сообщения
(2026-09-07).** **Схема Prisma НЕ меняется, новых env НЕТ.** Правка только в
боте (одна строка меню), Mini App и дашборд не затронуты — `tickets.html` уже
собран и не менялся. Последовательность обычная: Deploy Full Server Code →
`pm2 restart`. Откат — `git revert` и рестарт; ничего не мигрирует.

**Зачем.** Строка 🎟️ Мои билеты слала сообщение с балансом, под которым лежала
кнопка в магазин. Магазин рисует тот же баланс сам, на 3D-карточке, — сообщение
стоило лишнего тапа и ничего не добавляло (решение 2026-09-07, разворот
2026-08-29).

**Проверка после рестарта.** В боте: `/menu` → тап по **🎟️ Мои билеты** —
магазин должен открыться сразу, без сообщения в чате. Баланс на карточке в
магазине обязан совпадать с тем, что показывал старый текст. Отдельно
убедиться, что строка вообще есть только при `TICKET_FEATURE_ENABLED=true`, и
что `WEBAPP_URL` на проде начинается с `https://` — иначе строка молча падает
обратно на старое сообщение:

```bash
grep -E '^(WEBAPP_URL|TICKET_FEATURE_ENABLED)=' /opt/gennety/.env
```

**Побочный эффект, не баг.** Гейт верификации (`isVerificationGateAllowed`)
блокирует callback'и, а `web_app`-кнопку блокировать нечем — она открывается на
клиенте. Билеты тут ровно там же, где Premium и Referral с 2026-08-29.

**Demo mode:** не затронут — меняется навигация в меню, не гейт и не платный
шаг. **iOS:** не затронут, свой экран билетов у клиента собственный.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — ввод расходов на привлечение с телефона + аудит фаундер-бота
(2026-09-07).** **Схема Prisma НЕ меняется, новых env НЕТ.** Правки только в
боте; Mini App и дашборд не затронуты. Последовательность обычная: Deploy Full
Server Code → `pm2 restart`. Откат — `git revert` и рестарт; ничего не мигрирует,
так что откат безопасен в любой момент.

**Зачем.** Понедельничное напоминание вело на `/ad-spend` дашборда, который
авторизуется Bearer-ключом `ADMIN_API_KEY` из `sessionStorage` — а Telegram
открывает ссылки во встроенном браузере, где этот стор всегда пустой. С телефона
ссылка была тупиком. Теперь напоминание несёт `GET /v1/founder/ad-spend/:token`:
форма без логина, неделя уже подставлена. Плюс исправлены пять багов фаундер-фида
(«amount unknown» на возвратах, `$9.99 EUR`, неделя, зависевшая от часа крона,
500 на дробной сумме, игнорируемый `amountIsEstimate`).

**Предусловие, без которого ссылки в сообщении не будет:** в `/opt/gennety/.env`
должен быть непустой `ADMIN_API_KEY` — из него выводится ключ подписи ссылки.
Он там уже есть (им авторизуется дашборд); проверить, а не предполагать.
**Ротация `ADMIN_API_KEY` гасит все ранее выданные ссылки** — это намеренно, но
знать об этом надо: после ротации старое понедельничное сообщение перестанет
открываться, следующее принесёт свежую ссылку.

**Проверка после рестарта.** Ждать понедельника не нужно — бот на проде
запускается через `tsx` из исходников (не из `dist/`), поэтому напоминание
дёргается тем же интерпретатором:

```bash
cd /opt/gennety && ./apps/bot/node_modules/.bin/tsx -e \
  "import('./apps/bot/src/services/founder-notify.ts').then(m => m.notifyFounderAdSpendReminder())"
```

Затем открыть пришедшую ссылку **с телефона** и убедиться, что форма
открывается без логина, даты подставлены за прошлую Пн–Вс, а сохранение
появляется в `/ad-spend` дашборда КАК РЕДАКТИРОВАНИЕ той же строки, а не как
вторая. И отдельно, что подделанный токен закрыт:

```bash
curl -s -o /dev/null -w '%{http_code}\n' \
  https://dating-api.gennety.com/v1/founder/ad-spend/nope   # ожидается 404
```

**Одно поведение стало строже — знать заранее.** `POST /admin/ad-spend` теперь
отвергает канал, который не существует и не похож на `tg:<slug>` / `web:<slug>`
(раньше «Instagram Ads» проходил и создавал канал, на который никогда ничего не
сматчится). Уже залогированные каналы входят в множество разрешённых, поэтому
**ни одна существующая строка не становится нередактируемой** — но если в
`ad_spend` на проде лежит расход со свободнотекстовым каналом, он таким и
останется, пока его не перепишут руками на реальный. Посмотреть, есть ли такие:

```sql
SELECT DISTINCT channel FROM ad_spend
WHERE channel NOT IN ('organic','referral','mobile','unattributed')
  AND channel !~ '^(tg|web):[A-Za-z0-9_.-]+$';
```

**Дашборд (`~/Desktop/gennety-admin-dashboard`) деплоится отдельно** и в этот
блок не входит: там форма теперь подставляет ЗАКРЫВШУЮСЯ неделю (была текущая —
на неделю мимо вопроса, который задаёт напоминание), починен сдвиг даты на день
назад в часовых поясах восточнее UTC и добавлена проверка целой суммы.

**Demo mode:** не затронут — весь фаундер-фид инертен без `FOUNDER_NOTIFY_ENABLED`,
а демо-бот его не включает. **iOS:** не затронут, `/v1/founder/*` не входит в
клиентский контракт.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — ответы профайлера мемом и ссылкой на короткое видео
(2026-09-06; PRODUCT_SPEC §Phase 1b).** **Есть изменение схемы Prisma:**
новая таблица `short_video_analysis`, перечисления `ProfilerMediaKind` и
`ShortVideoPlatform`, поля `memeFileId` / `memeKind` / `memeSourceUrl` у
ответов профайлера. Новые env: `SHORT_VIDEO_LINKS_ENABLED`,
`SHORT_VIDEO_FETCH_TIMEOUT_MS`. Правки только в боте, Mini App и дашборд не
затронуты. Последовательность: Deploy Full Server Code →
`pnpm --filter @gennety/db db:push` → `pnpm db:drift-check` → `pm2 restart`.

**Таблица идёт ДО рестарта.** Роутер профайлера пишет в новые поля на первом же
ответе картинкой; бот, поднятый до `db push`, упадёт на записи ответа.

**Зачем.** Ссылка, присланная в ответ, раньше проваливалась в текстовую ветку и
сохранялась дословно: `answerText` становился адресом вида
`https://vm.tiktok.com/ZM…`, и генератор айсбрейкеров с подсказкой вингмана
читали его так, будто он что-то говорит о человеке.

**Байты не сохраняются никогда** — рядом с описанием лежит telegram `file_id`,
указатель, ровно как `VoicePrompt.telegramFileId`.

**Проверка после рестарта.** Ответить мемом на вопрос про юмор (единственный с
`acceptsImage`), затем прислать ссылку на TikTok: в обоих случаях в
`answerText` должно лечь предложение о человеке, а не адрес. Приватный пост
должен давать реплику «не могу открыть, расскажи словами».

**Откат.** `SHORT_VIDEO_LINKS_ENABLED=false` снимает ветку ссылок без деплоя.
Таблицу можно оставить.

---

# Gennety Dating Deploy

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — предсвиданное раскрытие мема: бесплатно и по согласию
(2026-09-06; PRODUCT_SPEC §Phase 4).** **Нет изменения схемы Prisma.** Новый
env — `MEME_REVEAL_ENABLED`. Правки только в боте.

**Это была платная фича (25⭐) и сознательно перестала ею быть.** Экономика
проблемой не была — раскрытие стоит доли цента и окупалось на три порядка.
Проблема в том, что подразумевала цена: брать с одного человека деньги за то,
что другой сказал о себе, превращает второго в товар.

**Согласие спрашивается ДО факта, в самом вопросе:** вопрос про юмор теперь
прямо говорит, что мем покажут паре перед свиданием.

**Следствие для отчётности:** вида покупки `meme_unlock` нет и не будет,
`PURCHASE_KINDS` остаётся из шести настоящих видов. Ожидания в тестах ad-spend
были поправлены отдельным коммитом.

**Проверка.** Прогнать пару до карточки перед свиданием — мем должен прийти без
списания звёзд. В демо-режиме `PROTECT_PARTNER_MEDIA` не даёт показывать чужие
медиа.

**Откат.** `MEME_REVEAL_ENABLED=false` без деплоя.

---

# Gennety Dating Deploy

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — guard'ы: форма UUID, владение картинкой чата, путь в хранилище
(2026-09-06).** **Нет изменения схемы Prisma, нет новых env.** Правки только в
боте. Последовательность: Deploy Full Server Code → `pm2 restart`.

**Три дыры разного веса.** Первая: каждый `:id` на `/v1/*` и `/admin/*` —
первичный ключ `@db.Uuid`, и Prisma на строку не-UUID бросает `P2023`, а не
«не найдено». Маршрут без guard'а показывал ОПЕЧАТКУ вызывающего как
`500 Internal server error` и засыпал лог записями в форме инцидентов. В двух
роутерах — JWT матчей и событий — guard'а не было вовсе.

Вторая: `POST /v1/chat/message` проверял `imageUrl` по префиксу, а проверка
префиксом пропускает ключ с обходом каталогов и ключ ЧУЖОГО пользователя.

Третья: `isSafeStorageObjectPath` теперь отказывает обходу в любой позиции,
пустым сегментам, абсолютным ключам и протаскиванию query и фрагмента.

**Проверка после рестарта.**
```bash
curl -s -o /dev/null -w "%{http_code}\n" "$API/v1/matches/not-a-uuid"   # 404, не 500
ssh root@167.172.178.229 'grep -c "P2023" /root/.pm2/logs/gennety-bot-out.log'  # не растёт
```

**Откат.** Прежний коммит. Флага нет намеренно: guard, который можно выключить
env'ом, — это guard, который выключат.

---

# Gennety Dating Deploy

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — координация сдвигается с T-60м на T-3ч, прокси открывается в T-1ч
(2026-09-06; PRODUCT_SPEC §Pre-date coordination).** **Нет изменения схемы
Prisma, нет новых env** — `COORD_OFFER_HOURS` 1 → 3 и `PROXY_OPEN_HOURS`
0.5 → 1 живут в коде. Правки в боте и в текстах демо.

**Почему.** На T-1ч предложение было решением, которое спрашивают у человека,
уже одевающегося или едущего в трамвае. Вариант B — «попроси у них свой» —
требует, чтобы ВТОРОЙ человек заметил карточку и тапнул её; часа не хватало на
двусторонний обмен, и вариант, зависящий от партнёра, тихо проваливался чаще,
чем срабатывал.

**Осторожно с уже назначенными свиданиями.** Кроны читают новые константы
сразу после рестарта. Пара, у которой свидание менее чем через 3 часа в момент
выката, предложение НЕ получит — окно для неё уже прошло. Выкатывать лучше
утром, когда ближайшие свидания вечером.

**Проверка.** `dev:trigger-test-match`, затем сверить время предложения и
открытия прокси в логах крона.

**Откат.** Прежний коммит.

---

# Gennety Dating Deploy

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — счёт Google Places: гейт, Autocomplete-сессии и кэш мест
(2026-09-04; `docs/architecture/decisions/2026-08-27_2026-09-01.md` →
«счёт Google Places», `docs/architecture/data-model.md` → `place_cache`).**
**Есть изменение схемы Prisma: новая таблица `place_cache`.** Новый env —
`VENUE_PLACES_FALLBACK_MAX_CURATED` (необязательный, дефолт 12 в коде).
Правки в боте и в Mini App, дашборд не затронут. Последовательность:
Deploy Full Server Code → `pnpm --filter @gennety/db db:push` →
`pnpm db:drift-check` → `pm2 restart` → `./scripts/deploy-webapp.sh` →
`pnpm demo:deploy`.

**Таблица идёт до рестарта, но падения при её отсутствии не будет.** Всё, что
читает `place_cache`, идёт через `services/place-cache.ts`, а он ловит любую
ошибку Prisma и деградирует до промаха — то есть бот, поднятый до `db push`,
работает, просто платит Google за каждый резолв и пишет предупреждение в лог.
Это разница с листом ожидания выше, где отсутствие таблицы валило `/state`.
Порядок всё равно соблюдаем: логи иначе засоряются, а экономии нет.

**Порядок «сервер первым» здесь важен по другой причине — сессии.** Новый бандл
шлёт `session` и ожидает результаты БЕЗ `lat`/`lng`, добирая их через новый
`GET /v1/location/resolve`. Против старого сервера этот маршрут даёт 404, и
пикер не сможет поставить пин ни по одному найденному месту.

**Обратная совместимость в другую сторону сделана явно.** Старый закешированный
бандл не шлёт `session`; сервер читает это как признак версии и оставляет ему
прежнюю ветку Text Search с координатами в ответе. Ветка помечена в коде и
снимается вместе с этим признаком, когда закешированных бандлов не останется.
Прокси фото по той же логике **снапает** незнакомую ширину к ближайшей
разрешённой вместо отказа, так что старый бандл (1000/1600) продолжает получать
картинки.

**Рекомендуемая правка Caddy (не обязательная, ускоряет снятие legacy-ветки):**
`header /index.html Cache-Control "no-cache"` покрывает только `index.html`, так
что `location.html` и `venue-change.html` кэшируются эвристически. Замена
правила на `@html path *.html` + `header @html Cache-Control "no-cache"` в блоке
`dating-calendar.gennety.com` ограничивает жизнь старого бандла одной сессией.
`systemctl reload caddy`.

**iOS-клиент трогать не нужно.** Он ищет точку отправления через Apple
`MKLocalSearch` (`App/Features/VenueIntent/DepartureMapView.swift`), а не через
`/v1/location/search`, и карты у него MapKit — Google в этом пути не участвует.

**Демо-режим: `PLACES_LIVE_SEARCH_ENABLED=false` по коду**, отдельного env нет
и не должно быть — `/opt/gennety-demo/.env` генерируется как продовый плюс
`.env.demo`, и всё неназванное наследуется (так там уже работал незамеченным
собственный ночной крон). Демо теряет платный live-поиск площадок и сохраняет
бесплатные лукапы фото; подбор несёт собственный курируемый каталог (~1200
активных строк). Ночной крон в демо по-прежнему не сканирует, но теперь чистит
`place_cache` — срок хранения контента провайдера контрактный.

**Проверка после рестарта.**
```bash
# 1. Гейт работает: в логах селектора должны появиться строки о пропуске.
ssh root@167.172.178.229 'grep -c "Places search skipped" /root/.pm2/logs/gennety-bot-out.log'
# 2. placesCallCount у новых назначений должен стать 0 (было до 3).
#    SELECT places_call_count, created_at FROM venue_selection_logs
#    ORDER BY created_at DESC LIMIT 20;
# 3. Кэш наполняется при выборе точки отправления в Mini App.
#    SELECT count(*) FROM place_cache;
# 4. Cloud Billing → Places API: Text Search Pro должен упасть почти до нуля,
#    вместо него появятся Autocomplete Session Usage (бесплатный) и
#    Place Details Essentials; Nearby Search Enterprise + Atmosphere должен
#    исчезнуть, сменившись Nearby Search Enterprise с гораздо меньшим объёмом.
```

**Откат.** `VENUE_PLACES_FALLBACK_MAX_CURATED=500` возвращает прежнее поведение
подбора без деплоя (порог выше любого каталога → свип на каждом прогоне).
Полный откат — прежний коммит; таблицу `place_cache` можно оставить, её никто не
читает в старом коде.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — лист ожидания по городам (2026-09-04; PRODUCT_SPEC §1.3,
`docs/architecture/data-model.md` → `city_waitlist_entries`).** **Есть изменение
схемы Prisma: новая таблица `city_waitlist_entries`.** Новых env и флагов нет.
Правки в боте, в Mini App и в админ-дашборде (отдельный репозиторий,
`~/Desktop/gennety-admin-dashboard`, Vercel), поэтому последовательность:
Deploy Full Server Code → `pnpm --filter @gennety/db db:push` →
`pnpm db:drift-check` → `pm2 restart` → `./scripts/deploy-webapp.sh` →
`pnpm demo:deploy` → деплой дашборда.

**Порядок «сервер первым» здесь ЖЁСТКИЙ, и таблица идёт до рестарта.**
`/state` теперь читает `cityWaitlistEntry`, а `POST /city/waitlist/leave` —
новый маршрут. Бот, поднятый до `db push`, упадёт на первом же `/state` (нет
таблицы). Клиент, выкаченный до сервера, покажет города, которые сервер ещё
отказывается принимать: тап по Берлину вернёт `city-not-supported`, то есть
ровно тот тупик, который эта задача убирает.

**Обратной несовместимости нет ни в одну сторону.** Старый закешированный бандл
не знает про `cityCatalog`/`cityWaitlist` и откатывается на `supportedCities` —
это в точности прежний пикер (только Киев). Новый бандл против старого сервера
получает `cityCatalog: undefined` и ведёт себя так же. `supportedCities` и
`/v1/me/home-location` не изменились вовсе, поэтому **iOS-клиент трогать не
нужно**: он продолжает предлагать только запущенные рынки. Экран ожидания на
iOS — отдельная задача, здесь сознательно не сделана.

**Демо-режим: отдельной ветки нет** (`docs/product/demo-mode.md` → «The city
waitlist has no demo branch, on purpose»). Рынок демо — Киев, пикер тот же, и
посетитель, тапнувший Берлин, попадает на настоящий экран ожидания. Выход —
кнопка «Выбрать другой город», один тап. Скрипт демо: выбирать Киев.

**Проверка после выката:**
```bash
curl -s "$API/v1/app/config" | jq '.supportedCities|length, (.cityCatalog|length)'   # 1, 20
curl -s -H "Authorization: Bearer $ADMIN_API_KEY" "$ADMIN/admin/cities" | jq '.cities|length'   # 20
curl -s -H "Authorization: Bearer $ADMIN_API_KEY" "$ADMIN/admin/analytics/waitlist" | jq '.totalWaiting'
```
Затем в Mini App: выбрать Берлин → экран ожидания → «Выбрать другой город» →
пикер → Киев → онбординг идёт дальше. В админке: вкладка Cities → секция «City
waitlist»; вкладка Users → фильтр «Лист ожидания».

**Откат:** `git revert` + повторный выкат кода. Таблицу удалять НЕ нужно —
ничего, кроме нового кода, её не читает, а строки в ней это единственная запись
о людях, которые уже подписались.

---

# Gennety Dating Deploy

**Этот блок больше НЕ очередь.** `GET /v1/vectortiles/10/1/1` на
`dating-api.gennety.com` отдаёт настоящий protobuf-тайл со слоем воды
(57 Б, `content-type: application/x-protobuf`), а контрольные запросы к
`/v1/vectortiles/zzz/nope/nope` и `/v1/zzztiles/10/1/1` дают 400 и 404 —
значит маршрут существует и валидирует параметры. Пометка PENDING была
устаревшей. Точный коммит на дроплете не подтверждён: `/opt/gennety` не
git-checkout, а ssh в этой сессии был недоступен.

**ЗАДЕПЛОЕНО (проверено снаружи 2026-09-06) — карта переезжает на векторные тайлы + MapLibre (ARCHITECTURE.md →
`/v1/vectortiles`, DECISIONS.md).** **Нет изменения схемы Prisma, нет новых
флагов, нет новых env.** Но правки есть и в боте, и в Mini App, поэтому полная
последовательность: Deploy Full Server Code → `pnpm db:drift-check` →
`pm2 restart` → `./scripts/deploy-webapp.sh` → `pnpm demo:deploy`.

**Порядок «сервер первым» здесь ЖЁСТКИЙ.** `/v1/vectortiles/:z/:x/:y` — новый
маршрут, и старый бандл его не знает, так что сервер вперёд безвреден. Обратный
порядок выкатывает клиент, который ходит по адресу, которого ещё нет: карта не
рисуется вовсе, а на экране выбора точки выезда это единственное, ради чего
экран существует.

Заодно это снимает блокер, стоявший здесь с 2026-08-31: **ключ CARTO новому
маршруту не нужен**. `carto.streets/v1` — бесплатный векторный источник без
ключа, то есть целый класс отказа («200 с водяным знаком, который код не может
отличить от нормального тайла») на нём невозможен. Коммит `bb42c0e` остаётся
нужным только легаси-растру.

**Шесть вещей, которые стоит знать до рестарта:**

- **Бандл тяжелеет на ~252 kB gzip один раз на релиз, и это осознанный размен.**
  MapLibre + вендоренный стиль дают общий чанк `map-style-*.js` **252 239 B
  gzip** (raw 978 318) плюс `map-style-*.css` **10 464 B gzip**; `location` и
  `canvas` при этом по ~9 kB. Против этого три вещи: зум за z14 бесплатен
  (overzoom вместо новых запросов — у растра тот же жест стоил +154 kB),
  библиотека теперь едет **с нашего же origin**, а не с unpkg (раньше прокси
  защищал тайлы и не защищал библиотеку — заблокированный unpkg убивал карту при
  живом прокси), и файл контент-хеширован и отдаётся `immutable`, то есть
  качается один раз на пользователя на релиз.
- **Экран становится втрое легче, и только благодаря фильтру слоёв.** Замерено
  на 390×844 в центре Киева, всё gzip: z14 растр **129 kB**, вектор без фильтра
  **1074 kB**, вектор с фильтром **342 kB**. Без фильтра это был бы регресс в
  8.3 раза — и он бы уехал: пикер точки выезда открывается ровно на z14
  (`DEFAULT_ZOOM = 14`).
- **Фильтр доказуемо lossless.** Сохранённые слои копируются побайтово, ничего
  не перекодируется, вывод перечитывается парсером. Непарсируемый тайл
  пробрасывается как есть.
- **`pnpm demo:deploy` обязателен** — демо собирает свой бандл из того же
  исходника и иначе останется на растре (который продолжит работать, но через
  ключ).
- **Легаси-маршрут `/v1/maptiles` НЕ удаляется** и удалять его этим деплоем
  нельзя: бандлы, закешированные до миграции, ходят именно туда. Удалять, когда
  такой бандл станет недостижим.
- **Новых внешних зависимостей рантайма нет.** Векторный источник — тот же
  CARTO, тот же наш прокси, тот же `allowCrossOriginImage`. Шрифтов и спрайтов
  стиль не запрашивает намеренно (DECISIONS.md), поэтому у карты по-прежнему
  РОВНО ОДИН сетевой адрес — наш.

Preflight по этому изменению: typecheck чист по боту и вебаппу, lint чист по
всем 5 проектам, **webapp 526/526**, бот — полный набор зелёный. Семь новых
тестов у фильтра (`vector-tile-filter.test.ts`), и все четыре несущих гварда
подтверждены **красными** по отдельности: «оставить все слои» роняет 5 тестов,
выкинуть `building` из keep-набора — 3, снять try/catch — 1, считать любое
верхнеуровневое поле слоем — 1.

**⚠️ Известный флейк, к этой правке отношения не имеющий:**
`apps/webapp/src/location.test.ts` («saves current browser coordinates») падает
под параллельной нагрузкой — задокументировано в DECISIONS.md 2026-08-27.
Замерено сейчас: три прогона подряд дали 12/12, 12/12, 2 failed, а полный набор
— 525/526 и затем 526/526. Красный preflight с ЭТИМ именем — перепрогнать, а не
чинить.

Проверка после деплоя — код ответа ничего не доказывает (Caddy отдаёт
`index.html` на любой ненайденный путь), поэтому по типу контента и по размеру:

```sh
curl -s -o /dev/null -w '%{http_code} %{content_type} %{size_download}\n' \
  --compressed https://dating-api.gennety.com/v1/vectortiles/14/9581/5525
# 200 application/x-protobuf и НЕнулевой размер. Размер около сотни килобайт
# (не ~300) = фильтр слоёв работает.
./scripts/deploy-webapp.sh && pnpm demo:deploy
curl -s https://dating-calendar.gennety.com/location.html \
  | grep -o '/assets/location-[A-Za-z0-9_-]*\.js'
# хеш обязан совпасть с ls apps/webapp/dist/assets/location-*.js
```

Плюс глазами, и это единственная настоящая проверка: открыть шаг точки выезда
(демо или dev-бот) и убедиться, что карта рисуется, надписи `API KEY REQUIRED`
нет, пин по центру двигается вместе с картой, а кредит OSM/CARTO виден внизу
справа. Тот же взгляд на Living Canvas (`canvas.html`) — там же туман войны.

**Rollback:** откатить код, перезапустить, передеплоить Mini App и демо с
предыдущего чекаута. Откатывать больше нечего — ни схемы, ни env, ни флага, ни
состояния; откат возвращает растровую карту, которой нужен `CARTO_API_KEY`
(он в проде уже выставлен коммитом `bb42c0e`… **нет — `bb42c0e` запушен, но НЕ
задеплоен**, так что при откате ключ надо положить в `/opt/gennety/.env` до
рестарта, иначе вернутся водяные знаки).

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — фотография места возвращается на дата-карточку (PRODUCT_SPEC §3.7a,
DECISIONS.md).** **Нет изменения схемы Prisma, нет новых env, нет флагов, нет
изменения Mini App** (`apps/webapp` не тронут) — только бот, так что полный
деплой кода несёт это целиком, плюс `pnpm demo:deploy`.

Обе карточки свидания приходили с брендовым градиентом вместо фотографии
заведения — при том, что место выбрано и `venuePhotoName` записан. Причина не в
Places и не в ключе: фото резолвилось ВНУТРИ рендера, а обе карточки рендерятся
под одним `Promise.all`. Растеризация (satori → resvg плюс дуотон и зерно через
canvas) — синхронная нативная работа, блокирующая event loop на десятки секунд,
а `AbortSignal.timeout(8000)` у запроса тикает по НАСТЕННЫМ часам. Теперь фото
готовится один раз, до обоих рендеров.

**Замерено на живом матче, а не выведено:**

| условие | результат |
|---|---|
| свободный loop | **OK**, 2488 мс |
| запрос в полёте, loop заблокирован 9 с | **NULL**, 9361 мс |

Рядом: `resolveVenuePhoto` 1843 мс / 463 202 байта, `duotonePng` 4035 мс, один
полный `renderDateCard` **44 539 мс**, два конкурентных рендера — больше 120 с.

**Пять вещей, которые стоит знать до рестарта:**

- **Это боевой путь, а не тёмная фича.** `DATE_CARD_FEATURE_ENABLED=true` в
  проде, так что правка меняет то, что видит каждая пара, дошедшая до
  назначенного свидания. Свиданий в проде за всю историю **0**, поэтому первое
  исполнение будет первым в принципе — проверять на `@gennetytestbot` или в
  демо, а не ждать сигнала из прода.
- **Расход на Google Places падает вдвое на каждое свидание** — один запрос
  media вместо двух за одну и ту же картинку.
- **Появляются две новые строки в логе, и их отсутствие — здоровое состояние:**
  `[date-card] venue photo fetch failed for …` и `[date-card] venue photo HTTP
  <код> for …`. До этого обе ветки молчали, что и сделало отказ невидимым. URL в
  них редактируется (`key=***`) — media-ссылка несёт `PLACES_API_KEY`.
- **Одиночные вызывающие не тронуты** — share-копия, хаб «Моё свидание» и
  карточка-желание смены места по-прежнему резолвят фото сами
  (`venuePhoto: undefined` = «резолви сам»). Меняется только парная доставка.
- **Известный флейк не связан с правкой и подтверждён замером.**
  `services/date-card/render.test.ts` таймаутится (deploy.md 2026-08-02).
  Проверено в изолированном `git worktree` на HEAD: там падают **оба** теста
  файла, на моём дереве — один. Тест не делает сетевого вызова
  (`venuePhotoName: null`), то есть новый путь в нём — no-op; он упирается в CPU
  сатори/resvg. Красный preflight именно на этом файле — перепрогнать, а не
  чинить.

Preflight по этому изменению: typecheck бота чист, **4 новых гварда**
(`services/scheduled-confirmation.test.ts` — первые тесты этого модуля вообще).
Каждый подтверждён **красным** отдельной мутацией: резолв по стороне вместо
одного на пару роняет «ONCE»; неотожданный промис роняет «SETTLED» и обе
проверки переданного буфера; `venuePhoto: undefined` на местах вызова роняет
две последние. Тест «SETTLED» пришлось переписать — первая версия ставила флаг
до первого `await` внутри мока и потому была зелёной при всех трёх мутациях,
то есть не держала ничего.

Проверка после деплоя — счастливый путь молчит, поэтому смотрим на отсутствие
строк, а сквозная проверка глазами:

```sh
pnpm demo:deploy
pm2 logs gennety-bot --lines 200 --nostream | grep '\[date-card\] venue photo'
# Пусто = ни один запрос фотографии не упал. Строки здесь означают настоящую
# проблему с Places (квота, отозванный ключ, 429), а не эту правку.
```

Сквозная (в демо или на dev-боте): довести пару до назначенного свидания и
убедиться, что на карточке — фотография заведения, а не градиент, **у обеих
сторон**. Одна сторона с фотографией и вторая без неё означала бы, что подъём
вызова откатили.

**Rollback:** откатить код и перезапустить. Откатывать больше нечего — ни схемы,
ни env, ни флага, ни состояния.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — карта перестаёт быть в водяных знаках: CARTO требует API-ключ
(ARCHITECTURE.md → `/v1/maptiles`, DECISIONS.md).** **Нет изменения схемы
Prisma, нет флагов, НЕТ ИЗМЕНЕНИЯ Mini App** (`apps/webapp` не тронут — URL у
клиента прежний, он ходит в наш прокси) — только бот, **плюс одна новая env**.
Порядок: положить ключ в `/opt/gennety/.env` → Deploy Full Server Code →
`pnpm db:drift-check` → `pm2 restart gennety-bot --update-env`.

**Ключ нужно получить руками, кодом это не закрывается:** бесплатно,
**5 млн тайлов/мес**, аккаунт CARTO не нужен, присылают на почту сразу —
форма на `carto.com/basemaps/apikey` (email + домен + пара слов о проекте).

```
CARTO_API_KEY=<ключ из письма>
```

**Пять вещей, которые стоит знать до рестарта:**

- **Отказ молчаливый в обе стороны, и это главное.** Без ключа CARTO отдаёт
  **HTTP 200 и валидный PNG нормального размера** с вжжённой надписью
  `API KEY REQUIRED` — то есть `upstreamRes.ok` проходит, ничего не бросает и
  ничего не пишет в лог. **Неверный ключ ведёт себя ровно так же**: замерено —
  `?key=bogus_test_key` вернул те же 18628 байт, что и запрос без ключа, а не
  401. Поэтому кодом ответа проверять нельзя (команда ниже сравнивает байты).
- **Прокси тут ни при чём, и это тоже замерено**: тайл с прода
  (`/v1/maptiles/15/19162/11049`) байт-в-байт совпадал с тайлом CARTO
  (md5 `3d25b40e6a25eb08d981b6b688c05500`) — водяной знак приходит от них.
- **Радиус — ровно два экрана Mini App**: точка выезда (`location.ts`, §3.7) и
  Living Canvas (`canvas.ts`, §6.4), оба через `/v1/maptiles`. **iOS не
  затронут** — там нативный MapKit, не наши тайлы. Сайт и админ-дашборд карт не
  рисуют.
- **Демо наследует ключ бесплатно и `.env.demo` править не надо.** CARTO — это
  третья сторона того же класса, что OpenAI/Places/AWS, которые DEMO_MODE.md
  намеренно делит между окружениями; в списках изоляции `deploy-demo.sh`
  (`MUST_DIFFER` / `MUST_BE_ABSENT`) его нет, так что гейт не сработает. Демо
  при этом ЗАТРОНУТО дефектом (тот же код), так что `pnpm demo:deploy` нужен.
- **Это выигранное время, а не финальное решение.** CARTO пишет, что растровые
  PNG-подложки выводятся из эксплуатации (даты не назвали) и рекомендует
  векторные тайлы + MapLibre. У нас оба экрана на Leaflet, так что переезд —
  это переписывание, а не смена URL. Записано как сознательно отложенное
  (DECISIONS.md).

Preflight по этому изменению: typecheck бота **чист, 0 ошибок**.

Проверка после деплоя — код ответа ничего не доказывает, сравнивать надо байты:

```sh
pm2 logs gennety-bot --lines 40 --nostream | grep CARTO_API_KEY
# Пусто = ключ выставлен. Строка с предупреждением = env не подхватился.
curl -s -o /tmp/keyed.png https://dating-api.gennety.com/v1/maptiles/15/19162/11049
curl -s -o /tmp/unkeyed.png https://a.basemaps.cartocdn.com/dark_nolabels/15/19162/11049.png
md5 -q /tmp/keyed.png /tmp/unkeyed.png
# РАЗНЫЕ хеши = ключ принят. ОДИНАКОВЫЕ = ключ не принят (и водяной знак на месте).
```

Плюс глазами: открыть шаг точки выезда в демо и убедиться, что надписи
`API KEY REQUIRED` на карте больше нет.

**Rollback:** удалить `CARTO_API_KEY` + `pm2 restart gennety-bot --update-env` —
вернётся сегодняшнее поведение (карта с водяным знаком). Откатывать больше
нечего: ни схемы, ни флага, ни состояния.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — карточку типажа можно отменить, и двойной тап больше не отвечает
за человека (TYPE_RADAR_PRODUCT_SPEC.md → Flow, DECISIONS.md).** **Нет
изменения схемы Prisma, нет новых env, нет флагов и НЕТ ИЗМЕНЕНИЙ СЕРВЕРА
ВООБЩЕ** — дифф это `apps/webapp/src/radar/**` плюс документация. Путь **Deploy
Mini App Only** (`./scripts/deploy-webapp.sh`); рсинкать в `/opt/gennety`
нечего, **`pm2 restart` не нужен**. Обязательно ещё `pnpm demo:deploy` — демо
собирает свой бандл из того же исходника.

**Пять вещей, которые стоит знать до редеплоя:**

- **`TYPE_RADAR_ENABLED=true` в проде, так что правка живая для каждого, кто
  сейчас регистрируется.** Меняется шаг, который проходит каждый новый
  пользователь, а не тёмная фича. Смотреть надо на
  `GET /admin/analytics/onboarding-funnel` — шаг радара стоит между
  `partner_preferences` и фото.
- **Двойной тап теперь съедается, и это единственное изменение, которое может
  ощущаться как «не сработало».** Два **коммитящих** тапа ближе 350 мс друг к
  другу считаются одним. Порог выше двойного тапа (iOS — до ~300 мс один жест) и
  сильно ниже осознанного решения по фотографии, так что цена ложного
  срабатывания — один повторный тап; цена его отсутствия — чужой ответ в векторе
  предпочтений.
- **Кнопка возврата под этот лок НЕ попадает намеренно** — иначе отмена была бы
  заблокирована ровно в ту секунду, когда за ней тянутся.
- **Последняя карточка не отменяется**, и это принятое ограничение, а не
  недосмотр: её вердикт отправляет колоду тем же шагом. Не «чинить» это
  подтверждением — это шаг перед каждым пользователем ради последней карточки из
  двенадцати.
- **Проверять надо глазами, и превью у радара нет.** Экран открывается только
  внутри онбординга по `web_app`-кнопке, так что это `@gennetytestbot` с
  HTTPS-туннелем и `WEBAPP_URL` на него, либо демо-бот.

Preflight по этому изменению: typecheck вебаппа чист, lint чист, **13 новых
тестов** (`src/radar/deck-nav.test.ts` — первые тесты радара вообще), `vite
build` чист. Три несущих гварда подтверждены **красными** по отдельности: ветка
чипов, дописанная попом ответа (роняет 1), занейтраленный лок (1) и снятый пол
шага назад (3).

Проверка после редеплоя — экран транзиентный и ничего не логирует, поэтому по
хешу бандла и глазами:

```sh
./scripts/deploy-webapp.sh
pnpm demo:deploy
curl -s https://dating-calendar.gennety.com/radar.html \
  | grep -o '/assets/radar-[A-Za-z0-9_-]*\.js'
# хеш обязан совпасть с ls apps/webapp/dist/assets/radar-*.js
# Затем в демо (или на dev-боте) дойти до «выбери свой типаж» и проверить пять
# вещей: (1) на ПЕРВОЙ карточке кнопки возврата нет; (2) после первого ответа
# она появляется в левом верхнем углу фотографии и читается на любом портрете;
# (3) тап по ней возвращает предыдущую карточку, и она въезжает СВЕРХУ, а не
# снизу; (4) на карточке с вопросом «почему?» возврат снимает вопрос и
# возвращает две кнопки вердикта, НЕ трогая предыдущий ответ; (5) двойной тап по
# «Мой типаж» продвигает колоду ровно на одну карточку.
```

**Rollback:** передеплоить Mini App с предыдущего чекаута и оттуда же
`pnpm demo:deploy`. Откатывать больше нечего — ни схемы, ни env, ни флага, ни
серверного состояния.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — аудит: блок соблюдается на третьем пути, достижимость партнёра по
`platform`, и разблокированный тайпчек (DECISIONS.md 2026-08-30).** **Нет
изменения схемы Prisma, нет новых env, нет флагов, нет изменения Mini App**
(`apps/webapp` не тронут) — только бот, так что полный деплой кода несёт всё
целиком, плюс `pnpm demo:deploy`.

**⚠️ Первое, что стоит знать: до этих коммитов `pnpm build` и `pnpm typecheck`
были КРАСНЫМИ** — девять `TS2540` в `handlers/menu/menu.test.ts` из чужого
коммита `e021efc` (2026-08-29). Это обязательные предполётные гейты, то есть
ни один релиз не мог их пройти. Теперь чисто: `tsc --noEmit` по `apps/bot`
выходит с 0 без вывода. Если следующий предполёт снова красный на этом файле —
это регресс правки, а не новая проблема.

**Три вещи, которые стоит знать до рестарта:**

- **Живое изменение поведения ровно одно, и оно в проде исполняется**:
  пересылка дословной причины экстренной отмены больше не уходит партнёру,
  чей аккаунт бот не может открыть («Continue with Telegram», реальный
  положительный `telegramId` при `platform: mobile`). Пользователь ничего не
  теряет — настоящее уведомление ему шлёт пуш из `cancelScheduledDate`, — но
  из error-лога уходит строка `[emergency] forward failed`, которая означала
  гарантированный 400, а не сбой. **Если после деплоя таких строк стало ноль,
  это и есть подтверждение**; их появление означает настоящую недоставку.
- **Правка в `sweepMutuals` инертна** — `EVENTS_FEATURE_ENABLED` в
  прод-`.env` нет, так что крон рекапа не регистрируется вовсе. Едет заранее,
  вместе с четырьмя PENDING-блоками Launch Events ниже.
- **Строка лога рекапа меняет форму** — добавился `blocked=N`. Печатается по
  тому же условию, что и раньше (только когда что-то произошло), так что
  тихий тик по-прежнему молчит.

Preflight по этому изменению: typecheck **чист** (впервые с 08-29), lint чист
по всем затронутым файлам, **полный набор бота 296 файлов / 4722 теста, 0
failed** — база до правок ровно 4719, то есть плюс три моих гварда и ничего
постороннего. Оба несущих гварда подтверждены **красными** по отдельности:
занейтраленная проверка блока роняет ровно один тест в
`event-recap-tick.test.ts`, возврат к `telegramId > 0n` — ровно один в
`date.test.ts`.

Проверка после деплоя — счастливый путь ничего не логирует, поэтому по
отсутствию строки, а не по её появлению:

```sh
pm2 logs gennety-bot --lines 200 --nostream | grep '\[emergency\] forward failed'
# Пусто = ни одна цитата не уходит в чат, которого нет.
pm2 logs gennety-bot --lines 200 --nostream | grep '\[event-recap\]'
# Пусто: EVENTS_FEATURE_ENABLED не выставлен, крон не регистрируется.
```

Сквозная (на `@gennetytestbot`): довести пару до `scheduled`, отменить
свидание с причиной и убедиться, что партнёр с обычным телеграмным аккаунтом
цитату по-прежнему получает — это регрессионный контроль, а не новая фича.

**Rollback:** откатить код и перезапустить. Откатывать больше нечего — ни
схемы, ни env, ни флага, ни состояния.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — онбординг перестаёт открываться в пустой экран (PRODUCT_SPEC §1.1,
DECISIONS.md).** **Нет изменения схемы Prisma, нет новых env, нет флагов и НЕТ
ИЗМЕНЕНИЙ СЕРВЕРА ВООБЩЕ** — дифф это `apps/webapp` плюс документация. Путь
**Deploy Mini App Only** (`./scripts/deploy-webapp.sh`); рсинкать в
`/opt/gennety` нечего, **`pm2 restart` не нужен**. Обязательно ещё
`pnpm demo:deploy` — демо собирает свой бандл из того же исходника и иначе
останется на старом.

После тапа «Open Gennety» экран несколько секунд пустой. Шелл теперь сам рисует
орб экрана синхронизации до того, как существует бандл, а иконочный шрифт
запрашивается подмножеством. Сам маскот не тронут.

**Замерено (4G: 150 мс RTT / 3 Мбит, 390×844, кэш выключен), а не выведено:**

| | было | стало |
|---|---|---|
| экран на 900 мс | **чёрный** | **орб** |
| загрузка экрана | 1 833 026 Б | **713 125 Б** |
| из них шрифты | 1 196 563 Б | **70 995 Б** |
| файл Material Symbols | 1 127 204 Б | **2 260 Б** |
| момент первого кадра | ~1120–1176 мс | ~1176–1200 мс (**не сдвинулся**) |

**Шесть вещей, которые стоит знать до редеплоя:**

- **Момент первого кадра НЕ улучшается, и это не недоделка.** Его держат три
  локальных стиля, которые Vite вставляет в `<head>`, и они остаются
  блокирующими намеренно (асинхронность купила бы ~150 мс ценой FOUC на воронке
  регистрации). Меняется то, ЧТО в этом кадре. Если после деплоя кто-то
  сравнит first-paint и не увидит разницы — так и должно быть; смотреть надо на
  картинку, а не на цифру.
- **Минус 1.12 МБ на КАЖДОЙ регистрации.** Полный вариативный Material Symbols
  грузился ради трёх глифов, и `onboarding.html` — единственный из четырнадцати
  шеллов, который его просил.
- **Иконка, добавленная на этот экран, обязана попасть в `icon_names`.** Иначе
  она рендерится своим собственным именем: замерено 24px против **105px**.
  Держится тестом (`onboarding-boot.test.ts`), потому что отказ молчаливый.
- **Побочно чинится то, о чём не сообщали:** при `display=swap` и шрифте на
  3.8 с лигатуры всё это время показывались словами. На `@gennetytestbot`
  (нужен HTTPS-туннель и `WEBAPP_URL` на него) стоит дойти до экранов «как это
  работает» и убедиться, что стрелка «Назад» — стрелка, а не `arrow_back`.
- **Telegram SDK получил `defer`.** Порядок выполнения сохранён (отложенные
  классические скрипты и модули идут в порядке документа, а он выше модуля);
  проверено на собранном бандле — `window.Telegram` на месте, `web_app_ready`
  уходит.
- **`dist` в рабочем дереве в момент правки был в гонке** с параллельной
  сессией: `emptyOutDir: true`, и кто финиширует вторым, стирает HTML первого.
  Для деплоя это безвредно (`deploy-webapp.sh` собирает сам), но если
  понадобится проверить сборку локально — собирать в отдельный `--outDir`.

Preflight по этому изменению: typecheck чист, lint чист, **513 тестов вебаппа**
(47 файлов, 0 failed; +11 новых), `vite build` чист. Все пять утверждений нового
гварда подтверждены **красными** по отдельности, каждое роняет ровно один тест.
Выравнивание проверено на живом рендере: блок шелла и блок React ровно 252px,
орб в обоих на `top: 296px`, Δ0.

Проверка после редеплоя — **сверять хеш ассета, а не код 200**: Caddy отдаёт
`index.html` на любой ненайденный путь, так что 200 сам по себе ничего не
доказывает (эта ловушка уже записана ниже в этом файле).

```sh
./scripts/deploy-webapp.sh
pnpm demo:deploy
curl -s https://dating-calendar.gennety.com/onboarding.html \
  | grep -o '/assets/onboarding-[A-Za-z0-9_-]*\.js'
# хеш обязан совпасть с ls apps/webapp/dist/assets/onboarding-*.js
curl -s https://dating-calendar.gennety.com/onboarding.html | grep -c 'boot-orb'
# > 0 = шелл несёт орб. 0 = уехал старый бандл.
curl -s https://dating-calendar.gennety.com/onboarding.html \
  | grep -o 'icon_names=[a-z_,]*'
# две строки (живая ссылка + копия в <noscript>), обе с тремя глифами.
```

Глазами, на дев-превью (ни Telegram, ни аккаунт не нужны):
`onboarding.html?preview=welcome` и обычный заход, **в обеих темах** — орб
обязан появиться до маскота и уйти без вертикального скачка.

**Demo Mode Impact Check:** ветки в `demo/decide.ts` не требуется — это не гейт,
не платный шаг и не двусторонние переговоры; демо наследует правку из того же
бандла. Но `pnpm demo:deploy` обязателен.

**iOS:** `/v1/*` и `openapi/gennety-v1.yaml` не тронуты, задач в `Gennety-iOS`
не заводится.

**Rollback:** передеплоить Mini App с предыдущего чекаута и оттуда же
`pnpm demo:deploy`. Откатывать больше нечего — ни схемы, ни env, ни флага, ни
серверного состояния.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — когортный отток на вкладке Ads (ARCHITECTURE.md → `user_activity_days`
+ Admin API, DECISIONS.md).** **Нет изменения схемы Prisma, нет новых env, нет
флагов, нет изменения Mini App** (`apps/webapp` не тронут) — только бот, плюс
**редеплой дашборда** (отдельный репозиторий, `~/Desktop/gennety-admin-dashboard`,
auto-deploy на Vercel по пушу).

Новый `GET /admin/analytics/cohort-retention` и секция «Cohort retention» на
вкладке Ad Spend: когорта по дню/неделе/месяцу регистрации, вопрос «был ли
активен в окне, заканчивающемся на D1 / D7 / D14 / D30», разрез по каналу
привлечения рядом с CAC.

**Порядок неважен, и это свойство клиента, а не удача.** Дашборд
авто-деплоится по пушу, поэтому он штатно опережает бэкенд на минуты, и эта
сторона обработана явно: секция отличает **404** («сервер ещё не несёт этот
эндпоинт») от настоящей ошибки и показывает тихую нейтральную строку, а не
красную плашку — и, что важнее, **не рендерит пустые состояния таблиц**, которые
иначе заявили бы «No registrations in this window», то есть ноль, которого никто
не измерял. Обратная сторона тривиальна: старый бандл про эндпоинт не знает.

**Шесть вещей, которые стоит знать до рестарта:**

- **⚠️ Сразу после деплоя вкладка покажет `no-data` ЦЕЛИКОМ, и это правильный
  результат, а не поломка.** `user_activity_days` в проде **пуст** — замерено
  read-only 2026-08-29: 0 строк при 24 пользователях. Живая запись (`markUserActive`)
  включена и работает, просто входящей активности не было с 12 августа, а
  `pnpm activity:backfill:apply` **никогда не запускался**. Пока он не запущен,
  метрика честно отвечает «не наблюдали».
- **Окно на бэкфилл закрывается.** Его источник — `chat_events`, который ночной
  свип ретеншена сметает через **30 дней**; самая старая живая строка там от
  **30 июля**. То есть история, которую ещё можно восстановить, начинает
  исчезать со дня на день. Бэкфилл идемпотентен (тот же ключ
  `(день, человек, платформа)`), так что повтор ничего не задваивает:
  `pnpm activity:backfill` (dry run) → `pnpm activity:backfill:apply`.
  **Этим деплоем он НЕ запускается** — решение фаундера, см. DECISIONS.md.
- **Существующий `/admin/analytics/retention` не тронут ни строкой**, и его
  числа НЕ сопоставимы с новыми: он меряет выживание («последняя активность >=
  N недель»), поэтому читается систематически выше. Две вкладки будут показывать
  разные цифры про «удержание», и это ожидаемо.
- **Стоимость запроса.** Два скана (`users` по окну регистраций +
  `user_activity_days`), закэшированы на 10 минут через тот же `getOrCompute`,
  что и остальные аналитические вкладки; `?fresh=1` байпасит. Окно по умолчанию
  180 дней.
- **Тестовые и синтетические аккаунты исключены на ЧТЕНИИ**, тем же фильтром,
  что у DAU/MAU (`ADMIN_TEST_TELEGRAM_IDS` + `syntheticAt`), и число исключённых
  отдаётся полем `excludedTestUsers` — иначе расхождение с ручным `count(*)`
  читается как баг.
- **`?bucket=day` при 24 пользователях даст десятки строк по 0–2 человека.**
  Ячейки с `n < 20` помечаются `lowSample` и рисуются с бейджем `low n`; это
  свойство данных, а не инструмента.

Preflight по этому изменению: **345 админских тестов зелёные** (21 файл, из них
17 новых в `cohort-retention.test.ts` и 8 новых маршрутных в `activity.test.ts`),
линт чист по всем затронутым файлам, дашборд собирается (`tsc -b && vite build`).
Четыре несущих гварда подтверждены **красными** по отдельности: зрелость по
`cohortEnd` вместо `cohortStart`, `no-data` схлопнутый в 0%, засчитанный нулевой
день, и среднее из процентов вместо взвешенного.

**⚠️ `pnpm --filter @gennety/bot typecheck` красный на девяти `TS2540` в
`apps/bot/src/handlers/menu/menu.test.ts`** — предсуществующий баг чужого
коммита `e021efc`, уже зафиксированный в блоке ad-spend ниже. Ни одного моего
файла в выводе нет; бот исполняется через `tsx`, а не из вывода `tsc`.

Проверка после деплоя — при пустой таблице активности правильный ответ это
`coverage.activityFrom: null` и `status: "no-data"` во всех ячейках:

```sh
KEY=$(ssh root@167.172.178.229 "sed -n 's/^ADMIN_API_KEY=//p' /opt/gennety/.env | tail -1 | tr -d '\"'")
curl -s -H "Authorization: Bearer $KEY" \
  'https://api-admin.gennety.com/admin/analytics/cohort-retention?bucket=week' \
  | python3 -c "import json,sys; d=json.load(sys.stdin); print(d['coverage']); print(len(d['overall']), 'cohorts'); print(d['excludedTestUsers'], 'excluded')"
# coverage.activityFrom = null → бэкфилл не запускался (ожидаемо сегодня).
curl -sD- -o /dev/null -H "Authorization: Bearer $KEY" \
  'https://api-admin.gennety.com/admin/analytics/cohort-retention?fresh=1' | grep -i x-data-cache
# x-data-cache: miss — байпас кэша работает.
```

**Rollback:** откатить код, перезапустить, редеплоить дашборд с предыдущего
чекаута. Откатывать больше нечего — ни схемы, ни env, ни флага, ни состояния.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — Launch Events, Фаза 4: пост-ивентная петля (LAUNCH_EVENTS_PRODUCT_SPEC.md
§11, ARCHITECTURE.md → `event_feedback`, DECISIONS.md).** **Уезжает ТЁМНОЙ** —
`EVENTS_FEATURE_ENABLED` в прод-`.env` по-прежнему не добавляется. Половина
клиента плюс аддитивный `db:push`: Deploy Full Server Code → `db:push` →
`pnpm db:drift-check` → `pm2 restart` → `./scripts/deploy-webapp.sh` →
`pnpm demo:deploy`. **Едет одним релизом с блоками Фаз 2 и 3 ниже** — общий
`db:push`, общий редеплой Mini App.

Одна новая таблица (`event_feedback`) плюс две nullable-колонки
(`event_tickets.recap_sent_at`, `users.ticket_discount_source`). Колонку
`recap_sent_at` читает воркер, который тикает **раз в пять минут**, так что
база без неё бросит `P2022` на первом же тике — тот самый крэш-луп PM2. План
проверить ДО запуска — ожидается один `CREATE TABLE`, два `ADD COLUMN`,
индексы, FK, **ноль `DROP`**:

```sh
export DATABASE_URL="$(sed -n 's/^DATABASE_URL=//p' .env | tail -1 | tr -d '"')"
pnpm --filter @gennety/db exec prisma migrate diff \
  --from-schema-datasource prisma/schema.prisma \
  --to-schema-datamodel prisma/schema.prisma --script
pnpm --filter @gennety/db db:push
pnpm db:drift-check   # 0 до pm2 restart
```

**Восемь вещей, которые стоит знать до рестарта:**

- **Правка ТРОГАЕТ `match-engine.ts`, и это единственное место, где блок
  выходит за пределы фичи.** `MatchSource` получает значение `"event"`, а
  `allocation` — два новых необязательных поля (`preAccepted`,
  `ticketGateExpiresAt`). Оба читаются **только** при их передаче, так что
  четверговый дроп, платный Rematch и кампусный дроп строят строку байт-в-байт
  как раньше — но файл горячий, поэтому после рестарта смотреть надо на
  `[drop-batch]`, а не только на новые логи.
- **⚠️ Свип ретеншена получает шестую таблицу, и его удаления необратимы.**
  `event_feedback` старше **90 дней**, КРОМЕ строк с `safety: "unsafe"` —
  те хранятся вечно, как `reports`. Сегодня таблица пуста, так что первый
  прогон не удалит ничего; проверить перед первым реальным сметанием так же,
  как это предписано остальным пяти таблицам.
- **Строка лога ретеншена меняет форму** — добавился `eventFeedback=N`. Пока
  таблица пуста, строка не печатается вовсе (сумма нулевая), так что молчание
  — здоровое состояние.
- **Новый крон `event-recap`, `*/5 * * * *`**, регистрируется ТОЛЬКО при
  включённом `EVENTS_FEATURE_ENABLED` — то есть этим деплоем он не появится, и
  его отсутствие в стартовом логе и есть доказательство, что флаг не поднят.
  Пять минут, а не час: раскрытие взаимности уходит мгновенно самим пальцем, а
  карточка билета следом приходит из этого тика, и час между ними читается как
  «продукт забыл».
- **Отдельного флага `EVENT_RECAP_ENABLED` НЕТ, намеренно** (та же причина, что
  у раундов): `EVENT_RECAP_CRON_SCHEDULE`, отодвинутый в будущее, уже выражает
  «ивенты есть, рекапа нет», а маршруты живут под `/v1/events/*` и при
  выключенном мастер-флаге отвечают 404.
- **Две новые опциональные env** — `EVENT_FEEDBACK_DISCOUNT_PCT` (40) и
  `EVENT_FEEDBACK_DISCOUNT_TTL_DAYS` (30). В прод-`.env` этим деплоем не
  добавляются; дефолты и есть нужные значения. **Скидка едет по СУЩЕСТВУЮЩЕЙ
  famine-рельсе** и делит с ней один слот, поэтому после флипа флага
  `ticket_discount_pct` может оказаться выставлен механикой, которой раньше не
  существовало — различает их новая колонка `ticket_discount_source`, и она
  только для аналитики: ценообразование её не читает.
- **Новое событие в аналитике билетов:** `event_feedback_discount_granted`.
  Погашение при этом по-прежнему `famine_discount_redeemed` — на кассе это один
  и тот же объект, и раздвоение события заставило бы поверхности спорить о том,
  сколько существует скидок.
- **Бандл `event` растёт 34.25 → 40.13 kB** (gzip 15.25) — экран рекапа плюс
  форма. Новых зависимостей нет. Семь новых ключей i18n × 5 языков (de и pl
  переведены, а не оставлены на спред — гвард `i18n.test.ts` этого не
  пропускает).
- **В проде это нечем исполнить.** Нужен флаг, завершившийся ивент, чекнутые на
  входе люди и подтверждённые пары. Проверять на `@gennetytestbot`.

Preflight по этому изменению: lint чист по всем 5 проектам, полные наборы
зелёные — **бот 4722 / shared 333 / webapp 513, 0 failed**. **Семь несущих
гвардов подтверждены красными по отдельности**: снятое исключение `unsafe` из
ретеншена, режим `onlyIfFree`, заменённый на `replace`, схлопнутый двухшаговый
CAS пальцев, снятый гейт по `checkedInAt` в рассылке рекапа, отметка рассылки
ДО отправки, утечка причины отказа в 404 рекапа, и снятая ветка отложенного
матча в свипе.

**⚠️ `pnpm --filter @gennety/bot typecheck` красный на девяти `TS2540` в
`apps/bot/src/handlers/menu/menu.test.ts`** — предсуществующий баг коммита
`e021efc` из параллельной сессии, уже зафиксированный в блоке ad-spend от
2026-08-29. Ни один мой файл в выводе не появляется; бот исполняется через
`tsx`, а не из вывода `tsc`, так что рестарт это не блокирует.

Проверка после деплоя — при выключенном флаге правильный ответ 404, и он же
доказывает, что маршруты смонтированы:

```sh
curl -s -o /dev/null -w '%{http_code}\n' \
  https://dating-api.gennety.com/v1/events/00000000-0000-4000-8000-000000000000/recap
# 404 = смонтирован и корректно инертен. 401 = флаг включён раньше времени.
psql "$DATABASE_URL" -c "select count(*) from event_feedback;"
# Таблица существует и пуста. «relation does not exist» = db:push не прошёл.
psql "$DATABASE_URL" -c "select count(*) from event_tickets where recap_sent_at is not null;"
psql "$DATABASE_URL" -c "select ticket_discount_source, count(*) from users group by 1;"
pm2 logs gennety-bot --lines 40 --nostream | grep 'Event recap scheduled'
# Пусто: с выключенным флагом крон не регистрируется вовсе.
./scripts/deploy-webapp.sh
curl -s https://dating-calendar.gennety.com/event.html \
  | grep -o '/assets/event-[A-Za-z0-9_-]*\.js'
# Хеш обязан совпасть с ls apps/webapp/dist/assets/event-*.js
```

Сквозная (только на dev-боте): довести ивент до `concluded` с двумя
подтвердившими друг друга участниками, сдвинуть `endsAt` на 19 часов назад и
дождаться тика — обоим обязан прийти рекап; поставить обоим палец вверх и
убедиться, что раскрытие уходит мгновенно, а карточка билета приходит следующим
тиком. Отдельно проверить, что рекап НЕ приходит тому, кого не отсканировали на
входе.

**Demo Mode Impact Check:** ветки в `demo/decide.ts` не требуется — тот же
ответ, что в Фазах 2 и 3: ивентов в демо-базе нет, флага там нет, так что
пост-ивентная петля недостижима целиком. Гейт здесь один (check-in), платный шаг
формально есть (скидка на билет), но он односторонний и ничего не ждёт от
партнёра, а двусторонний шаг (взаимный палец) разрешается сам: неподтверждённая
пара просто истекает без штрафа. **Цена названа: демо не показывает ни одного
экрана Фазы 4**, и закрывается это засеянным ивентом, а не веткой.

**iOS:** `openapi/gennety-v1.yaml` не тронут, задачи не заводятся.

**Rollback:** откатить код, перезапустить, передеплоить Mini App и демо.
Таблицу и колонки можно оставить — старый код их не читает. Чтобы остановить
только рекап, не откатывая код: `EVENT_RECAP_CRON_SCHEDULE` в далёкое будущее
(`0 0 31 2 *`) + `pm2 restart gennety-bot --update-env`.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — Launch Events, Фаза 3: Party Mode, раунды знакомств внутри ивента
(LAUNCH_EVENTS_PRODUCT_SPEC.md §9, ARCHITECTURE.md → `event_rounds` /
`event_round_pairings`, DECISIONS.md).** **Уезжает ТЁМНОЙ** —
`EVENTS_FEATURE_ENABLED` в прод-`.env` по-прежнему не добавляется. Половина
клиента плюс аддитивный `db:push`: Deploy Full Server Code → `db:push` →
`pnpm db:drift-check` → `pm2 restart` → `./scripts/deploy-webapp.sh` →
`pnpm demo:deploy`. **Едет одним релизом с блоком Фазы 2 ниже** — у них общий
`db:push` и общий редеплой Mini App, и разносить их незачем.

Две новые таблицы (`event_rounds`, `event_round_pairings`) плюс одна nullable
колонка (`event_tickets.paused_at`). План проверить ДО запуска — ожидается два
`CREATE TABLE`, один `ADD COLUMN`, индексы, FK, **ноль `DROP`**:

```sh
export DATABASE_URL="$(sed -n 's/^DATABASE_URL=//p' .env | tail -1 | tr -d '"')"
pnpm --filter @gennety/db exec prisma migrate diff \
  --from-schema-datasource prisma/schema.prisma \
  --to-schema-datamodel prisma/schema.prisma --script
pnpm --filter @gennety/db db:push
pnpm db:drift-check   # 0 до pm2 restart
```

**Восемь вещей, которые стоит знать до рестарта:**

- **Правка ТРОГАЕТ `match-engine.ts`, и это единственное место, где блок
  выходит за пределы фичи.** Три изменения, все аддитивные:
  `areMutuallyCompatible` расщеплён на `preferencesAgree` (половина про людей)
  плюс проверку города — результат тождественен при любых входах, меняется
  только то, какая проверка коротит первой; `loadExcludedPairs` стал
  экспортируемым; больше ничего. Файл крутит четверговый дроп и платный
  Rematch, так что после рестарта смотреть надо на `[drop-batch]`, а не только
  на новые логи. Гвард формы запроса (`match-engine-eligibility.test.ts`)
  остался зелёным без правок — это и есть доказательство, что аллокатор не
  тронут.
- **Отдельного флага `EVENT_ROUNDS_ENABLED` НЕТ, намеренно.** Воркер
  регистрируется только при включённом `EVENTS_FEATURE_ENABLED`, а
  `EVENT_ROUND_TICK_MS=0` выключает раунды, не выключая билеты и дверь. Булев
  флаг рядом с интервалом, который тоже умеет выключать, — это два тумблера на
  одно решение, то есть будущее расхождение.
- **Новая env `EVENT_ROUND_TICK_MS` (дефолт 60000) опциональна** и в
  прод-`.env` этим деплоем не добавляется. Минута мельче 35-минутного раунда
  осознанно: какой раунд наступил — чистая функция часов, так что тик решает
  только НАСКОЛЬКО ПОЗДНО раунд откроется, а грубый тик оставляет людей стоять
  после того, как продукт сказал им, что раунд начался.
- **Party Mode тратит OpenAI: примерно N/2 вызовов на раунд** (по одному на
  пару, оба задания в одном вызове), с параллелизмом 5. Вечеринка на сорок
  человек — двадцать вызовов каждые 35 минут. Провал модели не блокирует
  раунд: статическая пара строк на пяти языках, и это не заглушка, а то, что
  вечеринка получает, когда модель лежит.
- **Пять новых ключей i18n × 5 языков** (`eventRoundPush*`). de и pl
  переведены, а не оставлены на спред — гвард `i18n.test.ts` этого не
  пропускает. `eventRoundPushBody` внесён в allowlist uk↔ru с причиной: там
  две интерполяции, разделитель и слово «код», одинаковое в обоих языках.
- **Новый тип пуша `event.round`, и он НЕ в `TIME_SENSITIVE_PUSH_TYPES`.**
  Получатель на вечеринке с телефоном в руке; пробивать Focus — для того, что
  важно, когда на экран никто не смотрит.
- **Бандл `event` растёт 30.6 → 34.25 kB** (gzip 13.46) — весь живой экран.
  Новых зависимостей нет.
- **В проде это нечем исполнить.** Нужен флаг, ивент в статусе `live`, тиры,
  допущенные заявители и хотя бы двое, отсканированных на входе. Проверять на
  `@gennetytestbot`.

Preflight по этому изменению: lint чист по всем 5 проектам, typecheck чист по
каждому тронутому файлу, `pnpm build` вебаппа чист. **Шесть несущих гвардов
подтверждены красными по отдельности** — снятое исключение бана пары (роняет 2),
снятое исключение «уже виделись сегодня» (1), занейтраленный пол лиги (1),
снятый гейт по check-in (2), утечка чужого подтверждения в `mutual` (1) и
отправка чужого задания (1).

**⚠️ `apps/webapp` даёт один флейк под параллельной нагрузкой** —
`src/location.test.ts` («saves current browser coordinates»), файл, которого эта
правка не касается. Изолированно 12/12, два полных прогона подряд 502/502. Тот
же класс, что уже задокументирован для `date-card/render.test.ts` (2026-08-02) и
`mascot-welcome.test.ts` (2026-08-27): красный preflight с ЭТИМ именем —
перепрогнать, а не чинить.

Проверка после деплоя — при выключенном флаге правильный ответ 404, и он же
доказывает, что маршруты смонтированы:

```sh
curl -s -o /dev/null -w '%{http_code}\n' \
  https://dating-api.gennety.com/v1/events/00000000-0000-4000-8000-000000000000/live
# 404 = смонтирован и корректно инертен. 401 = флаг включён раньше времени.
psql "$DATABASE_URL" -c "select count(*) from event_rounds; select count(*) from event_round_pairings;"
# Обе таблицы существуют и пусты.
psql "$DATABASE_URL" -c "select count(*) from event_tickets where paused_at is not null;"
pm2 logs gennety-bot --lines 40 --nostream | grep 'Party Mode rounds'
# Пусто: с выключенным флагом воркер не регистрируется вовсе.
./scripts/deploy-webapp.sh
curl -s https://dating-calendar.gennety.com/event.html \
  | grep -o '/assets/event-[A-Za-z0-9_-]*\.js'
# Хеш обязан совпасть с ls apps/webapp/dist/assets/event-*.js
```

Сквозная (только на dev-боте): создать ивент, перевести в `live`, допустить и
отсканировать двоих, дождаться первого раунда — обоим обязан прийти пуш, а на
экране появиться имя, место, две цифры и задание. Затем тапнуть «мы нашли друг
друга» с ОДНОЙ стороны и убедиться, что вторая сторона этого не видит.

**Demo Mode Impact Check:** ветки в `demo/decide.ts` не требуется, и это тот же
ответ, что в Фазе 2 — ивентов в демо-базе нет, флага там нет, так что Party Mode
недостижим целиком. Гейт здесь один (check-in), платного шага нет, а
двусторонний шаг («мы нашли друг друга») односторонне разрешается сам:
неподтверждённая пара просто истекает без штрафа, так что кукле нечего
отвечать даже в принципе. **Цена названа: демо не показывает ни одного экрана
Party Mode**, и закрывается это засеянным `live`-ивентом с куклами из
зарезервированной полосы id, а не веткой.

**iOS:** `openapi/gennety-v1.yaml` не тронут, задачи не заводятся.

**Rollback:** откатить код, перезапустить, передеплоить Mini App и демо.
Таблицы и колонку можно оставить — старый код их не читает. Чтобы остановить
только раунды, не откатывая код: `EVENT_ROUND_TICK_MS=0` +
`pm2 restart gennety-bot --update-env`.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — Launch Events, Фаза 2: бесплатный билет, дверь и подписанный QR
(LAUNCH_EVENTS_PRODUCT_SPEC.md §6–§8, ARCHITECTURE.md → `event_ticket_tiers` /
`event_tickets` / `event_staff_tokens`, DECISIONS.md).** **Уезжает ТЁМНОЙ** —
`EVENTS_FEATURE_ENABLED` в прод-`.env` не добавляется этим деплоем, как и в
Фазе 1. Но это половина клиента, плюс аддитивный `db:push`, плюс одна новая
env, так что последовательность полная: Deploy Full Server Code → `db:push` →
`pnpm db:drift-check` → `pm2 restart` → `./scripts/deploy-webapp.sh` →
`pnpm demo:deploy`.

Три новые таблицы (`event_ticket_tiers`, `event_tickets`,
`event_staff_tokens`). План проверить ДО запуска — ожидается три
`CREATE TABLE`, индексы, FK, **ноль `DROP`**:

```sh
export DATABASE_URL="$(sed -n 's/^DATABASE_URL=//p' .env | tail -1 | tr -d '"')"
pnpm --filter @gennety/db exec prisma migrate diff \
  --from-schema-datasource prisma/schema.prisma \
  --to-schema-datamodel prisma/schema.prisma --script
pnpm --filter @gennety/db db:push
pnpm db:drift-check   # 0 до pm2 restart
```

**Порядок «сервер первым» здесь не критичен, но `deploy-webapp.sh` пропускать
нельзя:** обе новые страницы (`event.html`, `gatekeeper.html`) живут только в
бандле, и без него уедет сервер с маршрутами, которые некому вызывать.
Обратный порядок безвреден — старый бандл этих страниц просто не содержит.

**Семь вещей, которые стоит знать до рестарта:**

- **Новая env `EVENT_QR_SECRET`, и она НЕ опциональна для работы двери.**
  Дефолт — пустая строка, и это fail-closed по построению: и минт кода
  (`/v1/events/:id/ticket/qr`), и его проверка (`/gk/:id/scan`) отвечают
  **503**, если секрет короче `EVENT_QR_SECRET_MIN_BYTES` (32 байта).
  Подписывать пустой строкой — значит валидировать любую подделку, выглядя при
  этом работающей дверью. Генерировать `openssl rand -hex 32` и класть **до**
  флипа `EVENTS_FEATURE_ENABLED`, а не после.
- **`deploy-demo.sh` получил условный список изоляции, и он вооружается сам.**
  `MUST_DIFFER_IF_SET` проверяет `EVENT_QR_SECRET` только когда прод его
  выставил: сегодня обе стороны пусты и гейт молчит, а в день, когда прод
  получит секрет, демо обязано получить СВОЙ — иначе деплой демо откажет.
  Это ровно тот механизм наследования, которым уже утекали `SUPABASE_URL` и
  `JWT_SECRET`. Класть в `.env.demo`, а не только в `/opt/gennety-demo/.env`.
- **Две новые страницы Mini App, и гейткипер весит 137 kB** (`event` — 30.6 kB).
  Разница — jsQR, и она осознанная: `BarcodeDetector` отсутствует в iOS Safari,
  то есть на большинстве телефонов персонала, так что jsQR — это путь, который
  обязан быть надёжным, а не запасной. Отдельная точка входа, так что ни одна
  другая страница за него не платит. Две новых рантайм-зависимости
  (`qrcode`, `jsqr`) + `@types/qrcode`; `pnpm-lock.yaml` меняется.
- **`gatekeeper.html` НЕ подключает `telegram-web-app.js` и не читает тему** —
  персонал это не пользователи Gennety, у них нет ни `initData`, ни своей темы.
  Страница безусловно тёмная и авторизуется bcrypt-токеном заведения из
  `localStorage`. Это **четвёртая рельса авторизации** продукта; если после
  деплоя `/gk/*` отвечает 401 на валидный токен — смотреть на `revokedAt`, а
  не на JWT.
- **Билет бесплатный, и это значит, что в Фазе 2 НЕТ денег вообще** (решение
  фаундера 2026-08-29). Ни одной колонки цены, ни payload'а Stars, ни рельсы
  возврата, ни TTL удержания места. `handlers/payments.ts` этой правкой не
  тронут ни строкой — если он появился в диффе, это чужая работа.
- **`/v1/*` расширяется на пять маршрутов, но OpenAPI НЕ обновлён**, намеренно:
  экраны Telegram-only, нативного клиента у них нет, а спека — контракт для
  генератора Swift. Обновлять её вместе с нативной поверхностью, а не раньше.
  `pnpm openapi:lint` при этом остаётся зелёным.
- **В проде это нечем исполнить в день деплоя.** Нужен флаг, ивент с тирами и
  допущенный заявитель; заявок в Фазе 1 не появилось (нужен ивент с
  `autoApplyOnVerification: true`). Проверять на `@gennetytestbot`.

Preflight по этому изменению: lint чист по всем 5 проектам, typecheck чист по
каждому файлу, который я тронул, **полный набор бота 290 файлов / 4601 тест,
0 failed** — база до правки 286/4496, то есть плюс ровно четыре моих файла и
105 тестов (`event-qr` 10, `event-ticket` 31, `events-api` 37,
`gatekeeper-api` 27); ничего постороннего не задето. Все несущие CAS
подтверждены **красными** по отдельности: конкурентный инкремент вместимости,
одноразовость билета и фильтр гостевого листа — каждый молчаливый в проде.

**⚠️ `pnpm --filter @gennety/bot typecheck` красный на девяти `TS2540` в
`apps/bot/src/handlers/menu/menu.test.ts`** — предсуществующий баг коммита
`e021efc` из параллельной сессии, уже зафиксированный в блоке ad-spend от
2026-08-29. Ни один мой файл в выводе не появляется; бот исполняется через
`tsx`, а не из вывода `tsc`, так что рестарт это не блокирует.

Проверка после деплоя — при выключенном флаге правильный ответ 404, и он же
доказывает, что роутеры смонтированы:

```sh
curl -s -o /dev/null -w '%{http_code}\n' https://dating-api.gennety.com/v1/events
# 404 = смонтирован и корректно инертен. 401 = флаг включён раньше времени.
curl -s -o /dev/null -w '%{http_code}\n' -X POST \
  https://dating-api.gennety.com/gk/00000000-0000-4000-8000-000000000000/auth
# 404 при выключенном флаге; 401 после флипа (без Bearer иначе и быть не может).
psql "$DATABASE_URL" -c "select count(*) from event_ticket_tiers; select count(*) from event_tickets; select count(*) from event_staff_tokens;"
# Три таблицы существуют и пусты. «relation does not exist» = db:push не прошёл.
./scripts/deploy-webapp.sh
for p in event gatekeeper; do
  curl -s -o /dev/null -w "$p %{http_code} %{content_type}\n" \
    "https://dating-calendar.gennety.com/$p.html"
done
# 200 text/html обе. Проверять content_type, а не код: Caddy отдаёт index.html
# на любой ненайденный путь, так что 200 сам по себе ничего не доказывает.
```

**Demo Mode Impact Check:** ветки в `demo/decide.ts` не требуется. Гейт здесь
один (допуск), платного шага нет вовсе (решение фаундера), двусторонних
переговоров нет — билет односторонний, а сканирование делает персонал, которого
в демо не существует. Ивентов в демо-базе нет, флаг там не выставлен. **Цена
названа: демо не показывает ни один экран Фазы 2**, и закрывается это не
веткой, а засеянным ивентом в демо-базе — отдельное решение.

**iOS:** `openapi/gennety-v1.yaml` не тронут, задачи в
`Gennety-iOS/IMPLEMENTATION_PLAN.md` не заводятся.

**Rollback:** откатить код, перезапустить, передеплоить Mini App и демо.
Таблицы можно оставить — старый код их не читает, а флага в `.env` и так нет.
`EVENT_QR_SECRET` при откате удалить: секрет, который никто не читает, — это
лишний пункт в списке изоляции демо.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — Launch Events, Фаза 1: приём заявок + модерационный хаб
(LAUNCH_EVENTS_PRODUCT_SPEC.md, ARCHITECTURE.md → `events` /
`waitlist_applications`, DECISIONS.md).** **Нет изменения Mini App**
(`apps/webapp` не тронут), **нет `/v1/*` и OpenAPI**, **одна новая
опциональная env, уезжающая ВЫКЛЮЧЕННОЙ** — но нужен **аддитивный `db:push`
ДО рестарта**. Порядок: Deploy Full Server Code → `db:push` →
`pnpm db:drift-check` → `pm2 restart`. Демо не трогается (см. ниже).

Две новые таблицы (`events`, `waitlist_applications`). Их читает
`settleEventApplicationsOnVerified`, который висит на ветке `verified`
пайплайна верификации — то есть база без них бросит `P2022` на первой же
пройденной верификации, а это тот самый крэш-луп PM2, о котором предупреждает
этот файл. Сначала убедиться, что план аддитивный (ожидается два
`CREATE TABLE`, три индекса, два FK, **ноль `DROP`**):

```sh
export DATABASE_URL="$(sed -n 's/^DATABASE_URL=//p' .env | tail -1 | tr -d '"')"
pnpm --filter @gennety/db exec prisma migrate diff \
  --from-schema-datasource prisma/schema.prisma \
  --to-schema-datamodel prisma/schema.prisma --script
pnpm --filter @gennety/db db:push
pnpm db:drift-check   # 0 до pm2 restart
```

**Проверено локально, что диффа на удаление нет вовсе:** `git diff` по
`schema.prisma` даёт **ноль** строк удаления — правка это два новых модели и
одно relation-поле на `User`.

**Шесть вещей, которые стоит знать до рестарта:**

- **`EVENTS_FEATURE_ENABLED` в прод-`.env` этим деплоем НЕ добавляется.** Пока
  её нет, выключенное состояние по-настоящему инертно, а не просто тихо: деп
  `settleEventAdmission` не подключается вовсе (не «подключается и сразу
  возвращается»), так что ни одна регистрация не может попасть в очередь,
  которую никто не смотрит; и **каждый админский маршрут отвечает 404** — то
  есть поверхность API не меняется до флипа. Это же и способ проверить деплой
  (команда ниже).
- **Флип флага — это НЕ включение приёма заявок.** После него всё ещё нужно
  создать ивент (`POST /admin/events`), и только ивент с
  `autoApplyOnVerification: true` начнёт собирать заявки автоматически. По
  умолчанию это поле **false**: заявка — явный акт, а тихая положила бы людей
  в очередь, в которую они не вставали.
- **Политика допуска по умолчанию `manual`** (решение фаундера 2026-08-29):
  каждый верифицированный заявитель уходит в `pending_review`, а attractivity
  score — **ключ сортировки в хабе и ничего не гейтит**. Политика `open`
  («билет ничего не стоит, он просто условие») существует и выбирается ОДНИМ
  полем при создании ивента, если ручная очередь окажется лишней работой.
  Схема поддерживает обе; менять код для этого не нужно.
- **Билеты в этой фазе не существуют вовсе.** Ни таблицы, ни платёжного
  payload, ни возвратной рельсы — решение фаундера, что билет бесплатный,
  убрало из Фазы 2 всю интеграцию с Stars. Соответственно `TICKET_*`,
  `PREMIUM_*` и `handlers/payments.ts` этой правкой не тронуты ни строкой.
- **Ивент можно создать только в запущенном рынке** (`SUPPORTED_MARKETS`,
  сегодня один Киев) — маршрут отказывает по той же причине, по которой
  гейтится регистрация: подбор строго внутригородской, так что ивент вне
  запущенного рынка это комната, из которой никого нельзя свести дальше.
- **В проде это нечем исполнить в день деплоя.** Заявки появляются только
  после того, как кто-то пройдёт верификацию при живом флаге и настроенном
  ивенте. Проверять на `@gennetytestbot` либо создать ивент и прогнать одну
  верификацию.

Preflight по этому изменению: typecheck бота чист по МОИМ файлам, lint чист по
всем 5 проектам, **полный набор бота 286 файлов / 4496 тестов, 0 failed**
(база до правки — 284/4455, то есть плюс ровно два моих файла и 41 тест;
ничего постороннего не задето). Оба несущих гварда балансировщика подтверждены
**красными** по отдельности: снятый пол `RATIO_GATE_MIN_COHORT` и снятая
корректирующая ветка роняют по одному тесту каждая.

**⚠️ `pnpm --filter @gennety/bot typecheck` красный на девяти `TS2540` в
`apps/bot/src/handlers/menu/menu.test.ts`** — это **предсуществующий** баг
чужого коммита `e021efc`, уже зафиксированный в блоке ad-spend от 2026-08-29.
Ни один мой файл в выводе не появляется; бот исполняется через `tsx`, а не из
вывода `tsc`, так что рестарт это не блокирует. Не трогать эти строки в рамках
этого деплоя.

Проверка после деплоя — при выключенном флаге правильный ответ 404, и он же
доказывает, что роутер смонтирован:

```sh
KEY=$(ssh root@167.172.178.229 "sed -n 's/^ADMIN_API_KEY=//p' /opt/gennety/.env | tail -1 | tr -d '\"'")
curl -s -o /dev/null -w '%{http_code}\n' -H "Authorization: Bearer $KEY" \
  https://api-admin.gennety.com/admin/events
# 404 = смонтирован и корректно инертен. 200 = флаг включён раньше времени.
curl -s -o /dev/null -w '%{http_code}\n' https://api-admin.gennety.com/admin/events
# 401 — общий Bearer-гейт стоит ПЕРЕД роутером, как у всех админских путей.
psql "$DATABASE_URL" -c "select count(*) from events; select count(*) from waitlist_applications;"
# Обе таблицы существуют и пусты. «relation does not exist» = db:push не прошёл.
```

**Demo Mode Impact Check:** ветки в `demo/decide.ts` не требуется и
`pnpm demo:deploy` для этой правки не нужен. Ивентов в демо-базе нет, флаг там
не выставлен, а единственный автоматический триггер — ветка `verified`
пайплайна верификации, которую демо проходит со стабом
(`demo/verification.ts`): деп не подключён, так что путь недостижим. Это гейт
без платного шага и без двусторонних переговоров, то есть ни один из трёх
вопросов DEMO_MODE.md здесь не срабатывает. Когда появится пользовательская
поверхность (Фаза 2), демо получит свой ответ вместе с ней.

**iOS:** `/v1/*` и `openapi/gennety-v1.yaml` не тронуты, задачи в
`Gennety-iOS/IMPLEMENTATION_PLAN.md` не заводятся — в этой фазе нет
клиентской поверхности вовсе.

**Rollback:** откатить код и перезапустить. Таблицы можно оставить — старый
код их не читает, а флага в `.env` и так нет. Уже проставленные тиры пережить
откат безвредно: их читает только хаб, который вместе с кодом исчезает.

---

**Deployed 2026-08-29 (was PENDING) — пять метрик поверх ad-spend + Hermes читает их напрямую
(AD_SPEND_TRACKING_DESIGN.md, HERMES_AGENT_PROMPT.md, DECISIONS.md).** **Нет
изменения схемы Prisma, нет новых env, нет флагов, нет изменения Mini App** —
только бот, так что полный деплой кода несёт это целиком. Ничего давить в
`db:push` не нужно: все пять метрик выводятся из уже лежащих в Postgres таблиц
(`User`, `Match`, кошельки) через уже существующие загрузчики — это проще
предыдущего ad-spend-релиза, которому была нужна миграция.

Пять метрик, все — расширение `computeAcquisitionCost()`
(`admin/utils/ad-spend.ts`), а не параллельный модуль: окупаемость на канал
(`ltvCac`/`roas`), связка канал×воронка (`completedOnboarding`/`matched`),
связка канал×пол (`genderKnown`), CAC во времени (`byEntry` — построчно на
каждую запись `ad_spend`, отсортировано по `periodStart`) и микс выручки по
каналу (`revenueByKind`, zero-filled по `PURCHASE_KINDS`). Новый эндпоинт —
`GET /admin/analytics/acquisition-cost`, кэш 15 мин через тот же `getOrCompute`,
что уже несёт `/admin/analytics/monetization`.

**Шесть вещей, которые стоит знать до рестарта:**

- **`matched` — по той же выборке, что уже использует `growth.ts`, дословно.**
  `prisma.match.findMany({select:{userAId:true,userBId:true}})`, без фильтра по
  тестовым на уровне строк — фильтрация тестовых идёт по пользователю через
  `classifyAllUsers()`, как и везде. Скопировано намеренно один-в-один, чтобы
  «matched» не имело двух конкурирующих определений в проекте.
- **`payers` в `computeAcquisitionCost()` расширен по ТИПУ, а не по загрузке.**
  `/admin/dashboard` уже передавал полный `Map<string, PayerIndexEntry>` (с
  `.byKind`), просто функция принимала урезанный `Pick<..., "firstPaidAt" |
  "usdCents">`. Значит `revenueByKind` не стоит нового похода в базу — только
  расширение сигнатуры типа.
- **`ltvCac`/`roas` — те же формулы, что уже стояли в блендованных полях,
  просто на уровне канала**, плюс `daysSinceFirstAttributableSpend` как явный
  сигнал зрелости: слишком молодой канал не должен читаться как «не окупается».
  Никакой проекции даты окупаемости — данные это агрегированные lifetime-суммы
  по плательщику, а не таймсерия покупок, и подгонка кривой была бы ложной
  точностью, которую данные не выдерживают.
- **`/admin/dashboard.derived.adSpendByChannel` теперь несёт те же расширенные
  поля тоже** — он вызывает ту же функцию, просто без `matched` (см.
  комментарий на месте: `matched` требует отдельного полного скана `Match`,
  который живой некэшируемый дашборд платить не обязан, а новый закэшированный
  эндпоинт и так уже платит за один лишний скан на пересчёт).
- **Дашборд-репозиторий (`~/Desktop/gennety-admin-dashboard`) НЕ трогается.**
  `AdSpendPage.tsx` сегодня не читает `derived.adSpendByChannel` вовсе — это
  осознанно оставлено вне объёма: задача про то, что читает Hermes, а не про
  новые графики для человека.
- **`HERMES_AGENT_PROMPT.md` переписан заново**, но это чисто документный
  артефакт — Hermes читает его при своём следующем запуске, никакого действия
  на сервере это не требует. Карта эндпоинтов, секция Core Metrics и таблица
  null≠0% приведены в соответствие с тем, что реально отдаёт API.

Preflight по этому изменению: typecheck чист по всем 5 воркспейсам (кроме
**предсуществующего**, никак не связанного бага — см. ниже), lint чист.
**Полный набор 348 файлов / 5290 тестов, 0 failed** (бот 284/4455, shared
18/333, webapp 46/502) — совпадает с последним известным зелёным прогоном
байт-в-байт, то есть правка ничего не задела помимо своих файлов. Три файла,
специфичных для задачи: `ad-spend.test.ts` (утилиты) — 31 тест, `ad-spend.test.ts`
(маршрут) — 23 теста, `ops.test.ts` — 26 тестов, суммарно 80/80 при точечном
прогоне.

**⚠️ `pnpm build` красный из-за `apps/bot/src/handlers/menu/menu.test.ts` — это
чужой, предсуществующий баг, а не регресс этой правки.** Девять `TS2540`
(«Cannot assign to … because it is a read-only property», строки
372/373/374/378/391/403/405/412/417) принадлежат коммиту параллельной сессии
`e021efc` и не задеты ни одним файлом этой задачи — проверено `git status`
перед стартом (мои файлы: `HERMES_AGENT_PROMPT.md`,
`apps/bot/src/admin/{routes,utils}/ad-spend.{ts,test.ts}`,
`apps/bot/src/admin/routes/ops.{ts,test.ts}` — ни одного пересечения). Тот же
класс проблемы уже фиксировался в блоке про account-health 2026-08-07. Не
трогать эти строки в рамках этого деплоя — не входит в объём.

Проверка после деплоя:

```sh
KEY=$(ssh root@167.172.178.229 "sed -n 's/^ADMIN_API_KEY=//p' /opt/gennety/.env | tail -1 | tr -d '\"'")
curl -s -o /dev/null -w '%{http_code}\n' https://api-admin.gennety.com/admin/analytics/acquisition-cost
# 401 без ключа = смонтирован.
curl -sD- -H "Authorization: Bearer $KEY" \
  'https://api-admin.gennety.com/admin/analytics/acquisition-cost' | head -c 600
# 200; заголовки x-data-generated-at / x-data-cache: miss на первом вызове.
curl -s -H "Authorization: Bearer $KEY" \
  'https://api-admin.gennety.com/admin/analytics/acquisition-cost' \
  | python3 -c "import json,sys; d=json.load(sys.stdin); print('byChannel' in d, 'byEntry' in d, len(d.get('byChannel',[])))"
# byChannel и byEntry присутствуют; byChannel пуст, если ad_spend пуста —
# это тот же ответ, что и в блоке выше про пустую таблицу (null, не 0).
curl -sD- -H "Authorization: Bearer $KEY" \
  'https://api-admin.gennety.com/admin/analytics/acquisition-cost?fresh=1' | grep -i x-data-cache
# x-data-cache: miss — байпас кэша сработал.
```

**Проверено после деплоя (замерено, а не выведено):** прод поднят с
изолированного `git worktree`, все три шага (rsync → build → `db:push`)
прошли чисто. Схема — **ноль DROP**, `db:drift-check` вернул `OK` до рестарта.
Рестарт 0 → 1 (без петли), `Bot @gennetybot started`, все 20 кронов
зарегистрированы. `/v1/ping` жив, `/admin/analytics/acquisition-cost` без
ключа → 401, с ключом → 200 с `byChannel`/`byEntry` в ответе (оба пустые —
`ad_spend` пока не содержит строк, это правильный «нет данных», а не баг),
`x-data-cache: miss` на обоих вызовах, включая `?fresh=1`. `/admin/ad-spend/
channels` читает реальные `referralSource` прода
(`organic`/`promo:DATE_WITH`/`unattributed`). Демо (`gennety-demo`) не
затронут — рестарт коснулся только `gennety-bot`.

Сквозная — этот эндпоинт создан ради Hermes, а не для человека: настоящая
проверка — его собственный следующий еженедельный прогон, где он реально
дёргает `/admin/analytics/acquisition-cost` и цитирует `byChannel`/`byEntry` в
дайджесте, а не только `/admin/ad-spend`.

**Rollback:** откатить код и перезапустить. Откатывать больше нечего — ни
схемы, ни env, ни флага. `HERMES_AGENT_PROMPT.md` — файл, а не рантайм-код;
откат кода не требует отдельного отката промпта, но стоит откатить и его, чтобы
описание API снова совпадало с тем, что реально отдаёт сервер.

---

**Deployed 2026-08-29 (was PENDING) — трекинг расходов на привлечение: канал × категория, ручной ввод +
живой CAC/LTV:CAC/ROAS (AD_SPEND_TRACKING_DESIGN.md, ARCHITECTURE.md →
`ad_spend` + Admin API, DECISIONS.md 2026-08-29).** **Нет нового флага** — но
нужен **аддитивный `db:push` ДО рестарта**, две новые опциональные env, и
**редеплой дашборда** (отдельный репозиторий, `~/Desktop/gennety-admin-
dashboard`, auto-deploy на Vercel по пушу — уже запушено коммитом `d9488cc`, так
что к моменту серверного деплоя дашборд может уже быть живым; проверить, а не
предполагать).

Одна новая таблица, `ad_spend`, читается на КАЖДОМ открытии `/admin/dashboard`
(её `computeAcquisitionCost()` больше не может молча вернуть нули — она реально
дёргает `prisma.adSpend.findMany`), так что база без неё бросит `P2022` на
первом же открытии дашборда — тот самый крэш только одного эндпоинта, а не
всего процесса (роут ловит исключение и отвечает 500, не роняя бот), но это всё
равно живая поломка живого экрана. Проверить, что план аддитивный (ожидается
один `CREATE TABLE ad_spend`, два индекса, **ноль DROP**):

```sh
export DATABASE_URL="$(sed -n 's/^DATABASE_URL=//p' .env | tail -1 | tr -d '"')"
pnpm --filter @gennety/db exec prisma migrate diff \
  --from-schema-datasource prisma/schema.prisma \
  --to-schema-datamodel prisma/schema.prisma --script
pnpm --filter @gennety/db db:push
pnpm db:drift-check   # 0 до pm2 restart
```

**Шесть вещей, которые стоит знать до рестарта:**

- **⚠️ Еженедельное напоминание фаундеру уезжает ЖИВЫМ, а не дремлющим.**
  `FOUNDER_NOTIFY_ENABLED=true` в проде с 2026-07-16, а у этого крона нет своего
  флага — он читает ровно тот же (`index.ts`: «a reminder to log spend into a
  feed that is itself off has nothing to deliver»). Значит первый же
  `AD_SPEND_REMINDER_CRON_SCHEDULE` тик (дефолт `0 9 * * 1`, понедельник 09:00
  Kyiv) реально пошлёт сообщение в личку фаундеру — не дожидаться отдельного
  флипа. Сообщение называет только что закрывшуюся неделю (`Date.now() − 7d`) и
  ссылку на `ADMIN_DASHBOARD_URL` — если её не выставить, там просто вежливая
  строка «укажи адрес дашборда», ничего не сломается.
- **`ADMIN_DASHBOARD_URL` — новая переменная, отдельная от
  `ADMIN_DASHBOARD_ORIGIN`.** Первая — обычный URL для ссылки в сообщении
  (`https://admin.gennety.com`, без слэша на конце — код сам его срезает), вторая
  — CORS-список источников. Не путать и не пытаться заменить одну другой.
- **CORS `methods` в `admin/server.ts` получил `DELETE`, и это первый раз, когда
  этот метод реально понадобился с браузера.** Без него `DELETE
  /admin/ad-spend/:id` из дашборда падал бы на preflight ещё до того, как
  запрос дошёл до роута — молча, кнопка «Delete» в таблице просто не сработала
  бы. Проверять на живом дашборде, а не только curl'ом (preflight — это
  браузерное поведение, не серверное).
- **Схемы нет ни в `/v1/*`, ни в OpenAPI — это чисто админская фича.** Ни одного
  клиентского (Telegram/iOS) контракта не тронуто.
- **`/admin/dashboard` перестаёт отдавать `null` в четырёх полях, и это будет
  выглядеть как регресс, если не знать причину.** До этого деплоя
  `cacPerPayingUsdCents`/`cacPerActiveUsdCents`/`ltvCac`/`roas` были жёстко
  зашитыми `null` — теперь они реально считаются из `ad_spend` +
  `loadPayerIndex()`. **Пустая таблица `ad_spend` по-прежнему даёт `null`, а не
  `0`** (`divCents()`: «no data ≠ acquired for free») — сразу после деплоя, пока
  никто не залогировал ни одной траты, это ожидаемое состояние, а не баг.
- **`GET /admin/ad-spend` без пагинации — намеренно.** Объём маленький (вносится
  примерно раз в неделю вручную), так что список не растёт быстро; если это
  когда-нибудь перестанет быть верно, паджинация — отдельная задача, не часть
  этого деплоя.

Preflight по этому изменению: typecheck чист по всем 5 воркспейсам (`db`,
`shared`, `video`, `webapp`, `bot`), **`pnpm build` чист по всем пяти**, полный
монорепный `pnpm test` зелёный — **бот 4430 тестов / 284 файла, shared 333 / 18,
webapp 502 / 46**, суммарно **5265 тестов, 0 failed**. Три файла, специфичных
для фичи (`ad-spend.test.ts` 17 + маршрут `ad-spend.test.ts` 16 + `ops.test.ts`
26 = 59 тестов), плюс один живой гвард, найденный именно полным прогоном, а не
точечным: `user-health.test.ts` бил в тот же `/admin/dashboard`, что и `ops.ts`,
но его собственный мок Prisma не знал про `adSpend.findMany` — падал `500`
вместо `200`. Починено добавлением мока (`485c76a`), не изменением
продакшен-кода.

Проверка после деплоя — счастливый путь молчит, поэтому по состоянию и одному
живому раунд-трипу:

```sh
KEY=$(ssh root@167.172.178.229 "sed -n 's/^ADMIN_API_KEY=//p' /opt/gennety/.env | tail -1 | tr -d '\"'")
curl -s -H "Authorization: Bearer $KEY" https://api-admin.gennety.com/admin/ad-spend | head -c 200
# {"data":[]} сразу после деплоя — таблица пуста, это ожидаемо.
curl -s -H "Authorization: Bearer $KEY" https://api-admin.gennety.com/admin/ad-spend/channels | head -c 300
# список normalizeChannel-значений реальных пользователей + "unattributed".
curl -s -H "Authorization: Bearer $KEY" https://api-admin.gennety.com/admin/dashboard \
  | python3 -c "import json,sys; d=json.load(sys.stdin)['derived']; print({k:d[k] for k in ('cacPerPayingUsdCents','ltvCac','roas','totalMarketingSpendUsdCents')})"
# все null, пока ad_spend пуста — это и есть проверка «null, не 0».
pm2 logs gennety-bot --lines 40 --nostream | grep 'Ad-spend reminder scheduled'
# строка при старте = крон зарегистрирован (FOUNDER_NOTIFY_ENABLED уже true).
```

Сквозная — на живом дашборде: открыть вкладку **Ad Spend**, ввести одну строку
(канал + категория + диапазон + сумма), убедиться что она появилась в таблице и
что `/admin/ad-spend` её отдаёт; повторно отправить те же канал+категория+
диапазон и убедиться, что строка ОБНОВИЛАСЬ, а не задвоилась (`@@unique`); для
`content_production`/`agency` убедиться, что канал молча принудительно
`unattributed`, а не то, что ввёл пользователь.

**Rollback:** откатить код, перезапустить. Таблицу можно оставить — старый код
её не читает. Чтобы остановить только напоминание, не откатывая код,
`FOUNDER_NOTIFY_ENABLED=false` останавливает весь фаундер-фид (шире, чем нужно)
либо `AD_SPEND_REMINDER_CRON_SCHEDULE` в далёкое будущее (`0 0 31 2 *`) —
последнее точечно отключает только эту фичу.

**⚠️ Деплой унёс с собой куда больше, чем эту фичу — и это стоит записать
честно.** До этого рестарта прод не запускал `ad-spend.ts` вообще (файла не
было на диске), и то же самое оказалось верно для целого хвоста уже
закоммиченных, но никогда не выкаченных фич — Prime Time
(`matches.prime_time_*`, `prime_time_purchases`), Living Canvas / Scratch Map
(`profiles.relationship_intents`/`reliability_score`, `user_scratch_maps`,
`date_bump_sessions`, `match_score_logs.score_intent`), Voice Prompts
(`voice_prompts`), блокировка пользователя (`user_blocks`), напоминания об
истечении Premium (`users.premium_reminder_*`) и новая таблица активности
(`user_activity_days`, `users_premium_until_idx`). `prisma migrate diff` по
живому `DATABASE_URL` прода дал план из ОДНИХ `ADD COLUMN`/`CREATE TABLE`/
`CREATE INDEX`/внешних ключей — **ноль `DROP`** — что и было условием,
позволившим протолкнуть всё одним `db:push`, а не пытаться выковыривать
`ad_spend` вручную из общего диффа. Флаги всех перечисленных фич остаются в
том состоянии, в котором были в `.env` до этого деплоя — сама СХЕМА теперь
синхронна с `main`, но включение каждой фичи — отдельное решение, не принятое
этим деплоем.

**Проверено после деплоя (замерено):** worktree на `git worktree add`,
изолированный от параллельной сессии. rsync dry-run прочитан построчно — все
удаления безвредны (переименования `photo-stage-panel→reply-panel`,
`aether-*→chat-*`, гитигнорнутые артефакты `apps/video/build`, устаревший
набор портретов Type Radar v1). `pnpm install`/`db:generate`/`pnpm build`
прошли (webapp Vite-сборка чистая; `apps/bot`'s `tsc --noEmit` красный
ТОЛЬКО на девяти предсуществующих `TS2540` в `menu.test.ts` — не в объёме
этого деплоя, бот исполняется через `tsx`, а не из `tsc`-вывода, так что это
не блокирует рестарт). `.env` забэкаплен
(`.env.bak.20260829-113303`), `db:push` — «in sync», `db:drift-check` → `OK`
до рестарта. `pm2 restart` — рестарт-каунт 0 → 1 без петли, лог после
`Bot @gennetybot started` содержит **20 кронов**, включая впервые появившиеся
`Ad-spend reminder`, `Premium expiry reminder`, `Rematch refund retry`,
`Venue-change refund retry`, `Activity rollup` — все эти строки были
единственным доказательством того, что соответствующий бэклог реально ожил.
Ошибок с нового PID нет (в error-логе — только события ДО рестарта: 403
`bot was blocked by the user`, протухший `placeId` у деактивированной
площадки). `gennety-demo` не тронут.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — Type Radar v2: дека архетипов вместо пяти признаков (PRODUCT_SPEC
§Type Radar, TYPE_RADAR_PRODUCT_SPEC.md → Dataset, DECISIONS.md).** **Нет
изменения схемы Prisma, нет новых env, нет флипа флагов** — но это половина
клиента, поэтому: Deploy Full Server Code → `pnpm db:drift-check` →
`pm2 restart` → `./scripts/deploy-webapp.sh` → `pnpm demo:deploy`.

**Порядок «сервер первым» здесь выбран замером, а не по привычке.** Обе стороны
меняются, и окно рассинхрона существует при любом порядке — но оно НЕ
симметрично. Новый сервер перестаёт слать чип `figure`, и старый бандл его
просто не отрисует; обратный порядок даёт новый бандл, получающий `figure` от
старого сервера, а `App.tsx` подставляет `?? c.id`, то есть на экране появится
кнопка с подписью «figure» латиницей. По ассетам порядок безразличен: id
карточек сменились (`f01..m12` → `fp1..ma3`), так что в промежутке между двумя
деплоями сервер и статика расходятся в любую сторону и карточки приезжают
пустыми. Деградация мягкая по построению — `preloadOne` резолвится и на
`onerror`, так что дека не зависает, — но **две половины нельзя разносить на
разные дни.**

**⚠️ Это ЖИВОЕ изменение живого множителя.** `TYPE_RADAR_ENABLED=true` и
`TYPE_PREF_FLOOR=0.7` стоят в проде с 2026-07-25, то есть `V_type` реально
переранжирует. Пять вещей, которые стоит знать до рестарта:

- **`V_type` уйдёт в нейтраль для существующей базы, и это правильный
  результат.** Смена id и пространства признаков делает старые
  `Profile.typePrefTags` и `Profile.appearanceTags` невстречающимися: вектор
  держит ключи (`build`, `style`), которыми больше не тегируют, а старые теги
  кандидата держат значения, на которых никто не учился, так что
  `typeOverlapCount` = 0 и множитель возвращает **ровно 1.0**. Мигрировать
  нечего — обе стороны деградируют в нейтраль сами. Радар прошли три аккаунта,
  один из которых лайкнул все 12 карточек (информации ноль).
- **Следствие: фича начинает работать только между НОВЫМИ пользователями.**
  Кандидат перетегируется в пайплайне верификации, то есть у существующего
  аккаунта — только при следующей правке фотографий. Если это когда-нибудь
  станет мешать, лечится разовым скриптом перетегирования по верифицированным;
  сейчас при текущем объёме прода это не окупается.
- **Ассеты тяжелеют: 2019 КБ на набор против 1519 у v1 (+33%)**, при 900 px
  ширины и q78. Это шаг онбординга, чей отвал измеряется
  (`GET /admin/analytics/onboarding-funnel`), и дека предзагружает 12 картинок,
  так что число выбрано замером, а не на глаз: 1050/q82 давал 2849 КБ (+88%) за
  лишние 17% линейного разрешения, 750 повторял бы v1 и его заметную мягкость на
  экране DPR 3. Смотреть на отвал на шаге радара после выката.
- **Старые 24 файла `f01..m12.jpg` удалены из `apps/webapp/public/radar/a/`**, а
  `deploy-webapp.sh` синкает с `--delete`, так что откат бандла обязан идти с
  чекаута, где они есть, — вернуть один сервер недостаточно.
- **Демо наследует бандл из того же исходника**, ветки в `demo/decide.ts` не
  нужно: радар — обычный шаг онбординга, без гейта, платного шага и переговоров.

Preflight по этому изменению: typecheck чист по трём проектам, lint чист,
**5204 теста** (бот 4369 / вебапп 502 / shared 333), 0 failed. Пять новых
инвариантов деки в `type-radar.test.ts` (имя карточки совпадает с её архетипом;
ни один архетип не держит постоянного значения по вторичной оси; ровно одна
тату-карточка на архетип; каждое значение снято минимум в двух локациях; хотя бы
одна локация общая между архетипами) плюс тест на то, что архетип перевешивает
одиночный вторичный тег, и два на валидацию архетипа у классификатора кандидата.

Проверка после деплоя — дека транзиентна и на счастливом пути ничего не
логирует, поэтому по ассетам и глазами:

```sh
./scripts/deploy-webapp.sh && pnpm demo:deploy
for id in fp1 ma3 fa2 mp1; do
  curl -s -o /dev/null -w "$id %{http_code} %{content_type} %{size_download}\n" \
    "https://dating-calendar.gennety.com/radar/a/$id.jpg"
done
# 200 image/jpeg и НЕнулевой размер. text/html = файла нет, это подстановка SPA
# (Caddy отдаёт index.html на любой ненайденный путь — см. блок 2026-08-23).
curl -s -o /dev/null -w '%{http_code}\n' https://dating-calendar.gennety.com/radar/a/f01.jpg
# тоже text/html — старые id удалены, и это ожидаемо.
```

Сквозная — на `@gennetytestbot` (нужен HTTPS-туннель и `WEBAPP_URL` на него) или
в демо: пройти онбординг до шага «выбери свой типаж» и убедиться, что приезжают
новые кадры, что чипа «Фигура» больше нет, а «Стиль» на месте.

**Rollback:** откатить код, перезапустить и **передеплоить Mini App с того же
чекаута** (иначе на статике останутся новые ассеты, а сервер будет слать старые
id). Схемы, env и флага откатывать нечего. Уже записанные векторы обеих версий
взаимно нейтральны, так что откат никого не ломает в обратную сторону.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — DAU/MAU (ARCHITECTURE.md → `user_activity_days`, DECISIONS.md
2026-08-27).** **Нет новых обязательных env, нет флагов, нет изменения Mini App**
(`apps/webapp` не тронут) — но нужен **аддитивный `db:push` ДО рестарта**, так
что порядок: Deploy Full Server Code → `db:push` → `pnpm db:drift-check` →
`pm2 restart` → **backfill** (см. ниже).

Новая таблица `user_activity_days` **пишется на каждом входящем апдейте** (хук
в `recordChatEvent`) и читается ночным кроном, поэтому база без неё роняет
запись в `catch` при каждом сообщении и ломает крон — сначала схема, потом
рестарт. План проверен `migrate diff` — **ноль DROP**:

```sh
export DATABASE_URL="$(sed -n 's/^DATABASE_URL=//p' .env | tail -1 | tr -d '"')"
pnpm --filter @gennety/db exec prisma migrate diff \
  --from-schema-datasource prisma/schema.prisma \
  --to-schema-datamodel prisma/schema.prisma --script
pnpm --filter @gennety/db db:push
pnpm db:drift-check   # 0 до pm2 restart
```

**⚠️ Этот `db:push` вынесет и чужие незадеплоенные фичи.** На момент написания
план несёт также `prime_time_purchases`, `matches.prime_time_*`,
`profiles.relationship_intents` / `reliability_score`, `users.premium_reminder_*`
/ `scratch_map_opt_in` и `user_scratch_maps` — всё из PENDING-блоков ниже. Всё
аддитивно (проверено: 0 DROP на весь план), но знать об этом надо до запуска.

**Backfill — не опциональный шаг, и его окно ограничено физически.** Метрика
стартует пустой, а `chat_events` живёт 30 дней, так что либо историю
восстанавливают сейчас, либо она не существует. Без него первое чтение MAU —
30-дневное окно с одним днём данных, то есть число, выглядящее как коллапс:

```sh
pnpm activity:backfill          # dry run: сколько строк и за какие дни
pnpm activity:backfill:apply    # записать
```

Идемпотентно (тот же ключ `(день, человек, платформа)`), так что повтор ничего
не задваивает.

**Шесть вещей, которые стоит знать до рестарта:**

- **Появляется запись в БД на каждого активного пользователя раз в день**, не на
  каждое сообщение: дедуп живёт в памяти процесса (`services/activity.ts`), а
  первичный ключ — гарантия. После рестарта первое сообщение каждого человека
  снова пишет — это ожидаемо и стоит один upsert.
- **Исходящие сообщения не считаются активностью**, и это тест, а не
  договорённость. Если DAU вдруг окажется равен уведомляемой базе — сломали
  именно это.
- **Появляется новый крон `activity-rollup`, в UTC, а не в Kyiv** (`20 0 * * *`).
  Единственный UTC-крон в системе, намеренно: он закрывает UTC-день. Логирует
  ТОЛЬКО когда что-то починил, поэтому тихая ночь — здоровое состояние, а строка
  `repaired=` означает, что живая запись теряет данные.
- **Тестовые аккаунты исключаются на чтении по `ADMIN_TEST_TELEGRAM_IDS`** — той
  же переменной, что уже читает `user-health`. В проде она выставлена, так что
  фаундерский аккаунт из DAU выпадет; синтетические профили (`syntheticAt`)
  тоже. Расхождение с ручным `count(*)` объясняется полем `excludedTestUsers` в
  каждом ответе.
- **`ACTIVITY_ROLLUP_CRON_SCHEDULE`** — единственная новая (опциональная) env.
  Не выставлять: дефолт и есть нужное значение.
- **Дашборд не сломается** — форма существующих ответов не тронута, эндпоинты
  новые. Чтобы отрисовать метрику, дашборд нужно передеплоить отдельно
  (отдельный репозиторий); API работает и без этого.

Preflight: typecheck чист по 5 проектам, lint чист, **бот 4368 тестов**
(+46 новых), 0 failed. Шесть несущих гвардов подтверждены **красными** по
отдельности: счёт исходящих как активности, снятый дедуп-кэш, off-by-one в
окне (7 дней → 8), снятое исключение тестовых, DAU по умолчанию на сегодня, и
reconcile, читающий исходящие.

Проверено на живом Postgres (dev), а не только на моках: три записи (14:00,
затем 09:00, затем 21:00) дают ОДНУ строку с `first_seen_at = 09:00` и
`last_seen_at = 21:00` — то есть `LEAST`/`GREATEST` в `ON CONFLICT` работают и
reconcile не откатывает живую отметку; человек, активный три дня, даёт MAU = 1.

Проверка после деплоя:

```sh
psql "$DATABASE_URL" -c "select count(*), min(activity_date), max(activity_date) from user_activity_days;"
# После backfill — непустая таблица с окном примерно в 30 дней.
KEY=$(ssh root@167.172.178.229 "sed -n 's/^ADMIN_API_KEY=//p' /opt/gennety/.env | tail -1 | tr -d '\"'")
curl -s -H "Authorization: Bearer $KEY" 'https://api-admin.gennety.com/admin/analytics/dau' | head -c 400
curl -s -H "Authorization: Bearer $KEY" 'https://api-admin.gennety.com/admin/analytics/mau' | head -c 400
pm2 logs gennety-bot --lines 40 --nostream | grep 'Activity rollup scheduled'
```

Через сутки строка `[activity-rollup] repaired=N` обязана отсутствовать: она
означает, что живая отметка теряет записи, и смотреть тогда надо на
`[activity] mark failed` выше по логу.

**Rollback:** откатить код и перезапустить. Таблицу можно оставить — старый код
её не читает; крон исчезает вместе с кодом. Чтобы остановить только reconcile,
не откатывая код, поставить `ACTIVITY_ROLLUP_CRON_SCHEDULE` в далёкое будущее
(например `0 0 31 2 *`).

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — тумблер Scratch Map, лимит канвы, покрытие возвратов реметча, плюс
правка приватности (DECISIONS.md 2026-08-27, позже).** **Нет изменения схемы
Prisma, нет новых env, нет флагов** — но правки есть и в `apps/webapp`, и в
`packages/shared`, поэтому полный набор: Deploy Full Server Code →
`pnpm db:drift-check` → `pm2 restart` → `./scripts/deploy-webapp.sh` →
`pnpm demo:deploy`.

**Пропустить `deploy-webapp.sh` нельзя** — тумблер целиком в бандле, а без него
приезжает сервер с лимитером и без единой поверхности, которая его вызывает.

**Шесть вещей, которые стоит знать до рестарта:**

- **Фича становится ДОСТИЖИМОЙ, а не включённой.** `User.scratchMapOptIn` по
  умолчанию false и миграции нет, так что после деплоя не собирается ничего,
  пока человек сам не нажмёт. Тумблер показывается **только** в состоянии
  `IDLE_EXPLORING` — то есть человеку без живого матча, а не посреди свидания.
- **`LEGAL_DOCS_VERSION` поднят `2026-08-01` → `2026-08-27`.** Колонку
  `users.policy_version` никто не читает (проверено: два писателя, ноль
  читателей), так что новые согласия просто штампуются новой строкой, а
  существующие аккаунты не переспрашиваются и ничего не теряют.
- **Полис в `legal/` этим деплоем НЕ публикуется.** Это черновики; живой текст
  живёт на сайте (`~/Desktop/Gennety dating website`,
  `src/app/privacy/page.tsx`) и переносится туда вручную. То есть после этого
  деплоя код и черновик согласованы, а **опубликованный** полис — ещё нет:
  перенос §4/§11/§16 это отдельный ход на сайте.
- **Появляется новый лимит: 90 запросов/мин на ПОЛЬЗОВАТЕЛЯ** на четырёх
  маршрутах канвы. Радар штатно пингуется раз в 5 с на сторону (12/мин), бамп
  и состояние реже, так что запас семикратный; 429 оттуда означает клиент в
  цикле, а не живого человека.
- **Тяжёлый тест вебаппа ускорен 10.3 с → 2.19 с** (`mascot-welcome.test.ts`).
  На прод это не влияет вовсе — но если preflight раньше падал именно там,
  теперь не должен: два полных прогона подряд зелёные.
- **В проде это почти нечем исполнить.** Канва не в меню (решение фазы 5), так
  что тумблер достижим только прямой ссылкой
  (`https://dating-calendar.gennety.com/canvas.html?lang=ru&theme=dark`) —
  ею и проверять, либо в демо.

Preflight: typecheck чист по 5 проектам, lint чист, **5152 теста** (бот 4322 /
webapp 502 / shared 328), 0 failed, два полных прогона подряд. Четыре несущих
гварда подтверждены **красными** по отдельности: `putScratchOptIn` не
вызывается (3 из 6), сломанная геометрия рук (3 из 56, 224 мс), очередь
возвратов реметча (7 из 11), и head-of-line на его же свипе.

Проверка после деплоя — счастливый путь молчит, поэтому по состоянию:

```sh
psql "$DATABASE_URL" -c "select scratch_map_opt_in, count(*) from users group by 1;"
# Все false сразу после деплоя. true появляется только по тапу человека.
psql "$DATABASE_URL" -c "select count(*) from user_scratch_maps;"
# 0, и растёт только у тех, кто включил.
curl -s -o /dev/null -w '%{http_code}\n' https://dating-api.gennety.com/v1/date/state
# 401 = смонтирован. 429 подряд = лимитер сработал не на том ключе.
```

Сквозная — в демо: открыть `canvas.html`, включить тумблер, подвигаться по
карте и убедиться, что процент растёт; затем выключить — запись обязана
прекратиться, а уже открытые тайлы остаться.

**Rollback:** откатить код, перезапустить, передеплоить Mini App и демо.
Откатывать больше нечего — ни схемы, ни env, ни флага. Уже записанные тайлы и
уже проставленный `policy_version` старый код читает как свои.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — аудит: атомарность бампа, три очереди возвратов, и четыре
молчаливых пути (DECISIONS.md 2026-08-27).** **Нет изменения схемы Prisma, нет
новых env, нет флагов, `/v1/*` не менялся** — но правки есть и в `apps/webapp`,
поэтому: Deploy Full Server Code → `pnpm db:drift-check` → `pm2 restart` →
`./scripts/deploy-webapp.sh` → `pnpm demo:deploy`.

Порядок между половинами не важен — они независимы, ни одна не читает данные
другой. Пропустить `deploy-webapp.sh` нельзя: две из четырёх UX-починок целиком
в бандле.

**Пять вещей, которые стоит знать до рестарта:**

- **Строка лога трёх свипов возвратов меняет форму** — добавился `skipped=N`.
  Он считает получателей, до которых рельса не дотягивается (синтетический
  отрицательный `telegramId`); раньше они не попадали никуда, и тик, не
  сделавший ничего, писал `refunded=0 stillFailing=0`. Сравнение с прошлыми
  днями через границу деплоя — сравнение разных величин.
- **`resolvedAt` теперь штампуется и на НЕУДАЧНОЙ попытке возврата**, на всех
  трёх таблицах покупок. Колонка write-only (ни одного читателя), так что
  админка и леднеры не затронуты — но если кто-то начнёт её читать, она значит
  «когда трогали в последний раз», а не «когда разрешилось».
- **Свипы делают два запроса вместо одного** (по одному на статусный ярус),
  суммарный `take` тот же 50. Нагрузка не растёт; при этом стена вечно падающих
  строк больше не может вытеснить свежую `processing`.
- **`/v1/dates/:id/proximity` шлёт два запроса параллельно вместо
  последовательно.** Отказ (`not-participant`, `wrong-state`, вне окна) теперь
  платит за чтение профиля, которым не пользуется — размен сознательный:
  отказы редки, а счастливый путь это пинг раз в 5 с на сторону.
- **В проде это почти нечем исполнить.** Свиданий за всю историю 0, покупок
  Prime Time / venue-change / Rematch — 0, так что ни бамп, ни радар, ни один
  свип возвратов там ещё не запускались. Проверять на `@gennetytestbot` или в
  демо.

Preflight: typecheck чист по 5 проектам, lint чист, **5135 тестов** (бот 4311 /
shared 328 / webapp 496), 0 failed, `pnpm security:audit` — 0 advisories. Три
несущих гварда подтверждены **красными** по отдельности: массивная
`$transaction` в `verifyBump` (роняет 2 теста, включая предсуществующий),
одиночный `OR`-запрос свипа (роняет 5), и порядок ярусов.

Проверка после деплоя — счастливый путь молчит, поэтому по логам и по состоянию:

```sh
pm2 logs gennety-bot --lines 200 --nostream | grep -E "refund\] scanned="
# Строка теперь несёт skipped=N. stillFailing, растущий при skipped=0 и
# refunded=0, означает стену вечно падающих строк — раньше она была невидима.
psql "$DATABASE_URL" -c "select status, count(*) from prime_time_purchases group by 1;"
psql "$DATABASE_URL" -c "select status, count(*) from venue_change_purchases group by 1;"
# refund_failed, не убывающий неделями = провайдер отказывает по существу,
# а не очередь — теперь это видно, потому что очередь ротируется.
```

Сквозная — в демо: дойти до назначенного свидания, открыть канву
(`canvas.html`), запретить геолокацию и тряхнуть телефон: обязано появиться
объяснение, а не тишина.

**Rollback:** откатить код, перезапустить, передеплоить Mini App и демо.
Откатывать больше нечего — ни схемы, ни env, ни флага. Уже проштампованные
`resolvedAt` старый код просто не читает.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — платная вечерняя полоса календаря (PRODUCT_SPEC §3.6/§3.8,
PRIME_TIME_PRODUCT_SPEC.md, DECISIONS.md).** **Нужен аддитивный `db:push` ДО
рестарта**, и это половина клиента, так что последовательность: Deploy Full
Server Code → `db:push` → `pnpm db:drift-check` → `pm2 restart` →
`./scripts/deploy-webapp.sh` → `pnpm demo:deploy`.

Одна новая таблица (`prime_time_purchases`) плюс две nullable-колонки
(`matches.prime_time_unlocked_at`, `prime_time_paid_by_id`). Колонка читается
на КАЖДОЙ отправке слотов и на каждом открытии календаря, так что база без неё
бросит `P2022` на первом же взаимно принятом матче — тот самый крэш-луп PM2.
Проверить, что план аддитивный (ожидается один `CREATE TABLE`, два
`ADD COLUMN`, **ноль `DROP`**):

```sh
export DATABASE_URL="$(sed -n 's/^DATABASE_URL=//p' .env | tail -1 | tr -d '"')"
pnpm --filter @gennety/db exec prisma migrate diff \
  --from-schema-datasource prisma/schema.prisma \
  --to-schema-datamodel prisma/schema.prisma --script
pnpm --filter @gennety/db db:push
pnpm db:drift-check   # 0 до pm2 restart
```

**Фича уезжает ВЫКЛЮЧЕННОЙ.** `PRIME_TIME_ENABLED` в прод-`.env` **не
добавлять** этим деплоем: пока её нет, `primeTimeFeatureLive()` false,
маршрут инвойса 404, крон возвратов не регистрируется, `primeTime.locked`
приходит false, и календарь ведёт себя ровно как сегодня. Две другие env
(`PRIME_TIME_SLOT_COUNT` 3, `PRIME_TIME_STARS` 50) опциональны и что-то значат
только после флипа.

**Порядок «сервер первым» здесь ЖЁСТКИЙ.** Старый бандл против нового сервера
безвреден: поля он не знает, замок не рисует, а сервер всё равно отказывает в
запертом слоте — то есть худшее, что получит закешированный клиент, это 402 без
объяснения, и то лишь после флипа флага. Обратный порядок ломается: новый бандл
попросит инвойс у сервера, который такого маршрута не знает, и получит 404 на
кнопке, которую только что нарисовал.

**Шесть вещей, которые стоит знать до рестарта:**

- **`PREMIUM_FEATURE_ENABLED` — часть гейта, а не соседняя настройка.**
  `primeTimeFeatureLive()` требует обе: полоса, которую нельзя открыть подпиской,
  оставляет только разовую покупку, а это не тот продукт, который описан в §3.8.
  В проде Premium включён, так что после флипа заработает сразу.
- **Флип меняет поведение ЖИВОГО шага для каждой пары.** Три последних времени
  каждого дня становятся недоступны без подписки или покупки — это не
  косметика, а сужение сетки с 84 ячеек до 66 для непремиум-пары. Смотреть надо
  на долю пар, доходящих до `agreedTime`, а не на логи: отказ тихий по замыслу
  (клиент просто не даёт отметить).
- **Пара, уже отметившая слот из полосы, грандфазерится** — проверкой по
  `availableTimesA/B`, а не миграцией. Включение флага не имеет права
  обесценить отметку, сделанную пока он был выключен.
- **Пара, где ОБЕ стороны на приложении, fail-open**: купить пропуск там нечем
  (Stars — телеграмная рельса), так что полоса им просто открыта. Смешанная пара
  в это состояние не попадает — телеграмная сторона открывает полосу, а
  разблокировка привязана к матчу.
- **Появляется новый ежечасный крон** (`prime-time-refund`), зарегистрированный
  только при включённом флаге. Строка в логе печатается, только когда что-то
  найдено.
- **`purchases.ts` начинает читать пятую таблицу** — `/admin/purchases`,
  `/admin/users` и разрез монетизации получают новый вид `prime_time`. До первой
  покупки это ноль строк и пустая колонка.

Проверка после деплоя — при выключенном флаге правильный ответ 404, и это же
доказывает, что маршрут смонтирован:

```sh
psql "$DATABASE_URL" -c "select count(*) from prime_time_purchases;"
# 0 строк. Ошибка «relation does not exist» = db:push не прошёл.
psql "$DATABASE_URL" -c "select count(*) from matches where prime_time_unlocked_at is not null;"
pm2 logs gennety-bot --lines 40 --nostream | grep -i "prime"
# Пусто: с выключенным флагом крон не регистрируется вовсе.
```

Сквозная — только на `@gennetytestbot` или в демо, потому что в проде до
календаря доходит редкая пара: включить `PRIME_TIME_ENABLED=true` там, довести
пару до взаимного согласия и убедиться, что три последних времени каждого дня
несут плашку с замком, тап открывает шторку, а оплата открывает полосу **обеим**
сторонам. В демо оплата бесплатна by design (DEMO_MODE.md) — Stars-лист там не
появится, и это не дефект.

**Rollback:** удалить `PRIME_TIME_ENABLED` (или `false`) +
`pm2 restart gennety-bot --update-env` — полоса исчезает без правки кода, а уже
открытые матчи остаются открытыми (что и правильно: оплаченный пропуск не
отзывается). Полный откат кода — revert + рестарт + редеплой Mini App и демо;
аддитивная таблица и колонки могут остаться.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — Scratch Map + Campus Radar (PRODUCT_SPEC §6.5/§6.6, DECISIONS.md
2026-08-26).** Rides the SAME `db:push` as the Living Canvas block below — its
two tables and two columns were already in that block's plan, so there is
**no additional schema step**. Half client, so the sequence is unchanged:
Deploy Full Server Code → `db:push` → `pnpm db:drift-check` → `pm2 restart` →
`./scripts/deploy-webapp.sh` → `pnpm demo:deploy`.

**One new env, and it uses the safe default:** `CAMPUS_DROP_ENABLED` (default
`false`). Do **not** set it in this deploy — see below. The other four
(`CAMPUS_DROP_GROWTH_THRESHOLD` 6, `_WINDOW_HOURS` 48, `_COOLDOWN_HOURS` 168,
`_PRE_BATCH_BLACKOUT_HOURS` 6, `_CRON_SCHEDULE` `30 * * * *`) are optional and
only mean anything once the flag is on.

**Six things worth knowing before the restart:**

- **The Scratch Map ships LIVE but collects nothing by default.**
  `scratch_map_opt_in` is false on every existing row, so the three routes
  answer and write nothing until a person turns it on. That is the intended
  first state, not a half-deploy.
- **`POST /v1/scratch/ping` is the first endpoint in the product designed to be
  called repeatedly by an open screen while NOTHING is happening.** It is
  cheap by construction — a ping that uncovers no new tile performs no write at
  all, which is the common case — but it is a new shape of load. Watch it once
  the canvas has users.
- **The Campus Drop is a SECOND entry point into the allocator**, which is why
  it ships off. `runDropBatch` is untouched, and `previewDropBatch` gained an
  optional restriction whose absence reproduces the old call exactly —
  `match-engine-eligibility.test.ts` (the guard that pins the query shape
  byte-for-byte) passes unchanged, which is the evidence rather than the claim.
- **`Match.source` gains the value `campus`.** Plain string column, no
  migration. Weekly-optimizer analytics filter to `source = 'weekly'`, so a
  campus pair is excluded from the scoring A/B for free.
- **A verified Date Bump now also writes a scratch row** for each side that
  opted in. Fire-and-forget with its own try/catch, so it cannot cost the pair
  their verification, their reliability or their bonus ticket.
- **Flipping `CAMPUS_DROP_ENABLED` today would do nothing**, and knowing why
  matters more than the flag: production has **zero** accounts carrying a
  `universityDomain` (every one is on the general/phone track), so every
  campus's cohort is empty. It becomes meaningful at a real campus launch, and
  the first flip should be paired with watching `[campus-radar]` for a tick.

Preflight for this change: typecheck clean across 5 projects, `openapi:lint`
valid (9 warnings — the baseline), **5032 tests** (bot 4264 / shared 318 /
webapp 450), 0 failed. New guards: 9 on the geohash (pinned to a published
reference vector, not to itself), 15 on the scratch service, 11 on its routes,
14 on the campus radar, 10 on the fog.

Post-deploy check — the routes answer 401 unauthenticated, which is also the
proof they are mounted, and nothing should be collected yet:

```sh
curl -s -o /dev/null -w '%{http_code}\n' https://dating-api.gennety.com/v1/scratch
# 401 = mounted. 404 = the router did not come up.
psql "$DATABASE_URL" -c "select count(*) from user_scratch_maps;"
# 0, and it stays 0 until somebody turns the toggle on.
psql "$DATABASE_URL" -c "select count(*) from users where scratch_map_opt_in;"
pm2 logs gennety-bot --lines 40 --nostream | grep 'Campus drop'
# Nothing: the flag is off, so the cron is not registered at all.
```

**Rollback:** revert the code and restart. Nothing else to undo — the schema is
the canvas block's, the flag is already off, and rows already written are the
users' own map (leaving them costs nothing and deleting them is not this
deploy's business).

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — Living Canvas & viral mechanics (PRODUCT_SPEC §6, DECISIONS.md).**
Needs an **additive `db:push` BEFORE the restart**, and it is half client, so
the sequence is: Deploy Full Server Code → `db:push` → `pnpm db:drift-check` →
`pm2 restart` → `./scripts/deploy-webapp.sh` → `pnpm demo:deploy`.

Two new tables (`date_bump_sessions`, `user_scratch_maps`) plus two additive
columns (`profiles.reliability_score`, `users.scratch_map_opt_in`). The tables
are read on **every** `GET /v1/date/state`, which the canvas polls, so a DB
missing them throws `P2022` on the first request after the restart — the PM2
crash-loop this file warns about. Verify additive first (expect two
`CREATE TABLE`, two `ADD COLUMN`, **zero `DROP`**):

```sh
export DATABASE_URL="$(sed -n 's/^DATABASE_URL=//p' .env | tail -1 | tr -d '"')"
pnpm --filter @gennety/db exec prisma migrate diff \
  --from-schema-datasource prisma/schema.prisma \
  --to-schema-datamodel prisma/schema.prisma --script
pnpm --filter @gennety/db db:push
pnpm db:drift-check   # must exit 0 before pm2 restart
```

**Server first, and the order matters.** `GET /v1/date/state` is new, so an
older bundle simply never calls it; the reverse order ships a canvas whose only
data source 404s.

**The Mini App half is a NEW entry (`canvas.html`), so `deploy-webapp.sh` is
not optional for this block** — skipping it leaves the three endpoints live
with nothing calling them. `pnpm demo:deploy` builds its own bundle from the
same source and is needed for the demo to have the page at all.

**Nothing in the bot links to the canvas yet, deliberately** (DECISIONS.md):
there is no menu row, so it is reachable only by direct URL
(`https://dating-calendar.gennety.com/canvas.html?lang=ru&theme=dark`), which
is what a dev or demo check uses. The entry point is a Phase 5 decision, once
the Scratch Map gives the map something to show. **So "the canvas is not in the
menu" is the expected post-deploy state, not a missing step.**

**Things worth knowing before the restart:**

- **Nothing here changes an existing surface.** The state is derived and the
  endpoint is additive, so the bot's own flows, the pinned banner and
  `/v1/matches/current` are byte-identical. What is new is one more read path.
- **`GET /v1/date/state` makes two queries in the worst case** — the live
  statuses, then (only when there are none) a `completed` row that still owes
  feedback. The second is skipped whenever a live match exists, which is the
  common case for anyone the canvas is interesting to.
- **The Scratch Map ships OFF for every existing user.** `scratch_map_opt_in`
  defaults false, and it is deliberately its own column rather than a fold into
  `researchOptIn`: that one governs analytics use of data we already hold,
  while this authorises COLLECTING a new class of it. Same rule as
  `biometricConsentAt` — a consent that authorises new collection is never
  inferred from a broader tick.
- **`reliability_score` is written but not yet read by matching**, on purpose
  (DECISIONS.md). It accumulates first so a weight can be chosen against real
  data; nothing in `V_league` moves in this release.
- **`POST /v1/dates/:matchId/bump` ships live and is unreachable today.** It
  needs a pair inside `agreedTime − 15m … +2h` AND a client that can detect a
  shake. Production has had **0 dates ever**, so nothing exercises it either
  way.
- **The three canvas routes accept a JWT OR Telegram `initData`**
  (`public/canvas-auth.ts`). Worth knowing at restart because it widens who can
  reach them: a valid Mini App signature now resolves to a user by
  `telegramId`, which is one indexed lookup per initData call and none on the
  JWT path. An unknown Telegram id is refused **401**, not 404 — the routes
  behind it deliberately refuse to distinguish "no such user" from "not your
  match".
- **The demo cannot exercise the Bump, and that is structural** (DEMO_MODE.md):
  its `agreedTime` is days out in real time and the visitor's shake would come
  through the public route on the real clock. Verify on `@gennetytestbot` with
  a date staged inside the window — the demo will not show it at all.
- **A verified Bump writes `dateAttended*`, which the T+24h flow reads.** So
  the first real bump also changes what that DM asks (chemistry directly,
  skipping "did you meet?"). Expected, and stated because it is the one place
  this feature reaches an existing flow.
- **`POST /v1/dates/:matchId/proximity` (Date Radar, §6.3) holds its state in
  PROCESS MEMORY and writes nothing** — no table, no column, deliberately (a
  minute-by-minute record of where two people were is the one artefact it must
  not create). Two operational consequences: a `pm2 restart` mid-window clears
  it and the next ping restores it within seconds, and it is single-process
  state like `usage-limiter` / `promo-attribution`, so it would need rethinking
  the day the bot stops running as one PM2 process.
- **The Radar adds request volume during a live date's last 45 minutes** — the
  canvas pings on a client-chosen cadence, two phones. Each ping is two indexed
  reads (`match`, `profile`) and no write. Nothing exercises it today (0 dates
  ever, and the canvas is Phase 2), but it is the first endpoint in the product
  designed to be called repeatedly by an open screen, so watch it once the
  canvas ships.

Post-deploy check — the endpoints answer for a user with no match, which is
also the proof they are mounted:

```sh
# 401 (mounted), never 404 (missing).
curl -s -o /dev/null -w '%{http_code}\n' https://dating-api.gennety.com/v1/date/state
curl -s -o /dev/null -w '%{http_code}\n' -X POST \
  https://dating-api.gennety.com/v1/dates/00000000-0000-4000-8000-000000000000/bump
psql "$DATABASE_URL" -c "select count(*) from date_bump_sessions;"
psql "$DATABASE_URL" -c "select count(*) from user_scratch_maps;"
# Both exist and are empty. "relation does not exist" = db:push did not run.
```

**Rollback:** revert the code and restart. The additive tables/columns can stay
— nothing reads them once the code is gone.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — напоминание рекуррентному подписчику о пополнении баланса звёзд
(PRODUCT_SPEC §3.8, DECISIONS.md).** **Нет изменения схемы Prisma, нет новых env,
нет флага, нет изменения Mini App** (`apps/webapp` не тронут) — только бот и
`@gennety/shared`, так что полный деплой кода несёт всё целиком, плюс
`pnpm demo:deploy`.

Воркер `premium-expiry-reminder` начинает обслуживать **вторую когорту** —
живого рекуррентного подписчика Stars. За 3 дня и за 24 часа ему называют точную
сумму списания, говорят, что списание идёт с баланса звёзд и запасной карты нет,
и что при нехватке Premium встанет на паузу.

**Шесть вещей, которые стоит знать до рестарта:**

- **`PREMIUM_FEATURE_ENABLED=true` в проде, значит фича уезжает ЖИВОЙ.** Но
  подписчиков в проде **ноль** (`premium_until` не выставлен ни у кого), так что
  первое срабатывание будет первым в принципе. Проверять на `@gennetytestbot`.
- **Объём уведомлений растёт: 2 DM в месяц на каждого рекуррентного
  подписчика.** Бот не может прочитать баланс звёзд пользователя (такого API
  нет), поэтому напоминание нельзя обусловить реальной нехваткой — оно уходит
  всем, включая тех, у кого звёзд с запасом. Это принятая цена, а не недосмотр.
- **Строка лога не меняет формы** (`[premium-reminder] 3d=N 1d=N failed=N`), но
  начинает считать обе когорты вместе. Сравнение с прошлыми днями через границу
  деплоя — сравнение разных совокупностей.
- **Появляется второй запрос на тик** — один `subscriptionLedger.findMany` по
  индексированному `external_payment_id`, и только когда в батче есть хотя бы
  один рекуррентный подписчик. При нуле подписчиков он не выполняется вовсе.
- **App Store-подписчики по-прежнему молчат**, и это отдельная ветка, а не
  побочный эффект: гейт теперь по `premiumProvider`, а не по одному
  `premiumAutoRenew`.
- **Заодно чинится живой дефект соседней ветки.** `new InlineKeyboard()` у
  grammY — это `[[]]` длины **1**, поэтому прежний гейт
  `inline_keyboard.length > 0` был всегда истинным: при не-HTTPS `WEBAPP_URL`
  или выключенном флаге уходил `reply_markup` с пустым рядом. Теперь клавиатура
  не существует, пока в неё не добавили кнопку.

Preflight по этому изменению: typecheck чист по 5 проектам, **4816 тестов**
(бот 4120 / shared 308 / webapp 388), 0 failed. Шесть несущих гвардов
подтверждены **красными** по отдельности: возвращённый фильтр
`premiumAutoRenew: false` в запросе, цена из env вместо собственного списания,
поиск по свежайшей строке леджера вместо якоря, откат гейта клавиатуры на
проверку длины, пропуск App Store-подписчика и снятая взаимоисключаемость
корзин.

**⚠️ `pnpm lint` красный ДО этой работы** — `apps/webapp/src/venue-change.ts:48`,
неиспользуемый `getRotatingMapIcon` из коммита `4acdea7`. Файл не тронут; мои
файлы линтятся чисто.

Проверка после деплоя — счастливый путь молчит, поэтому по состоянию:

```sh
psql "$DATABASE_URL" -c "select premium_auto_renew, premium_provider, count(*) from users where premium_until > now() group by 1,2;"
# Строки с (true, telegram_stars) — новая когорта. Ноль = проверять нечем.
pm2 logs gennety-bot --lines 40 --nostream | grep "premium-reminder"
```

Сквозная — на dev-боте: оформить месячную подписку, сдвинуть `premium_until` на
2 дня вперёд, обнулить оба маркера и дождаться тика. Сообщение обязано назвать
**ту сумму, что реально списалась** (строка `subscription_ledger` по якорю
`premiumExternalId`), а не значение `PREMIUM_STARS`, и прийти **без кнопки**.

**Rollback:** откатить код и перезапустить. Откатывать больше нечего — ни схемы,
ни env, ни флага. Уже проставленные маркеры старый код читает как свои.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — Premium на 3 и 6 месяцев + напоминания об истечении (PRODUCT_SPEC
§3.8, DECISIONS.md).** **Нет новых env, нет нового флага** — но нужен
**аддитивный `db:push` ДО рестарта**, и это половина клиента, так что
последовательность: Deploy Full Server Code → `db:push` → `pnpm db:drift-check`
→ `pm2 restart` → `./scripts/deploy-webapp.sh` → `pnpm demo:deploy`.

Две новые nullable-колонки (`users.premium_reminder_3d_at` / `_1d_at`) плюс
индекс `users_premium_until_idx`. Колонки читаются и пишутся **ежечасным
воркером**, так что база без них бросит `P2022` на первом же тике — тот самый
крэш-луп PM2. План проверен `migrate diff` — **ноль DROP**:

```sh
export DATABASE_URL="$(sed -n 's/^DATABASE_URL=//p' .env | tail -1 | tr -d '"')"
pnpm --filter @gennety/db exec prisma migrate diff \
  --from-schema-datasource prisma/schema.prisma \
  --to-schema-datamodel prisma/schema.prisma --script
pnpm --filter @gennety/db db:push
pnpm db:drift-check   # 0 до pm2 restart
```

**⚠️ Этот `db:push` вынесет ЕЩЁ ДВЕ незадеплоенные фичи** — `voice_prompts`
(§1.3b) и `profiles.relationship_intents` + `match_score_logs.score_intent`
(§1.3/§3.2), обе уже в `schema.prisma` от соседних сессий. Всё аддитивно
(проверено: 0 DROP на весь план), но знать об этом надо до запуска, а не после.

**Порядок «сервер первым» здесь ЖЁСТКИЙ.** Старый бандл против нового сервера
безвреден по построению: он шлёт `{product: "premium"}`, поля `plan` в теле нет,
и маршрут осознанно откатывается на месячный план — то есть закешированный
клиент продолжает покупать ровно то, что покупал. Обратный порядок ломается:
новый бандл шлёт `{plan}`, которого старый сервер не читает, а `plans` в ответе
`/state` не будет вовсе — пользователь упирается в экран оплаты, который платит
не то, что на нём написано.

**Шесть вещей, которые стоит знать до рестарта:**

- **`PREMIUM_FEATURE_ENABLED=true` в проде, значит фича уезжает ЖИВОЙ.**
  Покупок Premium за всю историю **ноль**, так что первая покупка пакета будет
  первой в принципе. Проверять на `@gennetytestbot`, а не ждать сигнала из прода.
- **Появляется новый ежечасный крон** — `premium-reminder`. Он гейтится тем же
  `PREMIUM_FEATURE_ENABLED`: DM существует, чтобы продать следующий период, так
  что с выключенными продажами отправлять некуда. Строка в логе печатается
  только когда что-то отправлено (`[premium-reminder] 3d=N 1d=N failed=N`).
- **Сразу после деплоя он не отправит ничего, и это правильно**: он берёт только
  `premiumAutoRenew = false` с `premiumUntil` в ближайшие 3 дня, а таких строк
  в проде нет (подписчиков нет вовсе).
- **`activateOrExtendPremium` меняет поведение для СУЩЕСТВУЮЩЕЙ рельсы**:
  `premiumUntil` теперь только продлевается. Для чистой подписки это no-op — у
  Telegram каждая следующая дата позже предыдущей, — но это правка кода,
  который обслуживает и App Store.
- **Демо продаёт только месячный план** (см. DEMO_MODE.md). Отказом на сервере,
  а не скрытием в каталоге. `pnpm demo:deploy` обязателен — демо собирает свой
  бандл из того же исходника.
- **`PREMIUM_STARS` не тронут.** Цены пакетов выводятся из него: при 750 это
  1912⭐ (3 мес., −15%) и 3150⭐ (6 мес., −30%). Менять цену по-прежнему = менять
  одну переменную, но помнить, что она теперь двигает все три тарифа.

Preflight по этому изменению: typecheck чист по 5 проектам, **4803 теста**
(бот 4107 / shared 308 / webapp 388), 0 failed. Все несущие гварды подтверждены
**красными** по отдельности: монотонный guard, пакет, claiming рекуррентную
голову, забытый сброс отметок напоминания, пакет, перезаписывающий период
вместо сложения, pre-checkout по месячной цене, маршрутизация всех `sub:`
payload'ов в рекуррентный обработчик, снятые gates воркера (autoRenew, тихие
часы, достижимость, порядок корзин), полярность выделения в CSS, и демо,
скрывающее пакеты, но всё ещё минтящее их.

**⚠️ `pnpm lint` красный ДО этой работы** — `apps/webapp/src/venue-change.ts:48`,
неиспользуемый `getRotatingMapIcon`, оставшийся от коммита `4acdea7` (ротация
иконок карты). Файл этой задачей не трогался и намеренно не правился (чужая
работа); мои файлы линтятся чисто.

Проверка после деплоя — счастливый путь молчит, поэтому по состоянию и глазами:

```sh
psql "$DATABASE_URL" -c "select count(*) from users where premium_reminder_3d_at is not null;"
# 0 сразу после деплоя. Ненулевое = напоминания реально уходят.
pm2 logs gennety-bot --lines 40 --nostream | grep "Premium expiry reminder scheduled"
# Строка при старте = крон зарегистрирован. Её отсутствие = флаг выключен.
```

Сквозная: открыть Premium в Mini App на dev-боте — три тарифа, у 3/6 бейджи
−15% / −30% и цена за месяц; выбрать 6 месяцев и убедиться, что кнопка говорит
**общую** сумму без «/мес», а строка под ней — «один платёж · без
автопродления».

**Rollback:** откатить код, перезапустить, передеплоить Mini App и демо. Колонки
могут остаться — старый код их не читает. Отдельного флага у фичи нет: чтобы
остановить только напоминания, не откатывая код, поставить
`PREMIUM_REMINDER_CRON_SCHEDULE` в далёкое будущее (например `0 0 31 2 *`).

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — цель отношений: шестой экран онбординга + множитель `V_intent`
(PRODUCT_SPEC §1.1 / §1.3 / §2.1 / §3.2, DECISIONS.md).** **Новых обязательных
env нет, флага нет** — но нужен **аддитивный `db:push` ДО рестарта**, и это
половина клиента, так что последовательность: Deploy Full Server Code →
`db:push` → `pnpm db:drift-check` → `pm2 restart` → `./scripts/deploy-webapp.sh`
→ `pnpm demo:deploy`.

Две новые колонки — `profiles.relationship_intents` (`String[] DEFAULT '{}'`) и
`match_score_logs.score_intent` (`DEFAULT 1`) — читаются **безусловно**: первая
на каждом батче подбора и на каждом открытии Mini App, вторая пишется при
создании матча. База без них бросит `P2022` на первом же дропе, то есть даст
крэш-луп PM2. План проверен `migrate diff` — **ноль DROP**:

```sh
export DATABASE_URL="$(sed -n 's/^DATABASE_URL=//p' .env | tail -1 | tr -d '"')"
pnpm --filter @gennety/db exec prisma migrate diff \
  --from-schema-datasource prisma/schema.prisma \
  --to-schema-datamodel prisma/schema.prisma --script
pnpm --filter @gennety/db db:push
pnpm db:drift-check   # 0 до pm2 restart
```

**⚠️ План несёт ещё и `user_blocks`** — таблицу из соседнего PENDING-блока (6.8,
блокировка пользователя), которая уже в `schema.prisma` и тоже не задеплоена. То
есть этот `db:push` выкатит схему обеих фич. Аддитивно и безопасно, но знать об
этом надо до запуска, а не после.

**Порядок «сервер первым» здесь ЖЁСТКИЙ, в отличие от большинства блоков.**
Старый бандл против нового сервера безвреден: он не знает про поле, экран не
рисует, и чат добирает намерение сам (`/complete` его не требует). Обратный
порядок ломается: новый бандл шлёт `relationshipIntents: [...]`, а старый сервер
такого поля не разбирает и отвечает **`400 no-fields`** — то есть пользователь
упрётся в экран, который невозможно пройти.

**И redeploy Mini App здесь обязателен, а не желателен**: экран приезжает с
шестнадцатью фотографиями в бандле (`apps/webapp/src/intent/*.webp`, 504 кБ
суммарно). Без него сервер примет массив, которого некому прислать.

**Из этих 504 кБ заранее качаются только 92** — по одному заглавному кадру на
вариант, то есть МЕНЬШЕ, чем весила прежняя четвёрка (145 кБ). Остальные
двенадцать монтируются, когда человек выбирает вариант, и стоят ему 80–120 кБ за
выбранный. Смотреть тут не на вес бандла, а на то, что невыбранная плитка
рисует ровно один `<img>` — тест это держит (`intent-cycle.test.ts`), потому что
обратная правка выглядит безобидной и молча кладёт ~600 кБ на каждую
регистрацию.

**Шесть вещей, которые стоит знать до рестарта:**

- **Скоринг НЕ меняется этим деплоем.** `INTENT_FLOOR` по умолчанию `1.0`
  (`match-engine.ts`), в прод-`.env` переменную **не добавлять** — фича уезжает
  собирающей ответы и нейтральной к ранжированию. Опустить до `0.85`
  (диапазон ×1.18) — отдельный шаг env + `pm2 restart --update-env`, когда
  фаундер посмотрит распределение. Отдельного feature-флага нет намеренно:
  экран — обычный шаг онбординга, гейтить нужно только скоринг, и пол это уже
  делает.
- **Онбординг становится на один экран длиннее для КАЖДОГО нового
  пользователя.** Это реальное время в воронке; смотреть
  `GET /admin/analytics/onboarding-funnel` — там появится шаг
  `relationship_intent` между `height` и `hobbies`.
- **Существующие аккаунты не трогаются.** Колонка приезжает пустым массивом, а
  `intentMultiplier` возвращает ровно 1.0, когда набор пуст у любой стороны, так
  что ни один legacy-профиль не штрафуется. Задать значение они могут через
  новую строку в My Profile — она стала переключателем, так что там тоже можно
  отметить несколько.
- **Ответ — НАБОР, а не одна точка** (решение фаундера 2026-08-26, §1.3).
  Практическое следствие для чтения данных: `select relationship_intents` вернёт
  массив, и человек, отметивший все четыре, арифметически неотличим от
  неответившего. Поэтому смотреть надо и на `cardinality(...)`, а не только на
  состав — если большинство отмечает три-четыре, ось молчит, и это единственный
  способ это заметить.
- **iOS покажет английские id** (`spark` / `open` / `falling` / `longterm`):
  контракт `/v1/*` не менялся, чипы отрисуются и ответ уйдёт, но
  `OnboardingOptions.label` знает семь канонических значений и всё остальное
  возвращает как есть. Задача заведена — `Gennety-iOS/IMPLEMENTATION_PLAN.md`
  §7.4. Флоу не блокируется.
- **Плитка листает фотографии, пока экран открыт** (решение фаундера
  2026-08-26): выбранный вариант каждые две секунды меняет кадр. Таймер живёт
  только у выбранных плиток и снимается при снятии выбора, а под
  `prefers-reduced-motion` не заводится вовсе — проверять это надо на устройстве
  либо через `Emulation.setEmulatedMedia`, потому что headless Chrome по
  умолчанию рапортует `reduce` и цикл в нём не идёт.
- **Демо наследует экран из того же бандла**, ветки в `demo/decide.ts` не
  нужно. Куклам засеяно собственное намерение (`seedDemoPartners` идемпотентен и
  вызывается на старте драйвера, отдельный `demo:seed` не требуется).
- **`match_score_logs.scoreTotal` теперь пересобирается общей `composeScore`**,
  той же, по которой ранжирует движок. Раньше выражение жило в двух местах;
  расхождение было бы невидимым (лог описывал бы формулу, по которой никто не
  ранжировал), поэтому на согласие двух путей стоит тест.

Preflight по этому изменению: typecheck чист по всем проектам, lint чист,
**бот 4305/4305, shared 328/328, webapp 489/489**. Девять несущих гвардов
подтверждены **красными** по отдельности: снятый `vIntent` из произведения,
штраф за отсутствующее намерение, `intent`, выпавший из `composeScore`, и шесть
на экране — подпись под фотографиями по z-index, фотография через `inset`,
положительный spread у света рамки, плитка-строка вместо колонки, все кадры
смонтированы сразу, и заглавный кадр вне собственного цикла.

Проверка после деплоя — счастливый путь ничего не логирует, поэтому по схеме и
глазами:

```sh
psql "$DATABASE_URL" -c "select relationship_intents, count(*) from profiles group by 1;"
# Всё '{}' сразу после деплоя; значения появляются по мере регистраций.
psql "$DATABASE_URL" -c "select cardinality(relationship_intents) n, count(*) from profiles where cardinality(relationship_intents) > 0 group by 1 order by 1;"
# Сколько вариантов отмечают. Перекос в 3-4 = ось замолчала (§1.3).
psql "$DATABASE_URL" -c "select count(*) from match_score_logs where score_intent <> 1;"
# Обязан быть 0, пока INTENT_FLOOR = 1.0. Ненулевое = пол опущен раньше времени.
```

Сквозная: пройти онбординг на `@gennetytestbot` (или в демо) и убедиться, что
после экрана роста идёт «что ты ищешь?»: сетка 2×2 из фотографий в ОДНОМ тоне,
сноска «видно только тебе», и **несколько плиток отмечаются одновременно**. По
тапу фотография ужимается в бордовую рамку, слева сверху садится белая галочка,
и через две секунды кадр начинает меняться — если фотография не двигается,
уехал старый бандл (либо на устройстве включён Reduce Motion, при котором цикл
намеренно не идёт). Подпись обязана оставаться читаемой и через шесть секунд:
её исчезновение означает, что кадры перекрыли её по z-index. Затем в My Profile
— строка «🎯 Ты ищешь: …» ниже блока превью, с той же подписью, и её редактор
тоже переключатель.

**Rollback:** откатить код, перезапустить, передеплоить Mini App и демо. Колонки
могут остаться — старый код их не читает.

---

**Отменено 2026-08-29, в прод не уезжало — шиммер над голосовым ОТВЕТОМ снят
(PRODUCT_SPEC §1.3, DECISIONS.md).** Блок, стоявший здесь, описывал двухбитный
статус «🎧 Слушаю твоё голосовое… → 💭 Анализирую…» над каждым голосовым ответом
в онбординге. Он так и остался PENDING и был удалён из кода до первого деплоя —
решение фаундера: статус принадлежит шагу §1.3b, где голосовое записывается **в
профиль**, и не должен появляться, когда человек просто отвечает голосом вместо
того, чтобы печатать.

**Деплоить по этому пункту нечего, и это главное, что стоит знать:** ни одна
продовая сборка его не несла, так что откат не меняет поведения ни для одного
живого пользователя. Что реально уедет ближайшим релизом — удаление
`voiceAnswerSteps`, обеих констант холда, десяти ключей i18n
(`voiceAnswerStep1/2` × 5 языков) и исключения для голосового в
`earnsThinkingPause`. Ни схемы, ни env, ни флагов, ни изменения Mini App.

**Что проверить после рестарта:** записать голосовое в ответ на вопрос анкеты и
убедиться, что шиммера НЕТ — только обычный индикатор записи, а затем ответ
бота. Отдельно — что шаг §1.3b свой статус сохранил (`voiceCheckSteps`, две
строки над проверкой клипа). Оба свойства держатся тестами, подтверждёнными
красными: возвращённый `runStatusSequence` в `voiceHandler` роняет пять,
добавленный экспорт `voiceAnswerSteps` — шестой.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — расход Google Places: cron ревалидации приводится в соответствие со
спекой, демо перестаёт платить за второй каталог (PRODUCT_SPEC §3.7 / §3.7a,
ARCHITECTURE → `curated_venues`, DECISIONS.md).** **Нет изменения схемы Prisma,
нет изменения Mini App** (`apps/webapp` не тронут) — только бот и скрипты, так
что полный деплой кода несёт всё целиком, **плюс обязательный
`pnpm demo:deploy`**: половина экономии живёт именно в демо и без его редеплоя
не наступит.

Одна **опциональная** новая env (`VENUE_REVALIDATION_BATCH_SIZE`); не выставлять
её при этом деплое — дефолт 30 в коде это и есть фаза 1 (см. ниже).

**Шесть вещей, которые стоит знать до рестарта:**

- **Смысл строки лога меняется, форма — нет.** `[venue-revalidation] scanned=30`
  теперь «30 МЕСТ (~150 строк)», а не «30 строк». Сравнение логов через границу
  деплоя — сравнение разных единиц. Ночной счёт `scanned` теперь ровно равен
  числу оплаченных запросов к Google, что и есть цифра для ops.
- **Появляется новая строка у демо:** `[cron] Venue re-validation NOT scheduled
  (demo mode)` — третья рядом с дропом и no-match. **Её присутствие и есть
  доказательство, что демо-половина уехала**; счётчик рестартов прода при
  `demo:deploy` меняться не должен.
- **Каталог для обхода схлопывается 1712 → 275** (фильтр по
  `SUPPORTED_CITY_KEYS` + дедуп по `placeId`). Предполётно проверено на живом
  проде: **0** активных строк с `placeId` и `NULL cityKey`, то есть фильтр никого
  не осиротит. Если это когда-нибудь перестанет быть верным — бэкфиллить
  `city_key`, а НЕ расширять фильтр: такая строка остаётся видимой
  пользователю через `universityDomain`.
- **434 строки Харькова и Одессы замораживаются** на текущем `lastVerifiedAt`.
  Это намеренно (там невозможен матч). При запуске любого из этих городов его
  62 места окажутся максимально «просроченными» и съедят ~2 ночи батча вперёд
  Киева — самоограничивающееся и корректное поведение.
- **`editorialSummary` снят с маски cron'а** (не с маски поиска). Уже записанные
  значения остаются: правило «отсутствующее поле — это не пусто, а неизвестно»
  уже действовало и теперь просто всегда попадает в ветку «не трогать».
- **Три скрипта перестают тратить сеть на превью.** Прогон без флага теперь
  печатает план и выходит. Это меняет привычку: `pnpm sync-venues:kyiv` больше
  ничего не проверяет — для проверки есть бесплатный `--check`.

Preflight по этому изменению: typecheck чист, **полный набор бота 4038 тестов /
261 файл, 0 failed** (+17 новых). **Семь мутаций подтверждены красными по
отдельности:** снятый фильтр города, обход по строкам вместо мест, `NULLS LAST`,
снятый тайбрейк по `placeId`, наивная идиома `Number(env ?? "30")`, счёт по
строкам, и возврат `photoName: null` в `rowToVenue`.

Проверка после деплоя — счастливый путь молчит, поэтому смотрим на состояние:

```sh
pnpm demo:deploy
ssh root@167.172.178.229 'pm2 logs gennety-demo --lines 40 --nostream | grep "Venue re-validation"'
# Обязано быть: "NOT scheduled (demo mode)". Строка "scheduled" = демо не уехало.
ssh root@167.172.178.229 'pm2 describe gennety-bot | grep restarts'
# Счётчик рестартов прода не должен измениться от demo:deploy.
```

Через сутки после деплоя — в выборку обязан попадать только Киев:

```sql
SELECT city_key, count(*) FROM curated_venues
WHERE active AND last_verified_at > now() - interval '1 day' GROUP BY 1;
-- Ожидается одна строка: ua:kyiv, ~150 (не ~30 — теперь обновляются все копии).
```

**Фаза 2, примерно через 10 ночей** — как только `photoRefs` по Киеву закроется,
снизить батч до 10. Это env-правка + `pm2 restart --update-env`, без деплоя:

```sql
SELECT count(*) FILTER (WHERE cardinality(photo_refs) > 0) filled, count(*) total
FROM curated_venues WHERE active AND city_key = 'ua:kyiv';
-- Сейчас 0 / 1278. Когда filled == total → VENUE_REVALIDATION_BATCH_SIZE=10.
```

**Rollback:** откатить код, перезапустить, передеплоить демо. Откатывать больше
нечего — ни схемы, ни обязательных env, ни флага. Уже записанные `photoRefs`
остаются валидными в любую сторону.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — `InterviewState.reaction`: реакция бота в онбординге доезжает до
нативного клиента (OpenAPI `InterviewState.reaction`, DECISIONS.md
2026-08-23).** **Нет изменения схемы Prisma, нет новых env, нет флагов, Mini App
не тронут** — только бот; полный деплой кода несёт это целиком. Telegram-рельса
переведена на общий хелпер `onboardingReactionFor()` — поведение то же
(👍 hobbies, ❤ vibe_focus), менять нечего. Клиент iOS (`9e1391d`) читает поле,
но до деплоя его просто не получает — бейджа на тексте не будет, ошибкой это
не станет. Проверка после рестарта: ответить боту на вопрос про хобби — на
сообщении должен стоять 👍, как и раньше.

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — «made with Gennety» снова опционален на дата-карточке (PRODUCT_SPEC
§3.7a, DECISIONS.md).** **Нет изменения схемы Prisma, нет новых env, нет флагов,
нет изменения Mini App** (`apps/webapp` не тронут) — только бот, так что полный
деплой кода несёт это целиком, плюс `pnpm demo:deploy`.

Кредит возвращается на строку адреса, когда адрес оставляет ему место, и уходит
в угол фотографии только когда нет. Три дня (с 2026-08-20) он был на фотографии
всегда — включая адреса в половину ширины.

**Пять вещей, которые стоит знать до рестарта:**

- **Меняется вид ПОДАВЛЯЮЩЕГО большинства карточек, а не хвоста.** По живому
  каталогу inline у **95.6% киевских площадок**; на фотографии остаются 4.4%.
  То есть после деплоя типичная карточка выглядит как до 2026-08-20, а не как
  сейчас.
- **Появился первый в проекте замер текста** (`@napi-rs/canvas` `measureText`).
  Новых зависимостей нет — этот пакет уже делает дуотон, зерно и блюр лица.
  Шрифт регистрируется под приватным алиасом `GennetyDateCardRoboto` один раз на
  процесс; стоимость — два `measureText` на рендер (ширина самого кредита
  кешируется), то есть шум на фоне satori+resvg.
- **Fail-safe в сторону сегодняшнего поведения:** если шрифт не зарегистрировался
  или замер вернул не-число, `resolveCreditPlacement` отдаёт угол фотографии —
  ветку, которой замер не нужен вовсе. Ошибка замера в любую сторону может
  только обрезать адрес на пару символов раньше; вынести кредит за холст она не
  может ни в одной ветке (inline адрес клипается по фиксированной ширине,
  на фотографии кредит абсолютно спозиционирован).
- **Правку наследует и карточка-желание смены места** (`venue-wish-card.ts`) —
  она переиспользует ровно эту раскладку через `renderDateCard`, так что решение
  принимается один раз в `index.ts` и обе поверхности не могут разъехаться.
- **В проде это исполняется редко**: свиданий за всю историю 0, а
  `DATE_CARD_FEATURE_ENABLED` гейтит саму карточку. Проверять в демо (там каждый
  прогон доходит до назначенного свидания) или на `@gennetytestbot`.

Preflight по этому изменению: typecheck бота чист, **28 тестов
`src/services/date-card/` зелёные** (+8 новых в `credit-placement.test.ts`, +2 в
`template.test.ts`). Обе мутации подтверждены **красными** по отдельности:
снятая фиксированная ширина адреса роняет 2 теста, снятая проверка «влезает ли»
— 3.

Проверка после деплоя — путь ничего не логирует на счастливой ветке, поэтому
глазами: в демо дойти до назначенного свидания и убедиться, что при коротком
адресе «made with Gennety» стоит справа на строке адреса, а при длинном — в
левом нижнем углу фотографии. Косвенно:

```sh
pnpm demo:deploy
pm2 logs gennety-bot --lines 200 --nostream | grep '\[date-card\]'
# Пусто = ни один рендер не упал.
```

**Rollback:** откатить код и перезапустить. Откатывать больше нечего — ни схемы,
ни env, ни флага, ни состояния; откат возвращает безусловный угол фотографии.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — у демо-куклы своё имя на каждом языке (DEMO_MODE.md, DECISIONS.md).**
**Только демо** — дифф это `apps/bot/src/demo/**`, `scripts/seed-demo-partners.mjs`
и документация, так что **в `/opt/gennety` синкать нечего и прод НЕ
перезапускается**; весь деплой — `pnpm demo:deploy`. Нет изменения схемы, нет
env, нет флагов, нет изменения Mini App.

Партнёр демо был одной русской строкой на пол, а `User.firstName` печатается
дословно каждой партнёрской поверхностью — поэтому «Артём» стоял посреди
полностью английского, немецкого или польского питча. Теперь строка на каждую
пару (язык, пол) — десять, — и визитёр знакомится с той, что совпадает с его
`User.language`.

**Пять вещей, которые стоит знать до редеплоя:**

- **Восемь новых строк заводятся сами на первом же тике** — `seedDemoPartners()`
  идемпотентен и вызывается на старте драйвера. Отдельного шага нет.
- **Русская пара сохраняет id `…001` / `…002`, то есть свои уже залитые
  фотографии.** У восьми новых строк фотографий НЕТ, пока не прогонишь
  `pnpm demo:seed -- --photos=<dir>` — до этого визитёр не на русском получит
  питч без картинок. Заливка идёт один раз на пол и пишется во все пять строк,
  так что число отправок в чат не изменилось.
- **Сид стоит десять эмбеддингов вместо двух** (`text-embedding-3-small`, один
  раз на процесс). Копейки, но строка в логе будет длиннее.
- **Строку `puppet … is not seeded — cannot pitch` теперь можно увидеть для
  конкретного языка**, если сид не отработал: она называет имя, а имя называет
  язык.
- **Прод не затронут вообще** — проверяется счётчиком: у `gennety-bot` число
  рестартов обязано остаться прежним.

Preflight по этому изменению: typecheck чист, lint чист по всем 5 проектам,
**114 тестов `src/demo/`** (+8 новых) и оба гварда аллокатора
(`match-engine-demo-puppet` / `match-engine-eligibility`) зелёные. Обе мутации
подтверждены красными по отдельности: одно русское имя во всех локалях роняет
3 теста, игнорирование языка в `pickDemoPartner` — тоже 3.

Проверка после деплоя — путь ничего не логирует на счастливой ветке, поэтому
по базе и глазами:

```sh
pnpm demo:deploy
pnpm demo:seed -- --photos=<dir>   # иначе у восьми новых строк нет фотографий
ssh root@167.172.178.229 'pm2 describe gennety-bot | grep -E "restarts"'
# Число рестартов прода не изменилось = демо-деплой не задел его.
```

В демо-базе после сида:

```sql
select language, gender, first_name, telegram_id
  from users where telegram_id between -777000100 and -777000000
 order by telegram_id;
-- Десять строк, десять разных имён, у ru — id …001 / …002.
```

Сквозная: `/restart` в демо-боте, выбрать английский (или немецкий/польский) и
дойти до питча — партнёр обязан быть назван на этом языке, а не «Артём»/«Ева».

**Rollback:** откатить код и `pnpm demo:deploy`. Откатывать больше нечего — ни
схемы, ни env, ни флага; прод не затронут ни в одну сторону. Восемь лишних
строк в демо-базе старый код просто не видит.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — блокировка пользователя (6.8; PRODUCT_SPEC §Blocking, ARCHITECTURE
→ `user_blocks`, DECISIONS.md 2026-08-23).** **Нет изменения Mini App**
(`apps/webapp` не тронут), **нет новых env, нет флагов** — но нужен
**аддитивный `db:push` ДО рестарта**. Порядок: Deploy Full Server Code →
`db:push` → `pnpm db:drift-check` → `pm2 restart` → `pnpm demo:deploy`.

Новая таблица `user_blocks` читается **на каждом батче подбора** и на каждом
запросе кандидатов (`buildCandidateSql`), то есть база без неё уронит не только
новые маршруты, а весь матчинг на первом же тике. `db:push` строго до рестарта.
План проверен `migrate diff` локально — **один `CREATE TABLE`, два
`CREATE INDEX`, три FK, ноль `DROP`**:

```sh
export DATABASE_URL="$(sed -n 's/^DATABASE_URL=//p' .env | tail -1 | tr -d '"')"
pnpm --filter @gennety/db exec prisma migrate diff \
  --from-schema-datasource prisma/schema.prisma \
  --to-schema-datamodel prisma/schema.prisma --script
pnpm --filter @gennety/db db:push
pnpm db:drift-check   # должен вернуть 0 до pm2 restart
```

**Четыре вещи, которые стоит знать до рестарта:**

- **Фича уезжает ЖИВОЙ, флага у неё нет.** Три маршрута
  (`POST /v1/matches/:id/block`, `GET /v1/me/blocks`,
  `DELETE /v1/me/blocks/:userId`) начинают отвечать сразу. Это осознанно:
  guideline 1.2 — блокер сабмита, а выключенная блокировка равна отсутствующей.
  Кнопки в приложении при этом ещё нет до следующей сборки, так что живого
  трафика на них не будет.
- **`buildCandidateSql` изменился** — в него добавлен `NOT EXISTS` по
  `user_blocks` в обе стороны. Запрос идёт по индексам
  (`user_blocks_blocker_id_blocked_id_key` и `user_blocks_blocked_id_idx`), а
  таблица после деплоя пуста, так что цена нулевая. Но это ЕДИНСТВЕННОЕ место,
  где правка трогает горячий путь подбора.
- **`claimInFlightMatchCancellations` переписан на общее тело** с новым
  `claimMatchCancellation` (по одному матчу). Поведение сметающей версии не
  менялось — те же статусы, тот же порядок «сначала claim, потом план
  возвратов», — но это рельса заморозки/удаления/модерации, и регресс здесь
  стоил бы отменённого свидания. Покрыто тестами с обеих сторон.
- **Блокируемая сторона не узнаёт ничего.** Если матч был живой, партнёру
  уходит обычное уведомление об отмене (то же, что при freeze) и возвращаются
  тикеты. Отдельного «вас заблокировали» нет и не должно появиться.

Preflight по этому изменению: typecheck чист по 5 проектам, lint чист,
`openapi:lint` valid (9 warnings — базовая линия, новых нет), **полный набор
бота 3996 тестов / 258 файлов, 0 failed** (+29 новых).

Проверка после деплоя — таблица существует и пуста, маршруты смонтированы:

```sh
psql "$DATABASE_URL" -c "select count(*) from user_blocks;"
# 0 строк. Ошибка «relation does not exist» = db:push не прошёл.
curl -s -o /dev/null -w '%{http_code}\n' -X GET \
  https://dating-api.gennety.com/v1/me/blocks
# 401 = смонтирован (без JWT иначе и быть не может). 404 = маршрут не поднялся.
```

**Rollback:** откатить код и перезапустить. Таблицу можно оставить — старый код
её не читает. Уже поставленные блоки при этом перестанут действовать на подбор,
но пары всё равно защищены пожизненным баном.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — маскот вместо орба на входном экране онбординга (PRODUCT_SPEC §1.1,
DECISIONS.md).** **Нет изменения схемы Prisma, нет новых env, нет флагов и НЕТ
ИЗМЕНЕНИЙ РАНТАЙМА СЕРВЕРА** — единственный файл вне `apps/webapp` это
`apps/bot/src/assets/brand/butterfly-logo-v2.svg`, который **никем не
импортируется** (справочная геометрия, см. ниже). Путь — **Deploy Mini App
Only** (`./scripts/deploy-webapp.sh`), рсинкать в `/opt/gennety` нечего,
**`pm2 restart` не нужен**. Плюс `pnpm demo:deploy` — демо собирает свой бандл
из того же исходника.

Экран первичной загрузки `/state` (сейчас там орб) заменяется маскотом: цикл
«перебирает анкеты спиной» = индикатор загрузки, по резолву — разворот, прищур,
подмиг и уход со шторой, открывающей первый настоящий экран.

**Десять вещей, которые стоит знать до редеплоя:**

- **Полное приветствие играет ОДИН РАЗ на пользователя** — маркер
  `gennety.onboarding.welcomed` в DeviceStorage. У всех существующих аккаунтов
  маркера нет, поэтому первый после деплоя вход покажет приветствие **всем, кто
  стоит в самом начале регистрации** (фаза `language`/`consent`). Аккаунт,
  возобновляющий флоу с города или экранов профиля, приветствия не получает
  вовсе — только цикл и мгновенный уход.
- **Стоимость воронки: +4.7 с приветствия и пол цикла 4.0 с**, и только на
  первом экране, только один раз. Оба числа приколочены тестом (`GREET_MS ≤
  4800`, `LOOP_FLOOR_MS ≤ 4200`) — как `SUCCESS_TOTAL_MS`. Смотреть
  `GET /admin/analytics/onboarding-funnel` на шаге `language` после деплоя.
  **Потолки подняты сознательно дважды подряд** — 3800/1500 → 4800/2200
  (2026-08-23, жест стал длиннее тапа) → 4800/**4200** (2026-08-26, три
  рассмотренные анкеты не читаются как «перебирает анкеты»). Оба раза это
  решение, а не дрейф; следующее повышение обязано быть таким же явным.
  **Важно: пол — это НЕ добавка.** `finishWelcome` тратит только недостачу
  против запроса `/state`, который луп и так прикрывает, поэтому худший случай
  ровно две секунды сверх прежнего, а не четыре.
- **Чанк онбординга 129.03 kB** (gzip 42.67), CSS 48.03 kB — на текущей сборке.
  Семь новых карточек (2026-08-26) чанк **не увеличили**: это данные, а не код,
  а замена захардкоженных `-78`/`268` именованными константами окупает их с
  запасом. Новых ассетов нет — маскот целиком векторный.
- **Держимая карточка ушла ЗА тело 2026-08-26** (PRODUCT_SPEC §1.1,
  DECISIONS.md) — отмена собственного прежнего решения, так что стоит знать, что
  порядок слоёв изменился намеренно. Он повёрнут спиной, значит поднятую
  карточку загораживает его спина; раньше она рисовалась поверх и ложилась на
  силуэт в 20% кадров захвата, закрывая до 40% себя. Проверять глазами два
  свойства: (а) карточка **выходит из-за него**, а не лежит на нём; (б) рука
  по-прежнему видна от тела до кисти — отношение «рука под карточкой» намеренно
  НЕ тронуто, и если она пропала, значит карточку утащили ещё и за руки.
- **Поток переделан 2026-08-26** (PRODUCT_SPEC §1.1, DECISIONS.md): 16 карточек
  вместо 9 (на сцене одновременно ~13 против ~6), пол лупа 2.0 → 4.0 с (шесть
  рассматриваний против трёх — замерено, не выведено), и у карточки появились
  рампы появления/исчезновения. **Рампы — это поля за viewBox**, поэтому на
  телефоне не меняется ничего: svg вписан `meet` и на пропорциях телефона точно
  по ширине, так что рождение и уход карточки и так за экраном. Чинится
  БРАУЗЕРНЫЙ случай, где `meet` оставляет боковой леттербокс, `.mw-svg` стоит
  `overflow: visible` и точка рождения попадает в окно. Значит и проверять это
  надо **в широком окне**, а не на 390px — на телефонной ширине разницы не
  видно by design.
- **Жест переписан целиком 2026-08-26** (PRODUCT_SPEC §1.1, DECISIONS.md), и
  это то, ради чего блок стоит перечитать. Он больше не «клацает»: цикл 1.4 с,
  карточка ВЫНИМАЕТСЯ из потока, держится неподвижно, пока остальные текут, и
  возвращается туда, куда поток доехал. Разворот замедлен 300 → 360 мс и, что
  важнее, обе его половины переведены на кривую «из покоя в покой» — худший
  кадр 60 Гц упал с **30% размаха до 13%**.
- **Кисть — просто круг, и это то, на что смотреть глазами в первую очередь**
  (решение фаундера, DECISIONS.md). Проверять три вещи, каждая ловилась только
  на рендере: рука видна на ТЁМНОЙ теме (бордовая, а не почти чёрная — иначе
  кисти читаются летающими точками); карточка при захвате видна из-под кисти
  (берётся за угол, а не по центру); в покое кисти лежат НИЖЕ нижних крыльев,
  а не поверх них.
- **Три дефекта позы правились ПО РЕНДЕРУ, а не по тестам**, и глазами
  проверяются только они: рука не накрывает поднятую карточку (хват за внешний
  НИЖНИЙ угол); рука видна целиком, а не спрятана за карточкой (изгиб
  переворачивается на подъёме); поднятая карточка заметно крупнее соседей по
  потоку (сходится к фиксированному масштабу 1.5, а не к кратному своему).
- **`prefers-reduced-motion` → оверлей не монтируется вовсе**, остаётся
  сегодняшний орб. Это же значит, что **headless Chrome по умолчанию маскота не
  покажет** (он рапортует `reduce`): скриншоты снимаются через CDP с
  `Emulation.setEmulatedMedia`, иначе легко решить, что фича не уехала.
- **Ошибка загрузки уводит маскота**, оставляя экран синхронизации и баннер —
  это по-прежнему поверхность ошибки, и закрывать её жизнерадостным циклом
  нельзя.
- **`butterfly-logo-v2.svg` ничего не меняет в продукте.** Все карточки, марки
  и видео продолжают читать `butterfly-logo.svg` с перекладиной; v2 — только
  зафиксированная геометрия для сравнения (решение фаундера 2026-08-23).
  Маскот несёт свою копию, потому что он в другом воркспейсе.

Preflight по этому изменению: typecheck чист, lint чист, **496 тестов вебаппа**
(45 файлов, 56 в `mascot-welcome.test.ts`), `vite build` чист. Одиннадцать
несущих гвардов подтверждены красными по отдельности. Пять от 2026-08-23/26: снятая
проверка силуэта роняет тест целей; константный угол манжеты — два теста
касательной; возврат прежних кривых разворота — тест «не больше пятой части
размаха за кадр»; константное смещение хвата — тест «не накрывает карточку,
которую держит»; снятое ограничение возврата — тест «берёт только то, что может
вернуть на сцену». И шесть от правки потока и порядка слоёв: снятый
фейд роняет 3 теста, линейная рампа вместо сглаженной — 2, рампа, зашедшая
внутрь полосы viewBox — 2, возврат пола лупа на 2000 — тест «показывает минимум
четыре анкеты», возврат карточки поверх тела — 2, и точка рассматривания,
сдвинутая внутрь силуэта, — тест «не прячет карточку, которую читает» (88%).

Проверка после редеплоя — экран транзиентный и ничего не логирует, поэтому
глазами. Дев-превью не требует ни Telegram, ни аккаунта:

```sh
./scripts/deploy-webapp.sh
pnpm demo:deploy
curl -s https://dating-calendar.gennety.com/onboarding.html \
  | grep -o '/assets/onboarding-[A-Za-z0-9_-]*\.js'
# хеш обязан совпасть с ls apps/webapp/dist/assets/onboarding-*.js
# Дев-сервер (pnpm --filter @gennety/webapp dev), обе темы:
#   /onboarding.html?preview=welcome                 — живой прогон целиком
#   /onboarding.html?preview=welcome:loop:44100      — левая рука держит карточку
#   /onboarding.html?preview=welcome:loop:49960      — по карточке в каждой руке
#   /onboarding.html?preview=welcome:greet:360       — середина разворота (ребро)
#   /onboarding.html?preview=welcome:greet:3800      — кадр шторы
# Смотреть на семь моментов: (1) поднятая карточка целиком видна и заметно
# крупнее потока, рука на её нижнем углу; (2) бордовая рука видна от тела до
# кисти, а не спрятана за карточкой; (3) разворот проходит ребро за несколько
# кадров, а не за один; (4) сквозь уходящую штору виден настоящий экран, а не
# чёрное; (5) на светлой теме кисти видны (у них своя тень);
# (6) в ШИРОКОМ окне карточка проявляется и гаснет, а не возникает и не
#     срезается вертикальной линией — на 390px этого не видно by design;
# (7) за живой прогон он успевает рассмотреть минимум четыре анкеты;
# (8) поднятая карточка ВЫХОДИТ ИЗ-ЗА него, а не лежит поверх силуэта, но в
#     момент чтения видна целиком — тело закрывает её только на выносе и
#     возврате.
```

**Rollback:** передеплоить Mini App с предыдущего чекаута и оттуда же
`pnpm demo:deploy`. Откатывать больше нечего — ни схемы, ни env, ни флага, ни
серверного состояния. Записанные маркеры `gennety.onboarding.welcomed` старый
код просто игнорирует.

---

**Deployed 2026-08-23 — точечный деплой Mini App: три onboarding-блока, ТОЛЬКО
бандл.** Прод и демо. **Ни серверного кода, ни схемы, ни env, ни рестарта
процессов** — `gennety-bot` и `gennety-demo` держат прежние счётчики рестартов
(65 / 29, uptime 43 ч) и прежний исходник на диске.

Уехали ровно четыре коммита, все `apps/webapp`: `223192c` (зазор под стрелкой
«Назад»), `44268fb` (экран имени мерит клавиатуру от оболочки — та самая
«плохо работала кнопка ввода имени»), `03e2e3e` + `0916aef` (экран пола:
фотографии вместо рисунков, растворение с трёх сторон). Их блоки помечены
`Deployed` ниже.

**Собрано из изолированного `git worktree`, и это было обязательным, а не
осторожностью.** В рабочем дереве параллельная сессия писала приветственного
маскота — незакоммиченные правки `onboarding-route.ts`, `device-storage.ts`,
новый `mascot-welcome.ts` **и тот же `onboarding.css` / `onboarding.tsx`**, что
и целевые коммиты. `deploy-webapp.sh` собирает РАБОЧЕЕ ДЕРЕВО, поэтому обычный
запуск отправил бы недописанного маскота в прод. Worktree на `302b9ab`, сборка
и тесты там же (typecheck чист, **335 тестов / 35 файлов**, 0 failed).

**⚠️ Клиентская половина Premium намеренно ПРИДЕРЖАНА, и поэтому
задеплоенный бандл не соответствует ни одному коммиту.** Между якорем и HEAD в
`apps/webapp` лежат ещё два коммита — `3e6df5d` и `171861f`, — и первый меняет
первое преимущество на экране Premium на «Безлимитные свидания — каждое
свидание покрыто, без билета». Серверная половина этого НЕ задеплоена
(`grep -c myPremiumActive` на дроплете = 0 в `matches-service.ts` и
`ticket-gate.ts`), а `PREMIUM_FEATURE_ENABLED=true` и в проде, и в демо — то
есть бандл целиком повесил бы на экран, который просит денег, обещание,
которого гейт не выполняет. В worktree одиннадцать файлов
(`api.ts`, `premium.ts`, `referral-hint-react.tsx`, `ticket/*`, `tickets/*`)
возвращены к состоянию `57cb108`, и в собранном бандле первое преимущество —
прежнее «Free venue changes» / «Бесплатная смена места» (проверено грепом по
`premium-*.js`). Оба premium-блока остаются **PENDING целиком**: их клиент
поедет вместе с их сервером, а не раньше.

**Демо получило ТОЛЬКО бандл — `deploy-demo.sh` намеренно не запускался.** Он
синкает всё дерево, делает `db:push` и рестартит демо-бота, а между демо и HEAD
лежат ~20 коммитов серверного кода плюс изменение схемы (+62 строки,
`voice_prompts`) — это релиз, а не точечная правка. Вместо него две команды:
сборка с `VITE_API_BASE_URL=https://demo-api.gennety.com` и
`rsync -az --delete apps/webapp/dist/ …:/var/www/demo-app/`.

**⚠️ Гвард на изоляцию демо при этом НЕ отработал** (он живёт в
`deploy-demo.sh`). Здесь это безвредно — статический бандл не читает ни одного
секрета, — но всякий раз, когда демо обновляют в обход скрипта, проверка
`.env`-изоляции пропускается. Проверено вручную: 4 файла бандла ссылаются на
`demo-api.gennety.com`, **0** — на `dating-api.gennety.com`.

**⚠️ Код ответа НЕ доказывает, что ассет доехал.** Caddy настроен
`try_files {path} /index.html`, поэтому отсутствующий файл отдаётся как
**200 `text/html`** (39857 Б index.html), а не 404 — старые мультяшные
`male-DDj3esvp.webp` / `female-DH7gqlOJ.webp` бодро отвечали 200 уже после того,
как `--delete` снёс их с диска. Сверять надо `content_type` и размер:

```sh
curl -s -o /dev/null -w '%{http_code} %{content_type} %{size_download}\n' \
  https://dating-calendar.gennety.com/assets/male-DugSRqe3.webp
# 200 image/webp 43076 — доехало. text/html — файла нет, это подстановка SPA.
```

**Проверено после деплоя (замерено):** прод отдаёт `onboarding-4b3KIB91.js` —
хеш совпал с собранным; демо `onboarding-CDOLdXac.js` (другой хеш ожидаем —
в него запечён другой API base). Новые фотографии пола отдаются обоими хостами
как `image/webp`, 53004 Б и 43076 Б — ровно те байты, что в коммите; на диске
`/var/www/dating-app/assets/` осталась только новая пара. Рабочее дерево не
тронуто (правки маскота на месте), локальный `dist/` не указывает на демо, так
что следующий `deploy-webapp.sh` из основного дерева не может отправить
демо-бандл на боевой хост.

**Rollback:** пересобрать Mini App из чекаута на `57cb108` и раскатать тем же
путём на оба хоста. Откатывать больше нечего — ни схемы, ни env, ни флага, ни
серверного состояния.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — просьба о голосовом: короче, без невыполнимого совета, и с
указателем на кнопку пропуска (PRODUCT_SPEC §1.3b, VOICE_PROMPT_PRODUCT_SPEC
§4.1, DECISIONS.md).** **Нет изменения схемы Prisma, нет новых env, нет флагов,
нет изменения Mini App** (`apps/webapp` не тронут) — только бот и
`@gennety/shared`, так что полный деплой кода несёт всё целиком, плюс
`pnpm demo:deploy`.

Текст шага `voice_prompt` укорочен с пяти абзацев до трёх, предложение
рассказать историю убрано (в 15 секунд она не укладывается), и Telegram
дописывает отдельную строку «Пропустить — кнопка «Без голосового» ниже».

**Пять вещей, которые стоит знать до рестарта:**

- **`VOICE_PROMPT_ENABLED` в проде НЕ выставлен**, то есть шаг там инертен и
  правка ничего не меняет для живых пользователей — она уезжает заранее.
  Проверять на `@gennetytestbot` или в демо, где флаг включён.
- **⚠️ Дев-бот, скорее всего, работает не тем кодом.** Процесс стартовал 21.08 в
  17:08 и идёт без watch — то есть у него есть вопрос `voice_prompt`, но НЕТ
  хендлера с кнопкой пропуска (он приехал в 18:15). Перед проверкой перезапустить
  дев-бота, иначе кнопки не будет по причине, к этой правке отношения не имеющей.
  Косвенный признак того же: он просит 3 фотографии при `MIN_PHOTOS = 4`.
- **Новый ключ i18n `voicePromptSkipHint` × 5 языков**, аддитивно; ничего
  существующего не переименовано.
- **Строка с кнопкой уходит ТОЛЬКО в Telegram.** Общий текст вопроса
  `runAgentTurn` отдаёт нативному клиенту через `/v1/onboarding/interview`, где
  этой клавиатуры нет; поэтому `/v1/*` и OpenAPI не тронуты и iOS-репо править не
  нужно. Тест держит, что метка кнопки не просочилась в общий текст.
- **Демо покажет правку целиком** — шаг записи проходит каждый визитёр
  (DEMO_MODE.md); ветки в `demo/decide.ts` не нужно, шаг односторонний.

Preflight по этому изменению: typecheck чист, lint чист, тесты онбординга и
`@gennety/shared` зелёные. **Четыре мутации подтверждены красными по
отдельности**: снятая подсказка, метка кнопки в общем тексте, одна локаль с
30 секундами вместо 15, и возврат прежней пятиабзацной копии.

Проверка после деплоя — путь ничего не логирует, поэтому глазами: пройти
онбординг до шага записи и убедиться, что под сообщением есть кнопка «Без
голосового», а в тексте — строка, которая на неё указывает. Косвенно:

```sh
pnpm demo:deploy
# В базе демо/дева: у сообщения с просьбой обязаны быть кнопки.
#   select actions from chat_events
#    where summary ilike '%голосов%' order by created_at desc limit 1;
# actions = null означает, что уехал старый код (или процесс не перезапущен).
```

**Rollback:** откатить код и перезапустить, передеплоить демо. Откатывать больше
нечего — ни схемы, ни env, ни флага, ни состояния.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — питч ужимается с шести сообщений до четырёх, плюс починка разметки
заголовка (PRODUCT_SPEC §3.3 + §1.3b, DEMO_MODE.md, DECISIONS.md).** **Нет
изменения схемы Prisma, нет новых env, нет флагов, нет изменения Mini App**
(`apps/webapp` не тронут) — бот и `@gennety/shared`, так что полный деплой кода
несёт всё целиком, плюс `pnpm demo:deploy`.

Видео партнёра переезжает в тот же `sendMediaGroup`, что и карточки, а карточка
«Проверен» — в конец финального сообщения питча. Было: альбом → видео → питч →
«Проверен» → голосовое → вопрос. Стало: **альбом (карточки + видео) → питч (с
цитатой) → голосовое → вопрос.**

**Шесть вещей, которые стоит знать до рестарта:**

- **Заодно чинится живая проблема, не связанная с задачей.** На финальном
  сообщении питча никогда не было `parse_mode`, поэтому синергия-заголовок
  показывал `💎 *Синергия 88/99*` со звёздочками **буквально**, во всех пяти
  языках. Это самый заметный глазами эффект деплоя: звёздочки исчезают,
  «Синергия 88/99» становится жирной. Если после деплоя звёздочки на месте —
  уехал старый код.
- **`MATCH_CARD_FEATURE_ENABLED` в проде ВЫКЛЮЧЕН**, поэтому половина про видео
  в проде сегодня не исполняется вовсе: там работает классический fallback-путь,
  который и так слал фото с видео одним альбомом. То есть в проде видимая часть
  правки — только текстовая (цитата + жирный заголовок). Половину про альбом
  проверять на `@gennetytestbot` с включённым флагом.
- **В демо флаг включён, но у куклы нет видео** (`seed-demo-partners.mjs` пишет
  только фотографии), так что слот видео не исполняется и там. Демо подтвердит
  цитату и жирный заголовок — кукла верифицирована.
- **`sendVerifiedTrustCard` удалён**; при переполнении 4096 цитата уходит
  отдельным сообщением через `sendTrustCardOverflow`. Строка в логе
  `sendTrustCardOverflow failed` означает, что сработала страховка И упала
  отправка — по арифметике это недостижимо, так что появление такой строки
  стоит расследовать, а не списывать.
- **Два новых i18n-ключа** (`matchSynergyLabel` × 5 языков) и переписанный
  `matchSynergyHeader` — теперь чистый шаблон `💎 {label} — {reason}` без
  звёздочек. Обе записи внесены в allowlist'ы `i18n.test.ts` с причиной:
  шаблон одинаков во всех языках по построению.
- **`/v1/*` и OpenAPI не тронуты**, и это условие, а не совпадение: склейка
  делается над локальными `finalA`/`finalB`, а не над `pitchForA`/`pitchForB`.
  Правка вторых утекла бы в `SerializedMatch.pitchForMe`, и iOS отрисовал бы
  текст про верификацию внутри питча. iOS-репо трогать не нужно.

Preflight по этому изменению: typecheck чист по 5 проектам, lint чист,
**4569 тестов** (бот 3946 / shared 280 / webapp 343), 0 failed. **Три мутации
подтверждены красными по отдельности**: снятое дописывание видео роняет 4 теста
в `match-card/send.test.ts`, снятый cap на 10 — ровно 1, off-by-one в смещении
bold — 6 в `pitch-final-message.test.ts`.

Заодно у `services/match-card/` появились **первые в его истории тесты** — до
этого модуль был непокрыт полностью (`pitch.test.ts` мокал его целиком,
`matching.test.ts` гонял fallback).

Проверка после деплоя — счастливый путь ничего не логирует, поэтому глазами.
В проде дождаться ближайшего вечернего дропа и посмотреть на питч: звёздочек
быть не должно, цитата про проверку лица — в конце того же сообщения, а не
отдельным пузырём. Косвенно:

```sh
pnpm demo:deploy
pm2 logs gennety-bot --lines 200 --nostream | grep -E "sendTrustCardOverflow|\[match-card\]"
# Пусто = ни страховка, ни fallback карточек не срабатывали.
```

Сквозная (нужен `MATCH_CARD_FEATURE_ENABLED=true` и партнёр с видео) — на
`@gennetytestbot` через `scripts/dev-e2e-full-flow.mjs`: видео обязано прийти
последней плиткой альбома, а не отдельным сообщением; подпись «Имя, возраст /
✓ Подтверждён» — на первой карточке; медиа не пересылается.

**Rollback:** откатить код и перезапустить, передеплоить демо. Откатывать больше
нечего — ни схемы, ни env, ни флага, ни состояния.

---

**Deployed 2026-08-23 (was PENDING) — экран пола переходит на фотографии,
кнопки выше (PRODUCT_SPEC §1.3, DECISIONS.md).** Помечено по сверке, а не по
факту запуска деплоя из этой сессии: прод отдаёт `assets/male-DugSRqe3.webp` и
`assets/female-D_d_DDFC.webp`, **байт в байт совпадающие** с
`apps/webapp/src/gender/*.webp` (`c2772cd9…` / `6df40392…`), а его CSS содержит
`--fade-h`. То есть и фотографии, и трёхстороннее растворение живые.

**Нет изменения схемы Prisma, нет новых env, нет флагов и НЕТ
ИЗМЕНЕНИЙ СЕРВЕРА ВООБЩЕ** — диф это `apps/webapp/**` плюс документация. Путь
**Deploy Mini App Only** (`./scripts/deploy-webapp.sh`); рсинкать в
`/opt/gennety` нечего, **`pm2 restart` не нужен**. Плюс `pnpm demo:deploy`.

**Это замена ЖИВОГО арта, а не первый выкат.** Блок от 2026-08-20 помечен
`Deployed`, и прод это подтверждает: `onboarding-70-bgwTm.js` тянет
`male-DDj3esvp.webp` / `female-DH7gqlOJ.webp` — мультяшные портреты. То есть до
этого деплоя реальные пользователи видят рисованных людей, а следующим экраном
фотографии. Именно этот стык и чинится.

**Четыре вещи, которые стоит знать до редеплоя:**

- **Кнопки стали выше**: 3:4 вместо 88:100, то есть **232 против 196 CSS-px** на
  экране 390 при неизменной ширине. Проверено, что на узком экране (320x568)
  пара помещается вместе с заголовком.
- **Бандл онбординга: 95 КБ вместо прежних 92** — два WebP с прозрачностью
  (`male` 43 КБ, `female` 53 КБ). Формат не вкус: `ffmpeg` на этой машине собран
  без libwebp и `sips` webp не умеет, кодирует `@napi-rs/canvas` из `apps/bot`.
- **Ассеты — не кроп исходников, а посадка по замеренным ориентирам**
  (`~/Desktop/gennety-gender-avatars/prepare.mjs`, вне репозитория). Кропом эту
  задачу решить нельзя: при `cover` в коробке 3:4 видимая высота источника равна
  0.75 от ширины, поэтому подбородок девушки влезает только с >=80% ширины кадра,
  а фотоаппарат в её поднятой руке начинается на 82%. Подробности в DECISIONS.
- **Растворение теперь с трёх сторон, а не только снизу** (низ с 70%, бока по
  18%), и обе кривые сглажены вместо линейных. До этого силуэт упирался в левый
  и правый край кнопки прямой вертикалью. Верх намеренно не трогается.
- **Маска низа обязана оставаться ниже подбородка** — отдельный тест против
  `GENDER_ART_CHIN_PCT`. Скрипт подготовки лежит вне репозитория, так что ничто
  другое от рассинхрона арта и маски не страхует.
- **Заодно починен сломанный CSS-комментарий**, уехавший в прод 2026-08-20: он
  закрывался раньше времени, и остаток прозы парсился как CSS. На отрисовку не
  влияло, но каждая сборка светила тремя `css-syntax-error`. После правки их
  ноль — это и есть проверка.

Preflight по этому изменению: typecheck чист, lint чист, **343 теста вебаппа в 35
файлах** (0 failed, +1 новый), `vite build` чист. Гвард на маску подтверждён
красным: возврат её на 58% роняет тест.

```sh
./scripts/deploy-webapp.sh
pnpm demo:deploy
curl -s https://dating-calendar.gennety.com/onboarding.html \
  | grep -o '/assets/onboarding-[A-Za-z0-9_-]*\.js'
# Хеш обязан ОТЛИЧАТЬСЯ от onboarding-70-bgwTm.js — это мультяшная сборка.
# Затем глазами (дев-превью, ни Telegram, ни аккаунт не нужны):
#   http://localhost:5173/onboarding.html?preview=basics:gender&lang=ru&theme=dark
# Четыре вещи: (1) кнопки заметно выше квадрата; (2) в покое оба портрета
# монохромные; (3) по тапу цвет приходит у выбранного и НЕ приходит у соседнего,
# и экран не уезжает раньше, чем цвет доехал; (4) у девушки в кадре нет ни
# фотоаппарата, ни поднятой руки — если появились, уехал ассет, собранный кропом,
# а не посадкой по ориентирам.
```

**Rollback:** передеплоить Mini App с предыдущего чекаута и оттуда же
`pnpm demo:deploy` — это вернёт мультяшный вариант, который сейчас в проде.
Откатывать больше нечего: ни схемы, ни env, ни флага, ни серверного состояния.

---

**Deployed 2026-08-23 (was PENDING) — экран имени перестаёт схлопываться в верхнюю треть при открытии
клавиатуры (PRODUCT_SPEC §1.1, DECISIONS.md).** **Нет изменения схемы Prisma,
нет новых env, нет флагов и НЕТ ИЗМЕНЕНИЙ СЕРВЕРА ВООБЩЕ** — дифф это
`apps/webapp/**` плюс документация. Путь **Deploy Mini App Only**
(`./scripts/deploy-webapp.sh`); рсинкать в `/opt/gennety` нечего, **`pm2 restart`
не нужен**. Обязательно ещё `pnpm demo:deploy` — демо собирает свой бандл из того
же исходника.

`--kb-height` считался от `window.innerHeight` и пересчитывался только по
событиям `visualViewport`. На клиенте, который ресайзит WebView под клавиатуру,
`100dvh` место уже освободил — и поверх него ложилась ещё целая клавиатура.

**Четыре вещи, которые стоит знать до редеплоя:**

- **Меняется не одна поверхность, а все, кто вычитает `--kb-height`**: экран
  имени (`.ob-basics--name`) и карточки гейтов почты / телефона / города
  (`.gate-main`, `.gate-card`). Проверять надо обе — у гейтов был тот же
  латентный дефект, просто там он менее заметен.
- **Плавающая клавиатура (поведение самого iOS Safari) не тронута.** Замерено
  зондом на реальном рендере: в этом случае и старый, и новый код дают одинаковый
  экран. Меняется только путь, где клиент ресайзит WebView, — там старый код
  давал 388px из 554 доступных, новый 554.
- **Проверять надо на устройстве, а не в headless.** Расхождение двух вьюпортов
  там не воспроизводится само — его пришлось подделывать; это ровно то
  ограничение, которое запись 2026-08-18 назвала причиной не чинить вслепую.
- **Появился `ResizeObserver` на оболочке онбординга** — один, на весь Mini App,
  переживает всё время жизни страницы. Стоимости на кадр не добавляет: он не
  опрашивает, а срабатывает на изменение коробки, и его колбэк идёт через тот же
  rAF-коалессинг, что и события вьюпорта.

Preflight по этому изменению: typecheck чист, lint чист, **342 теста вебаппа в
36 файлах** (0 failed, +12 новых), `vite build` чист. Оба гварда подтверждены
красными на мутации: возврат к `window.innerHeight` и снятый `ResizeObserver`
роняют по тесту.

Проверка после редеплоя — состояние транзиентное и ничего не логирует, поэтому
глазами на телефоне (dev-превью клавиатуру не поднимает):

```sh
./scripts/deploy-webapp.sh
pnpm demo:deploy
curl -s https://dating-calendar.gennety.com/onboarding.html \
  | grep -o '/assets/onboarding-[A-Za-z0-9_-]*\.js'
# хеш обязан совпасть с ls apps/webapp/dist/assets/onboarding-*.js
# На телефоне: пройти регистрацию до экрана имени, тапнуть по полю. Имя и кнопка
# обязаны остаться по центру области НАД клавиатурой, а не уехать под шапку.
# Затем гейты почты/телефона/города — там та же проверка.
```

**Rollback:** передеплоить Mini App с предыдущего чекаута и оттуда же
`pnpm demo:deploy`. Откатывать больше нечего — ни схемы, ни env, ни флага, ни
серверного состояния.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — карта уведомлений §4.3 доезжает до приложения: «нет пары» + три
каденции напоминаний (PRODUCT_SPEC §3.1 / §3.5, ARCHITECTURE → APNs,
DECISIONS.md).** **Нет изменения схемы Prisma, нет новых env, нет флагов, нет
изменения Mini App** (`apps/webapp` не тронут) — только бот, так что полный
деплой кода несёт всё целиком, плюс `pnpm demo:deploy`. **Уезжает ОДНИМ
релизом с блоком 6.2 ниже** — решение основателя 2026-08-22.

Четыре типа, которых не существовало: `match.none` (нет пары в этот дроп),
`match.nudge` (3ч/10ч), `match.planning` (6ч/12ч), `match.deadline` (~2ч).
Восемь новых ключей i18n × 5 языков, аддитивно.

**Пять вещей, которые стоит знать до рестарта:**

- **Меняется, КОМУ уходит DM, а не только кто дополнительно получает пуш.**
  `telegramId > 0n` заменён на `telegramReachable` во всех четырёх местах, так
  что аккаунт, вошедший через Telegram и никогда не нажимавший Start,
  перестаёт получать DM — он его и не видел, просто рельса отчитывалась
  успехом (§1.1). `platform: null` при положительном id по-прежнему DM.
- **⚠️ Семантика `skipped` в no-match изменилась, и за цифрами стоит следить.**
  Раньше `mobile`-строка попадала в `skipped` и не пробовалась вовсе. Теперь
  она пробуется, и **`mobile` без пуш-токена даёт `failed` с откатом claim'а**:
  человеку действительно ничего не доехало. Следствие, которое легко не
  заметить — строка `NoMatchNotice` при откате не остаётся, поэтому недельный
  троттл (`famineNoticeIntervalMs`) для него не включается и попытка
  повторяется **каждый вечерний дроп**, а не раз в неделю. Ошибки в логе
  безвредны (claim идемпотентен), но шумят. `skipped` теперь означает ровно
  одно: недостижим ни по одной рельсе.
- **Счётчики в `[no-match-notify] done:` перераспределятся** между `skipped` и
  `failed`. Это не регресс, а следствие пункта выше — не сравнивать напрямую с
  прошлыми днями.
- **Ни один из четырёх типов не в `TIME_SENSITIVE_PUSH_TYPES`** и ни у одного
  нет кнопок; `services/apns.ts` не тронут вовсе.
- **Три каденции напоминаний в проде исполнить нечем**, пока дроп не создаст
  пару. Проверять на `@gennetytestbot` или в демо. `match.none`, наоборот,
  исполняется на ближайшем же вечернем дропе.

Preflight по этому изменению — **в изолированном `git worktree`**, потому что в
рабочем дереве параллельно шла чужая незавершённая работа (DECISIONS.md
2026-08-22): typecheck чист по 5 проектам, lint чист, `openapi:lint` valid
(9 warnings — базовая линия), **полный набор 4462 теста** (бот 3860 / shared
280 / webapp 322), 0 failed. Гварды подтверждены красным по отдельности: у
no-match три мутации (снятие `platform` из `select` роняет 1 тест, снятие
пуш-ноги — 6, снятие вердикта доставки — 5, из них **3 предсуществующих**), у
nudge пять (снятие пуш-рельсы — 18, счёт сообщений вместо людей — 3, снятый
`.catch` — 1, снятый гвард тихих часов — 2, возврат `stallReachableFor` в фильтр
рельсы планирования — 1).

Проверка после деплоя — счастливый путь ничего не логирует, поэтому смотрим
перераспределение счётчиков и отсутствие ошибок:

```sh
pm2 logs gennety-bot --lines 200 --nostream | grep -E '\[no-match-notify\]|\[match-nudge\]'
# Строка done: теперь может нести failed>0 там, где раньше был skipped.
psql "$DATABASE_URL" -c "select platform, count(*) filter (where push_token is not null) with_token, count(*) from users where status='active' group by 1;"
# platform mobile/both БЕЗ токена — это и есть строки, которые будут пробоваться
# и падать каждый дроп. Ноль таких = пункта ⚠️ выше можно не опасаться.
```

**Rollback:** откатить код и перезапустить. Откатывать больше нечего — ни схемы,
ни env, ни флага; восемь ключей i18n становятся мёртвым весом.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — обязательных фотографий четыре, а не три (`MIN_PHOTOS` 3 → 4,
PRODUCT_SPEC §1.3, DECISIONS.md).** **Нет изменения схемы Prisma, нет новых env,
нет флагов, нет изменения Mini App** (`apps/webapp` не тронут — он не собирает
фото вовсе) — только бот и `@gennety/shared`, так что полный деплой кода несёт
всё целиком, плюс `pnpm demo:deploy`.

Одна константа, но её читают коллектор, фотостадия, оба фото-менеджера,
активационный гейт §1.4, `/v1/me/photos`, контракт `ui_hint` и
`/v1/onboarding/interview.minPhotos`.

**Пять вещей, которые стоит знать до рестарта:**

- **Существующие аккаунты НЕ деактивируются, и это свойство кода, а не
  осторожность.** `persistOutcome` пишет `status` только в ветке активации, так
  что профиль с тремя фото остаётся `active` и в подборе. Замерено на проде
  перед правкой: 19 аккаунтов в онбординге с нулём фото, **1 в онбординге ровно
  с тремя**, **3 `active` ровно с тремя**, 1 `active` с шестью. Радиус — четыре
  аккаунта.
- **Единственный видимый эффект для живого аккаунта — рерун верификации.**
  Любая правка фото его запускает, и активный трёхфотный профиль получит
  `verifyPhotosBelowMinimum` («добавь ещё 1») при том, что он остаётся
  матчибельным. Ожидаемо; чинится одной фотографией. Строка в логе —
  `verified but below photo minimum`.
- **Один аккаунт в онбординге с тремя фото** упрётся в новый порог: если он ещё
  на фотостадии — бот попросит четвёртую, если уже за гейтом верификации —
  активация будет удержана до четвёртой. Оба состояния recoverable из карточки
  верификации («📷 загрузи другие фото»).
- **iOS править не нужно** — клиент рендерит `minPhotos` с сервера, а его
  локальный фолбэк уже `?? 4`. `/v1/*` и OpenAPI не менялись.
- **Демо-реплика теперь интерполирует число** из константы, так что
  `pnpm demo:deploy` обязателен: без него демо продолжит говорить «любые три
  картинки» строкой ниже бота, просящего четыре.

Preflight по этому изменению: typecheck чист по 5 проектам, lint чист, **полный
набор бота 3920 тестов / 254 файла + 280 shared, 0 failed**. Фикстуры, державшие
тройку литералом, переписаны на вывод размера набора из `MIN_PHOTOS` — иначе
следующее движение порога снова уронит их по одной.

Проверка после деплоя — счастливый путь ничего не логирует, поэтому по состоянию
и глазами на `@gennetytestbot`: пройти онбординг до фотостадии и убедиться, что
бот просит **4** и кнопка Continue появляется на четвёртой, а не на третьей.

```sh
pnpm demo:deploy
pm2 logs gennety-bot --lines 200 --nostream | grep 'below photo minimum'
# Строки здесь = активные аккаунты со старым набором тронули свои фото. Ожидаемо.
psql "$DATABASE_URL" -c "select u.status, coalesce(array_length(p.photos,1),0) photos, count(*) from users u left join profiles p on p.user_id=u.id where u.synthetic_at is null group by 1,2 order by 1,2;"
```

**Rollback:** вернуть константу в `3`, перезапустить, передеплоить демо.
Откатывать больше нечего — ни схемы, ни env, ни флага. Аккаунты, дошедшие до
четырёх фото за это время, откат переживают без изменений.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — демо-кукла может держать несколько живых матчей (DEMO_MODE.md,
DECISIONS.md).** **Нет изменения схемы Prisma, нет новых env, нет флагов, нет
изменения Mini App** (`apps/webapp` не тронут).

**Читать до деплоя: правка лежит в продовом модуле, но нужна только демо.**
Дифф трогает `services/match-engine.ts` — тот самый аллокатор, через который
идут четверговый дроп и платный Rematch. При этом с выключенным
`DEMO_MODE_ENABLED` поведение байт-в-байт прежнее (см. ниже), так что **прод
сегодня можно не трогать**: `pnpm demo:deploy` доносит фикс до демо, а прод
получит его ближайшим обычным релизом. Если деплоите прод — обычный путь:
Deploy Full Server Code → `pnpm db:drift-check` → `pm2 restart` →
`pnpm demo:deploy`.

Кукла в демо одна на пол, а матч создаётся продовым `createProposedMatch`, так
что пока один визитёр держал куклу, второй получал `allocator-refused` и
сообщение «я застрял». Матч в статусе `scheduled` сам не истекает — один
брошенный прогон держал куклу сутки.

**Пять вещей, которые стоит знать:**

- **С флагом выключенным не меняется НИЧЕГО, и это проверяемо.** Пустой
  `ignoreLiveMatchesFor` пересобирает `where` ровно как раньше, а
  `demoPuppetIdsAmong` не вызывается вовсе. Существующий гвард на форму
  продового запроса (`match-engine-eligibility.test.ts`) остался зелёным без
  единой правки — это и есть доказательство.
- **`match-engine.ts` теперь импортирует `demo/config.js` и `demo/partners.js`**
  на загрузке модуля, хотя в проде их не вызывает. Тот же приём, что уже есть у
  `liveness-flow.ts` с `demo/verification.js`; цикла нет (проверено:
  `embedding-refresh` и `ticket-wallet` обратно в match-engine не импортируют).
- **Застрявшее состояние лечится само.** Матч, который держит куклу, остаётся
  как есть — следующий визитёр просто получает её параллельно. Руками ничего
  чистить не надо.
- **Новый гвард — `services/match-engine-demo-puppet.test.ts`**, подтверждён
  красным двумя мутациями: снятие демо-ветки роняет 2 теста, применение
  исключения только к одному из двух запросов eligibility — 1. Вторая мутация
  несущая: `loadEligibleUsersForIds` делает ДВА запроса (кулдаун и «никогда не
  матчился»), и половинчатая правка чинит демо молча наполовину.
- **Строка `puppet already occupies live match` больше не пишется** — драйвер
  перестал считать это причиной, потому что причиной оно быть перестало. Теперь
  такая строка может относиться только к ВИЗИТЁРУ.

Preflight по этому изменению: typecheck чист, lint чист, **полный набор бота
254 файла / 3920 тестов, 0 failed**. Прогон делался в **изолированном
`git worktree`**: в общем дереве в тот момент лежала чужая незакоммиченная
правка `MIN_PHOTOS` 3→4, дававшая 13 падений в тестах верификации и фото —
к этому изменению отношения не имеющих.

Проверка после деплоя — счастливый путь ничего не логирует, поэтому смотрим
отсутствие отказа:

```sh
pnpm demo:deploy
ssh root@167.172.178.229 'pm2 logs gennety-demo --lines 200 --nostream | grep -E "already occupies|giving up on pitch"'
# Пусто = никто не упирается в куклу.
```

Сквозная — та, ради которой всё делалось: пройти регистрацию в демо со второго
аккаунта, пока первый держит свидание. Анкета обязана прийти.

**Rollback:** откатить код и передеплоить демо. Откатывать больше нечего — ни
схемы, ни env, ни флага, ни состояния; откат возвращает одноместное демо.

---

**Deployed 2026-08-23 (was PENDING) — зазор между стрелкой «Назад» и кнопкой «Дальше» в онбординге
(DECISIONS.md).** **Нет изменения схемы Prisma, нет новых env, нет флагов и НЕТ
ИЗМЕНЕНИЙ СЕРВЕРА ВООБЩЕ** — дифф это `apps/webapp/src/onboarding.css` плюс
документация. Путь **Deploy Mini App Only** (`./scripts/deploy-webapp.sh`);
рсинкать в `/opt/gennety` нечего, **`pm2 restart` не нужен**. Обязательно ещё
`pnpm demo:deploy` — демо собирает свой бандл из того же исходника.

Одно число: `.howitworks-actions` gap 0.7rem → 1rem. Три вещи, которые стоит
знать до редеплоя:

- **Меняются ДЕВЯТЬ экранов, а не один** — три «как это работает» и шесть
  «Подробнее»: это одно общее правило (см. DECISIONS.md, почему его нельзя
  разводить по поверхностям).
- **Исходная жалоба была про геометрию, а причина тональная.** Замерено: до
  правки обе строки совпадали до пикселя (стрелка x=41.4, пилюля x=108.6, зазор
  11.19px на 390×844). Тесно читается на СВЕТЛОЙ теме, где пилюля «как это
  работает» тёмная и стоит вплотную к графитовой стрелке.
- **Пилюля ужимается, а не переносится, на узком экране.** Она `flex-shrink: 1`
  при `width: min(100%, 15rem)`; на 320px после правки ей остаётся ~219px против
  ~164px, которые занимает «ПОДРОБНЕЕ» с паддингами. Запас есть, но следующая
  прибавка к зазору его тратит.

Preflight по этому изменению: typecheck вебаппа чист, **327 тестов вебаппа
зелёные**.

Проверка после редеплоя — строка транзиентная и ничего не логирует, поэтому
глазами (и по хешу бандла, а не по коду 200):

```sh
./scripts/deploy-webapp.sh
pnpm demo:deploy
curl -s https://dating-calendar.gennety.com/onboarding.html \
  | grep -o '/assets/onboarding-[A-Za-z0-9_-]*\.js'
# хеш обязан совпасть с ls apps/webapp/dist/assets/onboarding-*.js
# Дев-превью, обе темы (два тапа «Дальше» доводят до стрелки):
#   http://localhost:5173/onboarding.html?preview=intro:2&lang=ru&theme=light
#   http://localhost:5173/onboarding.html?preview=intro:2&lang=ru&theme=dark
# Затем «Подробнее» — на шести экранах разбора зазор обязан быть ТАКИМ ЖЕ.
```

**Rollback:** передеплоить Mini App с предыдущего чекаута и оттуда же
`pnpm demo:deploy`. Откатывать больше нечего — ни схемы, ни env, ни флага, ни
серверного состояния.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — Voice Prompts (PRODUCT_SPEC §1.3b, VOICE_PROMPT_PRODUCT_SPEC.md,
DECISIONS.md ×3).** Ships **DARK** — `VOICE_PROMPT_ENABLED` is unset in
`/opt/gennety/.env` and stays unset in this deploy. **No Mini App change**
(`apps/webapp` untouched) — but it needs an **additive `db:push` BEFORE the
restart**, a **new Supabase bucket**, and one **`.env.demo`** line, so the
sequence is: create the bucket → Deploy Full Server Code → `db:push` →
`pnpm db:drift-check` → `pm2 restart` → `pnpm demo:deploy`.

One new table, `voice_prompts`, is SELECTED on every pitch dispatch and on every
embedding refresh, so a DB missing it throws `P2022` on the first drop after the
restart — the PM2 crash-loop this file warns about. Verify additive first
(expect one `CREATE TABLE`, one unique index, one FK, **zero `DROP`**):

```sh
export DATABASE_URL="$(sed -n 's/^DATABASE_URL=//p' .env | tail -1 | tr -d '"')"
pnpm --filter @gennety/db exec prisma migrate diff \
  --from-schema-datasource prisma/schema.prisma \
  --to-schema-datamodel prisma/schema.prisma --script
pnpm --filter @gennety/db db:push
pnpm db:drift-check   # must exit 0 before pm2 restart
```

**Create a PRIVATE `voice-prompts` bucket** in the production Supabase project
(and `voice-prompts-demo` in the demo one). **✓ Prod: created 2026-09-21**
(Storage API, `public=false`; it did not exist until then). Demo not checked. Nothing writes to it while the flag
is off and nothing on the Telegram rail ever writes to it at all — a
Telegram-recorded prompt is a `file_id` and Telegram is its store — but
`SUPABASE_VOICE_BUCKET` defaults to `voice-prompts`, and account deletion
now issues a delete against it on every erasure. A missing bucket makes that
call fail, and a failed storage phase **blocks the deletion** by design.

**⚠️ Since 2026-08-29 this block also carries a change to the LIVE photo stage,
which is NOT dark** (PRODUCT_SPEC §1.3, DECISIONS.md). The chat's bottom reply
keyboard has one owner now (`services/reply-panel.ts`, renamed from
`photo-stage-panel.ts`), because the old teardown had no carrier and the
"🗂 Мои фото" panel survived into the verification card and the main menu. With
`VOICE_PROMPT_ENABLED` unset the photo panel behaves byte-for-byte as it does
today — that is what `reply-panel.test.ts`'s legacy-upgrade and feature-off
cases pin — but two things are worth knowing at the restart:

- **Every session mid-photo-stage at restart is upgraded, not orphaned.**
  `SessionData` is JSON in `bot_sessions` and survives the deploy; a row written
  before this reads `replyPanel: null` plus the deprecated
  `photoStagePanelShown: true`, and the first sync reads that pair as "photos"
  and clears the old flag. Skipping that upgrade would leave those users a
  panel nothing can ever remove — the exact failure being fixed.
- **`session.photoStagePanelShown` stops being written.** It stays in the type
  for the upgrade above and nothing else; a new step that wants the bottom
  keyboard adds a value to `ReplyPanel`, never a second flag.

Also new here, and only reachable once the flag is on: the step no longer ends
at the recording (founder decision — re-record, drop, or **✅ Done**), so
`markOnboardingField` moves to the exit and this step's `dwellMs` starts
including the review loop. Record the cutover date before comparing
`GET /admin/analytics/onboarding-funnel` across it.

**Seven things worth knowing before the restart:**

- **With the flag off, nothing changes at all, and that is checkable.** The
  bottom panel is gated on `isAwaitingVoicePrompt`, which reads the flag first,
  so a stale `expectingVoicePrompt` on an old session cannot raise it. The
  collector marks `voice_prompt` complete+skipped — the same masking
  `ai_memory` already uses — so the canonical order stays `photos → complete`.
  The pitch sender returns before touching Telegram, `/v1/me/voice-prompt`
  404s, and `SerializedMatch.partnerVoicePrompt` is null. The full suite passes
  identically either way.
- **`voiceHandler` gains an early return, and it is live REGARDLESS of the
  flag** — the predicate reads the flag first, so with it off the branch is
  unreachable. Worth stating because that handler sits ahead of every router
  and touches every voice note in the product; the regression tests for both
  guards were confirmed red before green.
- **Flipping the flag on adds a step to a LIVE onboarding funnel.** Watch
  `GET /admin/analytics/onboarding-funnel` for the `voice_prompt` step
  afterwards — a skip rate is expected and fine, a drop-off is not.
- **It also adds a Whisper + a moderation call per recording**, and per
  re-record. A 15-second Opus clip is a cheap Whisper call, not a free one.
- **`GET /v1/matches/current` gains one relation on both sides** plus a signed
  URL when the partner has a stored clip. No new query.
- **Deletion now deletes from a fourth bucket.** `collectOwnedPaths` covers
  `storagePath`, and the path is written `${userId}/…` so that filter matches
  it — a miss there is silent, which is why it has a test.
- **Nothing exercises the pitch half until a pair matches.** Verify on
  `@gennetytestbot` (`VOICE_PROMPT_ENABLED=true` is already in
  `.env.local.example`), or in the demo, where the recording step runs on every
  walkthrough — the puppet has no prompt, so playback is deliberately never
  shown (DEMO_MODE.md).

Preflight for this change: typecheck clean across 5 projects, lint clean,
**full suite green**, `openapi:lint` valid, and the Swift generator run in the
iOS repo emits **zero** `Schema "null" is not supported … skipping` lines —
that is the gate for a contract change, not `openapi:lint` (DECISIONS
2026-08-10).

Post-deploy check — with the flag off the correct answer is 404, which is also
the proof the route is mounted:

```sh
curl -s -o /dev/null -w '%{http_code}\n' https://dating-api.gennety.com/v1/me/voice-prompt
# 404 = mounted and correctly inert. 401 = the flag is ON (auth ran first).
psql "$DATABASE_URL" -c "select count(*) from voice_prompts;"
# Table exists and is empty. "relation does not exist" = db:push did not run.
```

**Post-deploy check for the panel half, which is NOT gated and cannot be seen
from a log:** walk the photo stage on `@gennetytestbot` (or the demo). The
"🗂 Мои фото" panel and its placeholder must appear exactly as they do today —
that is the regression control — and tapping **Continue** must take the chat's
bottom keyboard away in the same message, leaving a default input placeholder,
not "Пришли ещё фото". With `VOICE_PROMPT_ENABLED=true` on that bot the panel
must SWITCH to "Без голосового" rather than disappear and come back.

**Rollback:** unset the flag and restart — the voice half goes inert with no
code change, but note the panel half does NOT: it is live on the photo stage
either way, so rolling that back means reverting the code. What a revert costs
across the session boundary, traced rather than assumed: a session raised by the
new code carries `replyPanel: "photos"` and `photoStagePanelShown: false`, which
the old code reads as "no panel up" — so it re-sends the keyboard once, and
Telegram replaces it with an identical one. One redundant send, not a stuck
panel. (A session parked in the VOICE step would keep its keyboard, but that
state is unreachable while the flag is unset, and the old code never removed it
there either.) The additive table can stay (nothing reads it
once the code is gone). The bucket can stay either way.

---

**Deployed 2026-09-22 (was PENDING; сводный выкат `28313fb6`) — Premium покрывает свой билет: безлимитные свидания (PRODUCT_SPEC
§3.5b + §3.8, DECISIONS.md `84f5aa6`/`c59f583`).** **Нет изменения схемы
Prisma, нет новых env, нет нового флага** — но правки есть и в `apps/webapp`,
поэтому релиз не только серверный: Deploy Full Server Code →
`pnpm db:drift-check` → `pm2 restart` → `./scripts/deploy-webapp.sh` →
`pnpm demo:deploy`.

**⚠️ Клиентская половина этого блока НЕ уехала с Mini App-деплоем 2026-08-23**
— одиннадцать файлов `apps/webapp` были намеренно возвращены к `57cb108`,
потому что экран Premium иначе обещал бы безлимитные свидания при
неразвёрнутом сервере. Блок пендится целиком: клиент и сервер едут одним
релизом.

Схемы нет намеренно и это не упущение: «слот закрыт подпиской» выражается уже
существующим `Match.ticketPaid{A,B}`, а «чем именно» — строкой
`TicketLedger.reason`, которая в Prisma обычный `String`, не enum. Ни `db:push`,
ни миграции, ни бэкапа.

**Шесть вещей, которые стоит знать до рестарта:**

- **`TICKET_FEATURE_ENABLED=true` и `PREMIUM_FEATURE_ENABLED=true` в проде, то
  есть путь живой.** Но подписчиков в проде **ноль** (`premium_until` не
  выставлен ни у кого), а свиданий за всю историю тоже ноль — так что первое
  исполнение будет первым в принципе. Проверять на `@gennetytestbot`, а не
  ждать сигнала из прода.
- **Путь БЕЗ подписки не меняется вообще**, и это проверяемо: 27 существующих
  тестов гейта проходят без единой правки, а premium-ветка охраняется проверкой
  по уже загруженной строке — пара без подписки не платит даже лишним запросом.
- **Появляется новая причина в `ticket_ledger`: `premium_gate`, delta 0.**
  Читатели, фильтрующие движения кошелька по знаку дельты, её не увидят; те,
  что группируют по `reason`, увидят новую строку. Это и есть метрика «окупает
  ли себя подписка».
- **Новое событие в логе:** `[ticket-analytics] premium_gate_settled`. Ноль
  строк при живых подписчиках = премиум-закрытие не работает.
- **Карточка билета для пары, где оба с Premium, уходит БЕЗ кнопки** и с другой
  копией (`ticketCardCaptionPremium`, 5 локалей). Это ожидаемо: платить нечего,
  а durable-вход в свидание — хаб «Моё свидание».
- **На экране оплаты появляется контрфакт для НЕподписчика** — тихая стеклянная
  строка «С Premium твой билет бесплатный», ведущая на экран подписки. Только
  на экране оффера: на экране покрытия спутницы деньги идут за ЕЁ билет,
  который Premium не покрывает, и та же строка там была бы ложью о кнопке под
  ней. **Не уходит в `/v1/*` вовсе** — на iOS `premium_monthly` сейчас нельзя
  купить в принципе (группа подписок не отправлена на ревью), так что апселл
  там вёл бы к товару без пути покупки.
- **`/v1/matches/{id}/ticket-gate` отдаёт новое поле `myPremiumActive`**
  (аддитивно, OpenAPI обновлён в том же коммите). Клиентская задача заведена в
  `~/Desktop/Gennety-iOS/IMPLEMENTATION_PLAN.md` §7.2; без неё механика на iOS
  всё равно работает — не хватает только плашки.

Preflight: typecheck чист по 5 проектам, lint чист, **4522 теста** (бот 3915 /
shared 280 / webapp 327), 0 failed, `openapi:lint` valid. **Семь гвардов
подтверждены красным по отдельности** — снятая проверка активности подписки,
снятый guard открытого гейта, календарь впереди карточки, списание билета из
кошелька, сохранённая клавиатура при обоих премиум, покрытие спутницы по
удвоенной цене и оно же из кошелька в два билета.

Одна ловушка, на которую я сам наступил и которая стоит внимания при правках
порядка: `invocationCallOrder` фиксирует момент ВЫЗОВА, а не разрешения
промиса. Рассылка карточек — это цикл, создающий промисы, и общий `await`
после него, поэтому проверка порядка «карточка → календарь» через
`invocationCallOrder` зелёная даже при переставленном коде. Гвард переписан на
реальный порядок доставки.

Проверка после деплоя — счастливый путь тихий, поэтому смотрим на появление
события и отсутствие ошибок:

```sh
pm2 logs gennety-bot --lines 200 --nostream | grep -E "premium_gate_settled|premium ledger row failed"
psql "$DATABASE_URL" -c "select reason, count(*), sum(delta) from ticket_ledger group by 1 order by 2 desc;"
# premium_gate со sum(delta)=0 = подписка закрывает слоты и ничего не тратит.
psql "$DATABASE_URL" -c "select count(*) from users where premium_until > now();"
# 0 = проверять нечем, иди на @gennetytestbot.
```

Сквозная — на dev-боте: довести пару до взаимного мэтча в трёх конфигурациях
(никто / один / оба с Premium) и убедиться, что в третьей карточка «Взаимно»
приходит **без кнопок** и календарь следует ЗА ней, а не наоборот.

**Rollback:** откатить код, перезапустить, передеплоить Mini App и демо.
Откатывать больше нечего — ни схемы, ни env, ни флага. Уже закрытые подпиской
слоты остаются закрытыми, и это правильное состояние: оплаченный слот не
отзывается.
