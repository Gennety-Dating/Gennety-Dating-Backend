/**
 * The greeting guard's phrase lists (decision 2026-11-30-agent-bubbles, «Human voice»,
 * founder 2026-11-28: «привет» was answered with «…спокойной ночи, если уже
 * собираешься спать»). An opening turn is the start of a talk: the agent's
 * reply to it must never carry a sign-off. The lists are data the gate reads,
 * so they live in shared constants (AGENTS.md rule 8); the guard itself is
 * `apps/bot/src/services/reply-bubbles.ts` (`shapeReply`).
 *
 * Matched on normalised text: lower-cased, punctuation and emoji stripped,
 * spaces collapsed (`normalizeChipText`). Short and literal on purpose — a
 * miss costs nothing (the prompt rule still holds), a false hit would cut a
 * sentence the person needed.
 */

import { isLeavingTurn, normalizeChipText } from "./suggested-replies.js";

/** Words a bare opening is made of, in every supported language. */
const GREETING_WORDS = new Set([
  // ru
  "привет", "приветик", "приветули", "здравствуй", "здравствуйте", "здорово", "хай", "хей", "йо", "салют", "ку",
  "добрый", "доброе", "утро", "утречко", "день", "вечер", "как", "дела", "ты", "там", "что", "нового",
  "просто", "зашёл", "зашел", "зашла", "заглянул", "заглянула", "ну", "эй", "алло", "снова", "опять", "я", "тут",
  // uk
  "привіт", "вітаю", "добрий", "добридень", "доброго", "ранку", "вечора", "справи", "ти", "що", "нового", "зайшов",
  "зайшла", "знову",
  // en
  "hi", "hello", "hey", "heya", "hiya", "yo", "sup", "whats", "what", "s", "up", "good", "morning", "afternoon",
  "evening", "how", "are", "you", "it", "going", "just", "checking", "in", "dropping", "by", "again", "there", "im",
  "back", "here",
  // de
  "hallo", "servus", "moin", "guten", "morgen", "tag", "abend", "wie", "gehts", "geht", "es", "dir", "na", "bin",
  "wieder", "da",
  // pl
  "cześć", "czesc", "hej", "siema", "siemka", "witaj", "dzień", "dobry", "wieczór", "jak", "tam", "się",
  "masz", "co", "słychać", "jestem", "znowu",
]);

/** The words that must be present for a turn to be a greeting, not just filler. */
const GREETING_CORE = new Set([
  "привет", "приветик", "приветули", "здравствуй", "здравствуйте", "здорово", "хай", "хей", "йо", "салют", "ку", "добрый",
  "доброе", "зашёл", "зашел", "зашла", "заглянул", "заглянула", "эй", "алло",
  "привіт", "вітаю", "добрий", "добридень", "доброго", "зайшов", "зайшла",
  "hi", "hello", "hey", "heya", "hiya", "yo", "sup", "morning", "evening", "afternoon", "checking", "dropping",
  "hallo", "servus", "moin", "guten",
  "cześć", "czesc", "hej", "siema", "siemka", "witaj", "dobry",
]);

/** Openings with no greeting word of their own: «как дела?», «что нового». */
const GREETING_PHRASES = new Set([
  "как дела", "как ты", "что нового", "як справи", "що нового", "how are you", "whats up", "what s up",
  "wie gehts", "wie geht s", "wie geht es dir", "co słychać", "jak się masz", "co tam",
]);

/**
 * Is this whole turn a bare opening — a hello, «как дела», «просто зашёл»,
 * a 👋? A turn with a question or a request of its own is not.
 */
export function isGreetingTurn(text: string): boolean {
  const raw = text.trim();
  if (!raw || isLeavingTurn(raw)) return false;
  // A wave and nothing else (skin tones and variation selectors stripped first).
  const bare = raw.replace(/[\u{1F3FB}-\u{1F3FF}]|\u{FE0F}|\u{200D}|\s/gu, "");
  if (/^(?:👋|🙋|🤙|✌)+$/u.test(bare)) return true;
  const norm = normalizeChipText(raw);
  if (!norm || norm.length > 48) return false;
  if (GREETING_PHRASES.has(norm)) return true;
  const words = norm.split(" ");
  // Their name or one stray word may ride along («привет, Gennety», «хей бот»).
  const unknown = words.filter((word) => !GREETING_WORDS.has(word));
  if (unknown.length > 1) return false;
  return words.some((word) => GREETING_CORE.has(word));
}

/**
 * Sign-offs a reply to an opening must not carry, in every supported language.
 * Each is matched as a whole phrase inside a sentence of the reply. Only
 * phrases that are a goodbye in any context — «пока» is not one («пока нет
 * пары»), nor is «до завтра» («до завтра подумай»).
 */
export const SIGNOFF_PHRASES: readonly string[] = [
  // ru
  "спокойной ночи", "доброй ночи", "сладких снов", "иди спать", "иди поспи", "ложись спать", "высыпайся",
  "выспись", "хорошего вечера", "хорошей ночи", "приятного вечера", "до связи", "пиши если что",
  // uk
  "на добраніч", "добраніч", "солодких снів", "йди спати", "іди спати", "лягай спати", "виспись", "гарного вечора",
  "гарної ночі", "на звʼязку", "на зв'язку",
  // en
  "good night", "goodnight", "sleep well", "sweet dreams", "get some sleep", "go to bed", "go to sleep",
  "have a good evening", "have a nice evening", "have a good night", "talk soon", "talk later",
  // de
  "gute nacht", "schlaf gut", "schlaf schön", "süße träume", "geh schlafen", "schönen abend", "einen schönen abend",
  "bis später",
  // pl
  "dobranoc", "śpij dobrze", "słodkich snów", "idź spać", "idź się wyspać", "miłego wieczoru", "dobrej nocy",
  "do usłyszenia",
];

/** Does this piece of a reply say goodbye or send the person to bed? */
export function hasSignoff(text: string): boolean {
  const norm = ` ${normalizeChipText(text).replace(/ʼ|'/g, "")} `;
  return SIGNOFF_PHRASES.some((phrase) => norm.includes(` ${normalizeChipText(phrase).replace(/ʼ|'/g, "")} `));
}
