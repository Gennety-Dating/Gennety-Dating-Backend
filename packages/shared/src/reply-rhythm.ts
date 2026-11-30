/**
 * The agent's bubble rhythm (decision 2026-11-30-agent-bubbles, «Human voice»): limits
 * and timings the reply post-processor (`apps/bot/src/services/reply-bubbles.ts`)
 * and the Telegram sender read. Both surfaces use the same numbers.
 *
 * Target mix of a healthy chat, measured by the `[bubbles]` log line and the
 * Pulse metric `agent_reply_bubbles_share`: about 20 % one bubble, 55 % two,
 * 25 % three.
 */
export const REPLY_RHYTHM = {
  /** The app's ceiling (`ChatReplySplitter.maxBubbles` on iOS) and Telegram's. */
  maxBubbles: 3,
  /** A bubble longer than this, with two sentences or more, is two bubbles. */
  longBubbleChars: 140,
  /** Neither half of a split may be shorter than this. */
  minHalfChars: 45,
  /** A whole reply shorter than this is one thought: one bubble. */
  oneBubbleMaxChars: 60,
  /** Telegram: the «typing…» beat before each next bubble, scaled by its length. */
  pauseBaseMs: 400,
  pausePerCharMs: 10,
  pauseMinMs: 600,
  pauseMaxMs: 1500,
} as const;
