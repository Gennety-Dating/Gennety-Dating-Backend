import { describe, expect, it } from "vitest";
import { hasSignoff, isGreetingTurn } from "@gennety/shared";
import {
  LONG_BUBBLE,
  bubbleCount,
  bubblePauseMs,
  dropSignoff,
  mergeShortReply,
  rebubble,
  shapeReply,
} from "./reply-bubbles.js";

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

// ---------------------------------------------------------------------------
// The whole reply path (decision 2026-11-30-agent-bubbles, «Human voice»)
// ---------------------------------------------------------------------------

describe("rebubble in every supported language", () => {
  const cases: Record<string, string> = {
    ru: "Я бы написал ему первым, без долгих раздумий и без лишних объяснений. Лайки на сторис — это интерес, просто человеку не хватает смелости сделать шаг.",
    uk: "Я б написав йому першим, без довгих роздумів і без зайвих пояснень. Лайки на сторіс — це інтерес, просто людині бракує сміливості зробити крок.",
    en: "I would text him first, without overthinking it or explaining yourself. Liking your stories is interest, he just doesn't have the nerve to make the move.",
    de: "Ich würde ihm zuerst schreiben, ohne langes Grübeln und ohne Erklärungen. Likes auf deine Storys sind Interesse, ihm fehlt nur der Mut zum ersten Schritt.",
    pl: "Napisałbym do niego pierwszy, bez długiego zastanawiania się i tłumaczenia. Lajki na relacjach to zainteresowanie, brakuje mu tylko odwagi na pierwszy krok.",
  };
  for (const [lang, reply] of Object.entries(cases)) {
    it(`${lang}: one long block becomes two bubbles at the sentence break`, () => {
      expect(reply.length).toBeGreaterThan(LONG_BUBBLE);
      const out = bubbles(rebubble(reply));
      expect(out).toHaveLength(2);
      expect(out.join(" ")).toBe(reply);
      expect(out[0]).toMatch(/\.$/);
    });
  }

  it("a very long block becomes three, never four", () => {
    const reply = [
      "Ich würde ihm zuerst schreiben, ohne langes Grübeln und ohne lange Erklärungen.",
      "Likes auf deine Storys sind Interesse, ihm fehlt nur der Mut zum ersten Schritt.",
      "Schreib nicht einfach hallo, sondern knüpf an das an, was er geliked hat.",
      "Antwortet er lebendig, geht es von selbst weiter, und sonst hast du nichts verloren.",
    ].join(" ");
    const out = bubbles(rebubble(reply));
    expect(out).toHaveLength(3);
    expect(out.join(" ")).toBe(reply);
  });

  it("never splits inside a URL", () => {
    const reply =
      "Вот программа на выходные: https://example.com/afisha/kyiv.weekend.v2 и там всё по дням. Я бы взял субботний джаз, он ближе всего к тому, что ты любишь.";
    const out = bubbles(rebubble(reply));
    expect(out.some((b) => b.includes("https://example.com/afisha/kyiv.weekend.v2"))).toBe(true);
  });

  it("never splits a quoted ready-to-send line, in any language", () => {
    for (const quoted of [
      'Send him this: "Saw you liked that concert. Were you there yourself? I almost went." and see how he answers.',
      "Schreib ihm: „Du warst auch auf dem Konzert? Ich war fast da. Wie war es?“ — und schau, wie er antwortet, ganz entspannt.",
    ]) {
      const out = bubbles(rebubble(quoted));
      expect(out.some((b) => b.includes("Were you there yourself? I almost went.") || b.includes("Ich war fast da."))).toBe(true);
    }
  });
});

describe("mergeShortReply", () => {
  it("folds a tiny two-block reply into one bubble", () => {
    expect(mergeShortReply("ага\n\nдо завтра")).toBe("ага, до завтра");
    expect(mergeShortReply("Привет!\n\nКак прошёл день?")).toBe("Привет! Как прошёл день?");
  });

  it("leaves real two-bubble replies and lists alone", () => {
    const two = "о, суббота — это скоро\n\nя бы выбрал место потише, чтобы было слышно друг друга";
    expect(mergeShortReply(two)).toBe(two);
    const list = "1. кофе\n2. прогулка\n\nвыбирай";
    expect(mergeShortReply(list)).toBe(list);
  });
});

describe("greeting guard", () => {
  it.each(["привет", "Привет!", "хей", "привіт", "hi", "Hey there", "hallo", "cześć", "👋", "просто зашёл", "как дела?", "добрый вечер"])(
    "«%s» is an opening",
    (text) => expect(isGreetingTurn(text)).toBe(true),
  );

  it.each(["пока", "я спать", "доброй ночи", "спасибо", "привет, что делать если он не отвечает уже два дня", "почему нет пары?"])(
    "«%s» is not an opening",
    (text) => expect(isGreetingTurn(text)).toBe(false),
  );

  const signoffs: Record<string, string> = {
    ru: "Привет, Глеб! Следующий подбор завтра в 12. Спокойной ночи, если уже собираешься спать.",
    uk: "Привіт, Глібе! Наступний підбір завтра о 12. На добраніч, якщо вже збираєшся спати.",
    en: "Hey Gleb! The next match round is tomorrow at noon. Good night if you're heading to bed.",
    de: "Hey Gleb! Die nächste Runde ist morgen um zwölf. Gute Nacht, falls du schon schlafen gehst.",
    pl: "Hej Gleb! Następna runda jutro w południe. Dobranoc, jeśli już idziesz spać.",
  };
  for (const [lang, reply] of Object.entries(signoffs)) {
    it(`${lang}: drops the good-night line from a reply to a greeting`, () => {
      const out = shapeReply({ userText: lang === "ru" ? "привет" : "hi", reply, surface: "app" });
      expect(hasSignoff(out)).toBe(false);
      expect(out.length).toBeGreaterThan(10);
      // The greeting and the fact survive; only the sign-off goes.
      expect(out.split(" ")[0]).toBe(reply.split(" ")[0]);
    });
  }

  it("keeps the good night when they are the ones going to bed", () => {
    const reply = "спокойной ночи, Глеб 🌙";
    expect(shapeReply({ userText: "я спать", reply, surface: "telegram" })).toBe(reply);
  });

  it("keeps a reply that is nothing but a sign-off rather than sending nothing", () => {
    expect(dropSignoff("Спокойной ночи!").text).toBe("Спокойной ночи!");
  });

  it("does not read «пока нет пары» as a goodbye", () => {
    const reply = "привет! пока нет пары, но в профиле есть что подкрутить. начнём с «О себе»?";
    expect(shapeReply({ userText: "привет", reply, surface: "app" })).toBe(reply);
  });
});

describe("bubble pauses", () => {
  it("scale with the bubble and stay within 0.6–1.5 s", () => {
    expect(bubblePauseMs("ок")).toBe(600);
    expect(bubblePauseMs("x".repeat(60))).toBe(1000);
    expect(bubblePauseMs("x".repeat(500))).toBe(1500);
  });

  it("bubbleCount reads the reply as the app cuts it", () => {
    expect(bubbleCount("один")).toBe(1);
    expect(bubbleCount("один\n\nдва")).toBe(2);
    expect(bubbleCount("1\n\n2\n\n3\n\n4")).toBe(3);
  });
});
