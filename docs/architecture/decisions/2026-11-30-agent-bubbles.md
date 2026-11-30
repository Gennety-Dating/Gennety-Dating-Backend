<!-- WHEN_TO_READ: You touch how the app chat agent shapes its replies — «How replies look here» in `CHAT_ADDENDUM`, `personaFor("app")`, `reply-bubbles.ts` (`rebubble`), `scripts/bubbles-eval.ts` — or someone asks why the agent answers in one bubble, or why its bubbles got shorter. -->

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
