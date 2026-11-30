import { describe, expect, it } from "vitest";
import { LONG_BUBBLE, rebubble } from "./reply-bubbles.js";

const bubbles = (text: string) => text.split("\n\n");

describe("rebubble", () => {
  it("cuts a long two-sentence bubble at the sentence break", () => {
    const reply =
      "я бы не звал на «как-нибудь» второй раз — это вежливость, а не план. Когда есть интерес, человек сам цепляется за время и предлагает конкретный день.";
    expect(reply.length).toBeGreaterThan(LONG_BUBBLE);
    expect(bubbles(rebubble(reply))).toEqual([
      "я бы не звал на «как-нибудь» второй раз — это вежливость, а не план.",
      "Когда есть интерес, человек сам цепляется за время и предлагает конкретный день.",
    ]);
  });

  it("leaves short replies and single long sentences alone", () => {
    expect(rebubble("спокойной ночи, Оля 🌙")).toBe("спокойной ночи, Оля 🌙");
    const one =
      "подбор опирается на профиль и твои ответы о себе, на то, кого ты ищешь и в каком возрасте, и на то, как люди вокруг отвечают на похожие вопросы";
    expect(rebubble(one)).toBe(one);
  });

  it("stops at three bubbles", () => {
    const long = (n: number) =>
      `Это первая мысль номер ${n}, она довольно длинная и подробная, с деталями. А это вторая мысль номер ${n}, тоже длинная, чтобы её было за что резать.`;
    const out = bubbles(rebubble([long(1), long(2), long(3)].join("\n\n")));
    expect(out).toHaveLength(3);
    expect(bubbles(rebubble(`${long(1)}\n\n${long(2)}`))).toHaveLength(3);
  });

  it("never breaks inside quotes, after a colon or after an abbreviation", () => {
    const quoted =
      "напиши ей так: «привет! вижу, тебе зашёл тот концерт. был там сам или просто любишь эту группу?» — и дальше смотри, как ответит.";
    expect(rebubble(quoted)).toBe(quoted);
    const colon =
      "Есть простой способ проверить интерес, и он работает почти всегда без исключений и долгих раздумий: предложи конкретный день. Ответ всё покажет.";
    expect(bubbles(rebubble(colon))[0]).not.toMatch(/:$/);
    const abbr =
      "Возьми что-то спокойное, т. е. кофейню или прогулку по набережной вечером. Бар оставь на второе свидание, когда уже понятно, о чём вам вдвоём говорить.";
    expect(bubbles(rebubble(abbr))[0]).toBe("Возьми что-то спокойное, т. е. кофейню или прогулку по набережной вечером.");
  });

  it("keeps blocks with line breaks (lists) whole", () => {
    const list =
      "я твой сват: ищу тебе человека и сам договариваюсь о свидании. могу разобраться, почему пока нет пары.\nмогу подготовить к свиданию — место, темы, что надеть";
    expect(rebubble(list)).toBe(list);
  });

  it("does not leave a tiny half", () => {
    const reply =
      "Да. Восемь часов на бульон — это уже не ужин, а характер, и такой рассказ для первого свидания лучше любого дежурного «работаю в IT».";
    expect(rebubble(reply)).toBe(reply);
  });
});
