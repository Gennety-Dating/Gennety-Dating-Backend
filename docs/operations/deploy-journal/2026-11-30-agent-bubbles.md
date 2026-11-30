<!-- WHEN_TO_READ: You need to know how the app chat agent's short bubbles (`rebubble`, «How replies look here») reached production, or how it was checked there. -->

# 2026-11-30 — production file-scoped `834423f9`: the app chat agent texts in a few short bubbles

The founder approved the deploy in chat («Да, выкатывай»).

1. What shipped: `834423f9` (the `b61336f2` branch rebased onto `8197180c`, docs only in between). See decision `2026-11-30-agent-bubbles.md`.
   - `CHAT_ADDENDUM` «How replies look here»: a small moment gets one short bubble, a real one normally three (take, why, next), one thought per bubble under about 140 characters.
   - `personaFor("app")` no longer says «default to TWO»; Telegram is unchanged.
   - New `reply-bubbles.ts`: `rebubble` cuts a long bubble at the sentence break nearest its middle, up to three bubbles, applied in `finishReply`.
2. Checks before the sync:
   - The production `chat-agent.ts` and `prompt-builder.ts` were byte-identical to `8197180c` (the commit's parent); `reply-bubbles.ts` did not exist there.
   - Tests: `reply-bubbles`, `prompt-builder` and the `chat-agent*` files, 188 of 188. Bot typecheck: 0 errors.
3. Sync: file-scoped, `rsync -azc --files-from` with the five `apps/` files of the commit (`chat-agent.ts`, `prompt-builder.ts`, `reply-bubbles.ts`, `reply-bubbles.test.ts`, `scripts/bubbles-eval.ts`). Nothing else was sent; `.env*`, `keys/` and backups were not touched.
4. Not needed: no migration, no env, no dependency, no Mini App build, no iOS build (`ChatReplySplitter` already shows each blank-line block as its own bubble, at most three).
5. Runtime: `pm2 restart gennety-bot --update-env` → online, uptime 21 s; `https://dating-api.gennety.com/v1/ping` → `{"ok":true}`. The error log after the restart held only the long-standing Google Places photo 403 and the CARTO key notice, both present before.
6. Not checked on production: real replies. Reading users' chat messages is not allowed; the founder checks it in their own app chat. The offline measurement is in the decision (10 scenes × 2 runs: 1.9 → 2.7 bubbles on substantive turns, single-bubble 13 % → 0 %).

```bash
# rerun the measurement (from apps/bot)
EVAL_ENV_DIR="<backend checkout with .env>" node_modules/.bin/tsx scripts/bubbles-eval.ts --runs=2
```
