import { expect, test } from "vitest";
import {
  createOliveLetterDraft,
  validateOliveLetterComplete,
  validateOliveLetterDraft,
} from "./olive-letter-template.js";

test("keeps programme stages optional and requires details for publication", () => {
  const draft = createOliveLetterDraft("Olive");
  expect(draft.content.program).toHaveLength(5);
  expect(draft.content.program.every((stage) => !stage.enabled)).toBe(true);
  expect(() => validateOliveLetterComplete(draft)).toThrow();
  Object.assign(draft.content, {
    name_1: "Alex",
    name_2: "Sam",
    date: "2028-02-29",
    venue: "Hall",
    guestArrivalTime: "16:00",
  });
  expect(validateOliveLetterComplete(draft)).toEqual(draft);
  draft.content.program[0]!.enabled = true;
  expect(() => validateOliveLetterComplete(draft)).toThrow();
});

test("rejects foreign map links, duplicate stage IDs and incomplete palettes", () => {
  const draft = createOliveLetterDraft("Olive");
  expect(() =>
    validateOliveLetterDraft({
      ...draft,
      content: {
        ...draft.content,
        mapUrl: "https://example.test/maps/elsewhere",
      },
    }),
  ).toThrow();
  expect(() =>
    validateOliveLetterDraft({
      ...draft,
      content: {
        ...draft.content,
        program: [draft.content.program[0], draft.content.program[0]],
      },
    }),
  ).toThrow();
  expect(() =>
    validateOliveLetterDraft({
      ...draft,
      content: { ...draft.content, palette: ["#ffffff"] },
    }),
  ).toThrow();
});

test("keeps the selected place when saving a long Maps search URL", () => {
  const draft = createOliveLetterDraft("Olive");
  const map = new URL("https://yandex.ru/maps/240/togliatti/");
  map.search = new URLSearchParams({
    "poi[uri]": "ymapsbm1://org?oid=73460586031",
    sctx: "x".repeat(900),
    text: "x".repeat(220),
  }).toString();
  draft.content.mapUrl = map.href;

  expect(validateOliveLetterDraft(draft).content.mapUrl).toBe(
    "https://yandex.ru/maps/org/73460586031/",
  );
});
