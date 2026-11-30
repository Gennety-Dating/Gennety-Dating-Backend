<!-- WHEN_TO_READ: You touch how the chat agent shapes its replies on either surface — the bubble rhythm in `BASE_PERSONA` / «How replies look here» in `CHAT_ADDENDUM`, `reply-bubbles.ts` (`rebubble`, `shapeReply`, the greeting guard), the agent concept's greeting / goodbye rules, the suggested-reply chips (when they show, the night exit, the ignored pause) — or someone asks why the agent says goodbye to a «привет», answers in one bubble, or why chips are missing. -->

# 2026-11-30 — the app chat agent texts in a few short bubbles and unfolds its thought

**Kind:** founder request (iOS chat, 2026-11-30): «хотел бы, чтобы это
выглядело более человечно за счёт того, что он бы разбивал свои сообщения по
несколько штук… сейчас он преимущественно общается одним пузырём, и часто
слишком кратко — сложно дальше продолжить диалог, он не раскрывает свою мысль.
Но не супер развёрнуто: где-то краток, а где от него требуется — сам понимает,
что сейчас задача объясниться и дать конкретные аргументы».

**Why it looked the way it did.**
1. The persona says «default to TWO» bubbles of 1–2 short sentences, and the
   app addendum allowed «up to three sentences each». The model took the
   larger of the two: two packed bubbles, often paragraph-long, opened with
   «понимаю…» and padded with context nobody asked for (the next batch date,
   an empty profile field).
2. The app splits a reply only at blank lines (`ChatReplySplitter`, at most
   three). A packed bubble stays one bubble, however long.
3. Production replies could not be counted: reading users' chat messages on
   production was refused (rightly). The live eval below is the evidence; the
   founder's own chat is the check on the real thing.

**Decision.**
1. «How replies look here» in `CHAT_ADDENDUM` is rewritten. The agent first
   decides what the message calls for. A small moment (greeting, thanks,
   goodbye, yes/no, a time or fact) gets one short bubble, two at most. A real
   moment (a dating question, how this works, a doubt, a choice, «а если…»,
   something they shared, a bad day) normally gets three: the take; why — the
   concrete reason, a detail from their situation, an example; what it means
   next — the move, the exact line, an honest read. One thought per bubble,
   one or two short sentences, under about 140 characters. No «понимаю»
   opener, no context padding; leave them a take they can answer rather than
   a question tacked on (the concept's «don't hook» still holds). One worked
   example (liked stories, write first?) — deliberately not one of the eval
   scenes.
2. `personaFor("app")` no longer carries «default to TWO»; it points to the
   app's own rules. Telegram's persona is unchanged byte for byte.
3. `rebubble` (`reply-bubbles.ts`) runs in `finishReply`: a bubble over 140
   characters with more than one sentence is cut at the sentence break nearest
   its middle, longest first, until the reply has three bubbles. Never inside
   «…» or "…", never after a colon, never after a one- or two-letter word or a
   number with a dot («т. е.», «19.00»), never in a block with line breaks (a
   list), never leaving a half under 45 characters. The reply is stored as
   split, so the model reads its own past replies back in short bubbles.
4. `scripts/bubbles-eval.ts`: ten app scenes (14 substantive turns, 4 light,
   × 2 runs), the live prompt assembly without tools, bubbles counted the
   way the app cuts them, a judge model per reply (human feel, depth for the
   moment, easy to reply to). `--raw` measures the model without `rebubble`.

**Measured** (`gpt-6-luna`, judge `gpt-6.1-sol`, two runs each):
1. Before: substantive turns 1.92 bubbles, 304 chars, judge «too short» 3 of
   24, human 3.54, continuable 3.58; light turns 1.13 bubbles.
2. Rules only (v3): 2.29 bubbles, 284 chars, «too short» 0 of 24.
3. Rules + `rebubble` (shipped shape): 2.67 bubbles, 278 chars, single-bubble
   substantive replies 0 %, «too short» 1 of 24, human 3.63, continuable 3.42;
   light turns still 1.13 bubbles, ~80 chars.
4. The judge's human/continuable scores moved within noise (±0.3 at n = 24):
   they punish product-speak in the content more than they reward the shape.
   Not a quality regression; not proof of a gain either.

**Consciously not done.**
1. The iOS ceiling stays three bubbles (founder 2026-09-05, «до 3»); a fourth
   would glue into the third. Raising it is the founder's call.
2. Telegram is untouched: the request is about the app's chat.
3. «привет» still answers with the next batch time — that is the concept's
   rule 7 («a short, light answer with what is coming for them»), not this
   task.
4. No change to the model, temperature or the 1000-token ceiling.


---

## Human voice — a hello is a hello, chips are the norm, a bubble rhythm on both surfaces (2026-11-30)

**Kind:** founder request after his own test, 2026-11-28; all three fixes
approved in chat («Да, всё»). Principle in his words: the agent talks like a
normal person, not like an agent; its agency comes only from the actions and
tools it uses. Root causes read at `main` `a686bd25`; built on top of the
bubbles entry above (`834423f9`), which was already on production.

**What the founder saw.**
1. «привет» → «Привет, следующий поиск пары тогда-то… Спокойной ночи, если уже
   собираешься спать». Nothing to answer. Cause: `CONCEPT_RULES` rule 7 told
   the agent to answer a bare «привет» with «what is coming for them» and no
   question; rules 2 and 8 listed «go to sleep» as a next step; rule 6 said to
   end on a point, never a question; the night clock line said «let them
   sleep».
2. «На сегодня всё» under replies, other chips rare. Cause: the exit joined
   the set after 12 turns / 30 minutes / from 23:00 (first at night); the
   chips prompt said «Most replies get no chips» and show=false when unsure;
   answers needed a closing question that rule 6 discouraged; two ignored
   sets switched chips off for the whole chat (in Telegram for good; in the
   app, by a counting quirk, for one reply); a 2.5 s model cap.
3. One big bubble. Cause: Telegram's persona said «default to TWO», the app's
   addendum asked for «normally THREE» packed bubbles, and Telegram's own
   splitter cut at 90 characters into two at most — two different rhythms.

**Decision.**
1. Concept rules (`packages/shared/src/agent-concept.ts`, one text for both
   surfaces, appended to Telegram's and the app's prompt alike):
   - rule 6 splits «don't hook them» from «let them go»: a hook is a menu, a
     topic opened to keep them, a question for its own sake; a living
     conversation with one real question is not a hook;
   - rule 7 «let them go» applies only when THEY leave («пока», «спасибо,
     всё», «я спать», «пойду»); a greeting at any hour is the start of a talk;
     never a sign-off to an opening;
   - new rule 8: a bare greeting gets a friend's hello — one thread from
     their life (date ahead, last talk, profile) and one real question when it
     fits; the next matching cycle only when asked or within ~24 h;
   - new rule 9: «спокойной ночи» / «иди спать» only in answer to them being
     tired or going to bed, or deep at night after a long circling chat;
     «go to sleep» left the list of next steps in rule 2;
   - the night clock line: a hello at night is still a hello.
2. Persona (`BASE_PERSONA`, both surfaces): one «Human voice» line — talk
   like a person; agency only through actions and tools; no system phrasing
   («следующий поиск пары запланирован»); product facts only when they matter
   to them now. The bubble rule becomes a rhythm by turn type: ONE bubble for
   a short reaction, «ок», thanks, a goodbye, a fact, anything under ~60
   characters; TWO by default (reaction, then substance); THREE for advice
   with a concrete step (reaction, view, step or ready line). `CHAT_ADDENDUM`
   points to that rhythm («1–2 sentences each, usually two bubbles»); its
   «normally THREE» for every real moment (entry above) is replaced, and its
   «"hi": say what is coming for them» line now says a friend's hello, never
   a sign-off or a status report. The Telegram baseline fixture was
   re-recorded; it differs only in those persona lines.
3. One post-processor on both surfaces, `shapeReply`
   (`apps/bot/src/services/reply-bubbles.ts`), before the reply is stored and
   sent (app: `finishReply`; Telegram: the turn's final assistant message in
   `runMenuAgentTurn`):
   - greeting guard: when the person's turn is a bare opening
     (`isGreetingTurn`, five languages, a goodbye is never an opening) every
     sentence carrying a sign-off (`SIGNOFF_PHRASES`, five languages; «пока»
     and «до завтра» deliberately absent — «пока нет пары») is dropped. Chosen
     over a regeneration: deterministic, no second model call, no latency. A
     reply that is nothing but a sign-off is kept and logged;
   - `rebubble` as before (over 140 characters with 2+ sentences, cut at the
     middle sentence break, up to three; never in quotes, after a colon or an
     abbreviation, in a list) and now never inside a URL; Telegram's
     `splitReplyIntoBubbles` uses it too instead of its own 90-character
     two-way split;
   - a reply under 60 characters in several blocks becomes one bubble;
   - `[bubbles] surface=… count=… chars=…` per reply.
4. Pauses: Telegram already sent «typing…» and waited between bubbles; the
   wait is now 0.6–1.5 s by length (`REPLY_RHYTHM`, shared constants). The
   app: the server returns the whole reply in one JSON response and does not
   pace; whether `ChatReplySplitter` staggers the bubbles on the client could
   not be checked (the iOS repository was not reachable from this session).
   The client is not changed.
5. Chips (`suggested-replies.ts`, shared `SUGGESTED_REPLIES`):
   - the norm: the prompt says most replies get chips; none only for quiet,
     safety, leaving or a card; target 60–70 % of replies;
   - `clarify` is a continuation in the person's voice towards action
     («Помоги написать ему», «А что надеть?», «Почему так?»), up to two; the
     hook and voice lists and `chipTextForbidden` are unchanged;
   - the exit «На сегодня всё» is kept only as a night case: after 01:00
     local AND a chat of 30+ minutes, last in the set. Kept rather than
     removed because a 2 a.m. chat is exactly where a guilt-free way out
     helps; from 23:00 the set is cut to two chips;
   - two ignored sets in a row pause chips for the next two agent replies,
     then they return (a third ignored set pauses again);
   - model cap 2.5 → 4 s, `pollWaitMs` 3 → 5 s; Telegram's last bubble waits
     at most 2.5 s for the chips, and chips that land later are forgotten so
     they are not counted as ignored;
   - the reason for no chips is stored on the app row (`skip` on an empty
     `suggested_replies` attachment, never returned by the API) and logged in
     Telegram; Pulse gets `agent_replies_skip_share{reason}`.
6. Pulse also gets `agent_reply_bubbles_share{1|2|3}` from the app's stored
   replies (target ≈ 20 / 55 / 25 %); Telegram's mix is in the `[bubbles]`
   log lines.

**Founder's account and the holdout.** `inHoldout` exempts everyone on the
`AGENT_SUGGESTED_REPLIES_USER_IDS` preview list (`suggestedRepliesPreview`).
The deploy journal (`deploy-journal/2026-11-24-full-main.md`, «Founder
preview») records the founder's user id added to that list on production on
2026-11-24, with `AGENT_SUGGESTED_REPLIES_ENABLED` unset. So by the record his
account has chips and is never in the holdout: the missing chips he saw were
the gates and the prompt above, not the holdout. Production's current `.env`
was not re-read from this session (no server access, by instruction); no id
is hard-coded.

**Demo mode.** Same code, same behaviour: the demo bot's agent reads the same
rules and the same post-processor; chips are more frequent there too and the
night exit follows the visitor's clock. Nothing demo-specific.

**Consciously not done.**
1. No regeneration call for the greeting guard (see 3).
2. Holdout share stays 10 %; the founder's id is not hard-coded.
3. The iOS client is not touched (`ChatReplySplitter`, max three bubbles).
4. Live evals were added (`apps/bot/evals/chat-agent.eval.ts`: «привет» by
   day and at night, «я спать», a dating question, advice with a step) but
   not run in this session: no model key in the environment.
5. Not deployed: PENDING block in `docs/operations/deploy-journal/pending.md`.
