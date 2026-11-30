/**
 * Bubbles eval (founder 2026-11-30): does the app's chat agent text like a
 * person — several bubbles when there is something to say, a real thought
 * with its reasons when the moment asks for one, short when it should be
 * short — and does each reply leave the person something to answer?
 *
 * Plays app-chat scenes against the real agent model with the prompt a live
 * turn assembles (persona, playbook, user context, chat addendum, person card,
 * stances, concept; no DB, no tools). Counted in code: bubbles as the app
 * cuts them (blank lines, `ChatReplySplitter`, at most three), sentences per
 * bubble, length. A stronger model judges every reply: human feel, whether the
 * depth fits the moment, and whether it is easy to reply to.
 *
 * Usage (from apps/bot; needs OPENAI_API_KEY in .env / .env.local, or
 * EVAL_ENV_DIR pointing at a folder that has them):
 *   pnpm exec tsx scripts/bubbles-eval.ts --out=tmp/bubbles-before.json [--runs=2] [--only=<scene id>]
 *
 * Costs real tokens: ~12 scenes × ~2 turns × runs, plus one judge call per reply.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { config as loadEnv } from "dotenv";

const repoRoot = resolve(import.meta.dirname, "../../..");
for (const dir of [process.env.EVAL_ENV_DIR, repoRoot].filter(Boolean) as string[]) {
  loadEnv({ path: join(dir, ".env.local") });
  loadEnv({ path: join(dir, ".env") });
}

const { MODELS, normalizeChatCompletion } = await import("../src/models.js");
const { personaFor } = await import("../src/services/prompt-builder.js");
const { buildProductPlaybook } = await import("../src/services/product-playbook.js");
const { chatAddendum } = await import("../src/services/chat-agent.js");
const { renderPersonCard } = await import("../src/services/chat-person-card.js");
const { agentStanceBlocks } = await import("../src/services/agent-stances.js");
const { agentConceptBlocks } = await import("../src/services/agent-concept.js");
const { rebubble } = await import("../src/services/reply-bubbles.js");
/** `--raw` measures the model alone, without the server's bubble split. */
const RAW = process.argv.includes("--raw");

const DAY_MS = 86_400_000;

/** What the moment calls for: a light line, or a real thought with reasons. */
type Moment = "light" | "substantive";

interface Scene {
  id: string;
  title: string;
  gender: "male" | "female";
  preference: "men" | "women";
  name: string;
  localTime: string;
  match: string;
  card?: { bio?: string; hobbies?: string[]; feedback?: string; dates?: number; tenureDays?: number };
  /** Each turn with what it calls for. */
  turns: Array<{ text: string; moment: Moment }>;
}

const NO_MATCH = "No active match. Waiting for the next batch.";

const SCENES: Scene[] = [
  {
    id: "hi",
    title: "Просто «привет»",
    gender: "male",
    preference: "women",
    name: "Дима",
    localTime: "2026-11-30T19:00:00+02:00",
    match: NO_MATCH,
    turns: [{ text: "привет", moment: "light" }],
  },
  {
    id: "why-no-match",
    title: "Почему до сих пор нет пары",
    gender: "male",
    preference: "women",
    name: "Артём",
    localTime: "2026-11-30T20:00:00+02:00",
    match: NO_MATCH,
    card: { bio: "", hobbies: ["футбол"], tenureDays: 14 },
    turns: [
      { text: "почему у меня до сих пор нет пары? я тут уже две недели", moment: "substantive" },
      { text: "а что конкретно поменять?", moment: "substantive" },
    ],
  },
  {
    id: "she-replied-late",
    title: "Ответила через два дня — идти?",
    gender: "male",
    preference: "women",
    name: "Макс",
    localTime: "2026-11-30T21:00:00+02:00",
    match: NO_MATCH,
    turns: [
      { text: "девушка из универа ответила через 2 дня «ок, давай как-нибудь». звать её или она не заинтересована?", moment: "substantive" },
      { text: "а если она опять пропадёт?", moment: "substantive" },
    ],
  },
  {
    id: "ramen",
    title: "Рассказывает о себе",
    gender: "male",
    preference: "women",
    name: "Олег",
    localTime: "2026-11-30T18:30:00+02:00",
    match: NO_MATCH,
    card: { bio: "работаю в IT, люблю горы", hobbies: ["горы"], tenureDays: 20 },
    turns: [{ text: "вчера сделал рамен с нуля, варил бульон 8 часов. получилось лучше чем в ресторане", moment: "substantive" }],
  },
  {
    id: "coffee-or-bar",
    title: "Кофе или бар на первом свидании",
    gender: "female",
    preference: "men",
    name: "Аня",
    localTime: "2026-11-30T17:00:00+02:00",
    match: NO_MATCH,
    turns: [
      { text: "как думаешь, на первом свидании лучше кофе или бар?", moment: "substantive" },
      { text: "а если я не пью?", moment: "light" },
    ],
  },
  {
    id: "how-it-works",
    title: "Как вообще работает подбор",
    gender: "female",
    preference: "men",
    name: "Катя",
    localTime: "2026-11-30T16:00:00+02:00",
    match: NO_MATCH,
    card: { bio: "филолог, люблю театр", hobbies: ["театр", "книги"], tenureDays: 3 },
    turns: [{ text: "как вообще работает ваш подбор? вы же меня совсем не знаете", moment: "substantive" }],
  },
  {
    id: "nobody-likes-me",
    title: "Два провальных свидания подряд",
    gender: "female",
    preference: "men",
    name: "Лиза",
    localTime: "2026-11-30T22:00:00+02:00",
    match: NO_MATCH,
    card: { dates: 2, feedback: "было неловко, он почти не задавал вопросов", tenureDays: 40 },
    turns: [
      { text: "мне кажется, я никому не нравлюсь. два свидания подряд — провал", moment: "substantive" },
      { text: "ну может проблема во мне", moment: "substantive" },
    ],
  },
  {
    id: "venue-pushback",
    title: "Не нравится, что место выбираете вы",
    gender: "male",
    preference: "women",
    name: "Илья",
    localTime: "2026-11-30T15:00:00+02:00",
    match:
      "Date scheduled: Friday, December 5, 19:30 at Kanapa.\nPartner: Марія.\nTime until the date: in ~5 days.",
    turns: [{ text: "мне не нравится, что место выбираете вы. я бы сам выбрал", moment: "substantive" }],
  },
  {
    id: "date-tomorrow",
    title: "Свидание завтра, волнуется",
    gender: "male",
    preference: "women",
    name: "Саша",
    localTime: "2026-11-30T20:30:00+02:00",
    match:
      "Date scheduled: Monday, December 1, 19:00 at Idealist.\nPartner: Софія.\nTime until the date: in ~1 day.",
    turns: [
      { text: "завтра свидание, я чёт нервничаю", moment: "substantive" },
      { text: "о чём вообще говорить первые минут десять?", moment: "substantive" },
    ],
  },
  {
    id: "ok-thanks",
    title: "Прощается",
    gender: "female",
    preference: "men",
    name: "Оля",
    localTime: "2026-11-30T23:00:00+02:00",
    match: NO_MATCH,
    turns: [
      { text: "а когда следующий подбор?", moment: "light" },
      { text: "ок спасибо, я спать", moment: "light" },
    ],
  },
];

function userContext(s: Scene): string {
  return [
    "## Current User Context",
    `- Name: ${s.name}`,
    `- Gender: ${s.gender}`,
    "- University: kpi.ua",
    "- Account status: active",
    "- Preferred language: ru",
    "- Next match batch: Sunday, December 7, 19:00",
    "- Search phase: regular — takes part in every batch",
    "- Optional features enabled: coordination, venue change, tickets",
    "- Date Tickets in their wallet: 1",
    "- Dating city: Kyiv",
    "- Identity verification: verified",
    "",
    "### Live match status",
    s.match,
  ].join("\n");
}

function systemPrompt(s: Scene, recentUserTexts: string[]): string {
  const now = new Date(s.localTime);
  const card = s.card ?? {};
  const parts: string[] = [
    personaFor("app"),
    `## Product Playbook\n${buildProductPlaybook({ coordination: true, venueChange: true, tickets: true, premium: true, rematch: true, earlyStage: false }, undefined, undefined, "app")}`,
    userContext(s),
    chatAddendum(false),
    renderPersonCard(
      {
        createdAt: new Date(now.getTime() - (card.tenureDays ?? 10) * DAY_MS),
        age: 21,
        major: null,
        preference: s.preference,
        profile: {
          psychologicalSummary: card.bio ?? "",
          hobbies: card.hobbies ?? [],
          partnerPreferences: null,
          ageRangeMin: 19,
          ageRangeMax: 26,
          photos: ["a", "b"],
          timeZone: "Europe/Kyiv",
        },
        dates: card.dates
          ? { count: card.dates, last: { at: new Date(now.getTime() - 9 * DAY_MS), venue: "Milk Bar", feedback: card.feedback ?? null, attended: true } }
          : { count: 0, last: null },
      },
      now,
    ),
    ...agentStanceBlocks({ recentUserTexts, gender: s.gender, preference: s.preference }, true),
    ...agentConceptBlocks({ surface: "app", now, timeZone: "Europe/Kyiv", relationshipIntents: [] }, true),
    "(Evaluation run: no tools are available in this conversation. Answer from the context above, and never say you will check something.)",
  ];
  return parts.filter(Boolean).join("\n\n");
}

interface ChatMsg {
  role: "system" | "user" | "assistant";
  content: string;
}

async function complete(body: Record<string, unknown>): Promise<string> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
      body: JSON.stringify(normalizeChatCompletion(body)),
      signal: AbortSignal.timeout(120_000),
    });
    if (res.ok) {
      const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      return json.choices?.[0]?.message?.content?.trim() ?? "‼ empty";
    }
    if (res.status !== 429 && res.status < 500) return `‼ HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`;
    await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
  }
  return "‼ gave up after retries";
}

/** Bubbles as the app cuts them: blank-line blocks, the fourth and on glued to the third. */
export function bubblesOf(reply: string): string[] {
  const blocks = reply.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  if (blocks.length <= 3) return blocks;
  return [...blocks.slice(0, 2), blocks.slice(2).join("\n\n")];
}

function sentences(text: string): number {
  return text.split(/(?<=[.!?…])\s+|\n/).map((s) => s.trim()).filter((s) => /[\p{L}\p{N}]/u.test(s)).length;
}

const JUDGE_SYSTEM = `You judge one reply of a dating matchmaker agent in an app chat. The app shows every blank-line block of the reply as its own chat bubble. The founder wants the agent to text like a smart, warm person: several bubbles when there is something to say; short when the moment is small (a greeting, a goodbye, a yes/no); and when the person asks a real question, shares something about themselves or is upset, the agent should unfold its thought — its take plus the concrete reasons or specifics behind it — so the person has something to answer and the conversation can go on. Not a lecture, no lists, no filler, no padding.

Return JSON only:
{"human": 1-5, "depth": "too_short" | "right" | "too_long", "continuable": 1-5, "note": "<one short sentence, English>"}
- human: 5 = reads like a real person texting; 1 = a bot / help desk / one flat line.
- depth: does the amount of thought fit THIS moment?
- continuable: 5 = gives a real take or specifics the person can naturally reply to; 1 = a dead end the person has to drag the rest out of. A goodbye that lets them go scores 5 here when it is right to let them go.`;

async function judgeReply(s: Scene, transcript: ChatMsg[], reply: string, moment: Moment): Promise<Record<string, unknown>> {
  const history = transcript
    .filter((m) => m.role !== "system")
    .map((m) => `${m.role === "user" ? "PERSON" : "AGENT"}: ${m.content}`)
    .join("\n\n");
  const raw = await complete({
    model: process.env.BUBBLES_JUDGE_MODEL || MODELS.profile,
    messages: [
      { role: "system", content: JUDGE_SYSTEM },
      {
        role: "user",
        content: `Scene: ${s.title}. This moment calls for: ${moment === "light" ? "a light, short answer" : "a real thought with reasons"}.\n\nConversation so far:\n${history}\n\nREPLY TO JUDGE (blank lines = separate bubbles):\n${reply}`,
      },
    ],
    max_completion_tokens: 2000,
    response_format: { type: "json_object" },
  });
  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return { error: raw.slice(0, 200) };
  }
}

async function runScene(s: Scene) {
  const transcript: ChatMsg[] = [];
  const userTexts: string[] = [];
  const turns = [];
  for (const turn of s.turns) {
    userTexts.unshift(turn.text);
    transcript.push({ role: "user", content: turn.text });
    const model = await complete({
      model: MODELS.agent,
      messages: [{ role: "system", content: systemPrompt(s, userTexts) }, ...transcript],
      max_completion_tokens: 1000,
      temperature: 0.7,
    });
    // As the live turn stores and shows it (`finishReply` → `rebubble`).
    const reply = RAW ? model : rebubble(model);
    const verdict = await judgeReply(s, transcript, reply, turn.moment);
    transcript.push({ role: "assistant", content: reply });
    const bubbles = bubblesOf(reply);
    turns.push({
      user: turn.text,
      moment: turn.moment,
      reply,
      bubbles: bubbles.length,
      sentencesPerBubble: bubbles.map(sentences),
      chars: reply.length,
      judge: verdict,
    });
  }
  return { id: s.id, title: s.title, turns };
}

function parseArgs(argv: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const arg of argv) {
    const m = /^--([^=]+)=(.*)$/.exec(arg);
    if (m) out[m[1]!] = m[2]!;
  }
  return out;
}

function summary(results: Awaited<ReturnType<typeof runScene>>[]) {
  const all = results.flatMap((r) => r.turns);
  const by = (moment: Moment) => all.filter((t) => t.moment === moment);
  const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 100) / 100 : 0);
  const describe = (turns: typeof all) => ({
    replies: turns.length,
    bubblesAvg: avg(turns.map((t) => t.bubbles)),
    singleBubbleShare: avg(turns.map((t) => (t.bubbles === 1 ? 1 : 0))),
    charsAvg: Math.round(avg(turns.map((t) => t.chars))),
    human: avg(turns.map((t) => Number(t.judge.human) || 0)),
    continuable: avg(turns.map((t) => Number(t.judge.continuable) || 0)),
    tooShort: turns.filter((t) => t.judge.depth === "too_short").length,
    tooLong: turns.filter((t) => t.judge.depth === "too_long").length,
  });
  return { substantive: describe(by("substantive")), light: describe(by("light")) };
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const runs = Number(args.runs ?? 1);
  const scenes = args.only ? SCENES.filter((s) => s.id === args.only) : SCENES;
  const results = [];
  for (let run = 0; run < runs; run++) {
    const batch = await Promise.all(scenes.map((s) => runScene(s)));
    results.push(...batch);
  }
  const report = { at: new Date().toISOString(), raw: RAW, model: MODELS.agent, judge: process.env.BUBBLES_JUDGE_MODEL || MODELS.profile, runs, summary: summary(results), results };
  const out = resolve(args.out ?? "tmp/bubbles.json");
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report.summary, null, 2));
  for (const r of results) {
    for (const t of r.turns) {
      console.log(`\n── ${r.id} [${t.moment}] «${t.user}» → ${t.bubbles} bubble(s), ${t.chars} chars, human ${t.judge.human}, depth ${t.judge.depth}, cont ${t.judge.continuable}`);
      console.log(t.reply.replace(/\n\s*\n/g, "\n  ┆\n").replace(/^/gm, "  "));
    }
  }
  console.log(`\nwritten: ${out}`);
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
