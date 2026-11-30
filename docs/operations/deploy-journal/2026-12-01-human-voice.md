<!-- WHEN_TO_READ: You need to know how the «human voice» agent change (greeting guard, 1/2/3 bubble rhythm on both surfaces, chips as the norm) reached production, or how it was checked there. -->

# 2026-12-01 — production file-scoped `9f0419c1`: human voice — a hello is a hello, chips are the norm, one bubble rhythm on both surfaces

The founder asked for the deploy in chat («задеплой 9f0419c»).

1. What shipped: code commit `9e616728` (`9f0419c1` on top is docs only). See decision `2026-11-30-agent-bubbles.md` → «Human voice» and the pending block it came from.
2. Checks before the sync:
   - All 24 `apps/`, `packages/` and `openapi/` files the change touches were byte-identical on production to `834423f9` (the previous deploy); `agent-greeting.ts` and `reply-rhythm.ts` did not exist there.
   - Tests: `reply-bubbles`, `suggested-replies`, `menu-agent`, `prompt-builder`, `prompt-surface`, `chat-agent*`, `pulse/replies`: 17 files, 358 of 358. Bot and shared typecheck: 0 errors.
   - Not run: `eval:chat` and `bubbles-eval.ts` (they need a model key, which this Mac's checkout does not hold).
3. Backup: the 22 production files that existed were copied to `/root/deploy-backups/2026-12-01-9f0419c/` on the droplet.
4. Sync: file-scoped, `rsync -azc --files-from` with those 24 files; checksums on production matched the local `9f0419c1` afterwards. Nothing else was sent; `.env*`, `keys/` and backups were not touched.
5. Not needed: no migration, no env, no dependency, no Mini App build, no iOS build. `@gennety/shared` is loaded from `src/` by tsx, so the two new shared files needed no build step.
6. Runtime: `pm2 restart gennety-bot --update-env` → online, restart count unchanged at 20 after the restart; admin API on 3100, `/v1/*` on 3101, `Bot @gennetybot started`; `https://dating-api.gennety.com/v1/ping` → `{"ok":true}`. The error log held only the long-standing Google Places photo 403 and the CARTO key notice.
7. Not checked on production: real replies (reading users' chats is not allowed). The founder's live check: «привет» in Telegram and in the app (day and after midnight), «я спать», a dating question; then `[bubbles]` / `[replies]` in the log and the two Pulse metrics from the next rollup.

```bash
ssh root@167.172.178.229 'pm2 logs gennety-bot --lines 500 --nostream | grep -E "\[bubbles\]|\[replies\]"'
# rollback: copy the backup back and restart
ssh root@167.172.178.229 'cd /root/deploy-backups/2026-12-01-9f0419c && cp -a . /opt/gennety/ && rm /opt/gennety/packages/shared/src/agent-greeting.ts /opt/gennety/packages/shared/src/reply-rhythm.ts && pm2 restart gennety-bot --update-env'
```
