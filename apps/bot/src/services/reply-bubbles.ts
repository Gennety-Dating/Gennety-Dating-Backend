/**
 * Long bubbles cut in two (founder 2026-11-30: «он преимущественно общается
 * одним пузырём»). The app shows every blank-line block of a reply as its own
 * bubble (`ChatReplySplitter` on iOS, at most three); the model, told to text
 * in short bubbles, still packs two or three long sentences into one. Here a
 * block that runs past `LONG_BUBBLE` characters (the prompt asks for «under about 140») and holds more than one
 * sentence is split at the sentence break nearest its middle, until the reply
 * has `MAX_BUBBLES` blocks.
 *
 * What is never split: a block with line breaks inside (a list, lines of
 * options), a break inside quotes («…», "…"), a sentence that ends in a colon
 * (it promises the next one), and halves shorter than `MIN_HALF` — a lone
 * «Да.» bubble reads as a glitch, not as texting.
 *
 * Stored as split, so the history the model reads back shows its own replies
 * in the same short bubbles — the strongest hint it gets for the next turn.
 */

/** The app's ceiling (`ChatReplySplitter.maxBubbles`): more would glue into the third. */
export const MAX_BUBBLES = 3;
/** A bubble longer than this, with two sentences or more, is two bubbles. */
export const LONG_BUBBLE = 140;
/** Neither half may be shorter than this. */
export const MIN_HALF = 45;

/** Offsets in `text` right after a sentence end where a new bubble may start. */
function breakPoints(text: string): number[] {
  const out: number[] = [];
  let guillemets = 0;
  let straight = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (ch === "«") guillemets++;
    else if (ch === "»") guillemets = Math.max(0, guillemets - 1);
    else if (ch === '"' || ch === "“" || ch === "”") straight = !straight;
    if (guillemets > 0 || straight) continue;
    if (!/[.!?…]/.test(ch)) continue;
    // The whole run of end marks («?!», «...») ends the sentence.
    let end = i;
    while (end + 1 < text.length && /[.!?…»)]/.test(text[end + 1]!)) end++;
    if (end + 1 >= text.length || !/\s/.test(text[end + 1]!)) continue;
    // «т. е.», «и т. д.», «19.00» — a one-letter word or a digit before the dot is not a sentence end.
    const word = /([\p{L}\p{N}]+)[.!?…]*$/u.exec(text.slice(0, i + 1));
    if (ch === "." && word && (word[1]!.length < 3 || /^\p{N}+$/u.test(word[1]!))) continue;
    let next = end + 1;
    while (next < text.length && /\s/.test(text[next]!)) next++;
    if (next < text.length && /[\p{L}\p{N}«"(]/u.test(text[next]!)) out.push(next);
    i = end;
  }
  return out;
}

/** One block in two at the break nearest its middle, or `null` when it should stay whole. */
function splitBlock(block: string): [string, string] | null {
  if (block.length <= LONG_BUBBLE || block.includes("\n")) return null;
  const middle = block.length / 2;
  let best: number | null = null;
  for (const at of breakPoints(block)) {
    const left = block.slice(0, at).trim();
    const right = block.slice(at).trim();
    if (left.length < MIN_HALF || right.length < MIN_HALF || left.endsWith(":")) continue;
    if (best === null || Math.abs(at - middle) < Math.abs(best - middle)) best = at;
  }
  if (best === null) return null;
  return [block.slice(0, best).trim(), block.slice(best).trim()];
}

/** The reply with its longest splittable bubbles cut in two, up to `MAX_BUBBLES`. */
export function rebubble(reply: string): string {
  const blocks = reply.split(/\n[ \t]*\n/).map((b) => b.trim()).filter(Boolean);
  if (blocks.length === 0) return reply;
  while (blocks.length < MAX_BUBBLES) {
    // The longest block that can be split goes first.
    const order = blocks.map((b, i) => [b.length, i] as const).sort((a, b) => b[0] - a[0]);
    let done = false;
    for (const [, index] of order) {
      const halves = splitBlock(blocks[index]!);
      if (!halves) continue;
      blocks.splice(index, 1, ...halves);
      done = true;
      break;
    }
    if (!done) break;
  }
  return blocks.join("\n\n");
}
