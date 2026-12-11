import type { TemplateVersion } from "../../database/generated/client";
import type { TemplateSummaryDto } from "./template-catalog.dto";
import { CONFETTI_TEMPLATE_VERSION_ID } from "./confetti/confetti-content.dto";
import { ANNIVERSARY_TEMPLATE_VERSION_ID } from "./anniversary/anniversary-content.dto";
import { OLIVE_LETTER_TEMPLATE_VERSION_ID } from "./olive-letter/olive-letter-content.dto";
import { GREEN_GARDEN_VERSION_ID } from "./green-garden/green-garden-template";

import { ROMANTIC_VERSION_ID } from "./romantic/romantic-template";

import { WATERCOLOR_ROSES_VERSION_ID } from "./watercolor-roses/watercolor-roses-template";

import { WARM_PORTRAIT_VERSION_ID } from "./warm-portrait/warm-portrait-template";

const palettes = {
  ru: [
    { id: "sage", title: "Шалфей" },
    { id: "sand", title: "Тёплый песок" },
  ],
  en: [
    { id: "sage", title: "Sage" },
    { id: "sand", title: "Warm sand" },
  ],
};

/** Only code shipped with a validator, defaults and renderer may enter the catalog. */
export function registeredTemplate(
  version: Pick<
    TemplateVersion,
    "id" | "templateId" | "schemaVersion" | "rendererKey" | "defaultsVersion"
  >,
) {
  return (
    version.schemaVersion === 1 &&
    version.defaultsVersion === 1 &&
    ((version.id === "wedding-garden-v1" &&
      version.templateId === "quiet-garden" &&
      version.rendererKey === "garden-v1") ||
      (version.id === "wedding-together-v1" &&
        version.templateId === "vdvoem" &&
        version.rendererKey === "together-v1") ||
      (version.id === CONFETTI_TEMPLATE_VERSION_ID &&
        version.templateId === "confetti" &&
        version.rendererKey === "confetti-v1") ||
      (version.id === ANNIVERSARY_TEMPLATE_VERSION_ID &&
        version.templateId === "anniversary" &&
        version.rendererKey === "anniversary-v1") ||
      (version.id === OLIVE_LETTER_TEMPLATE_VERSION_ID &&
        version.templateId === "olive-letter" &&
        version.rendererKey === "olive-letter-v1") ||
      (version.id === GREEN_GARDEN_VERSION_ID &&
        version.templateId === "green-garden" &&
        version.rendererKey === "green-garden-v1") ||
      (version.id === ROMANTIC_VERSION_ID &&
        version.templateId === "romantic" &&
        version.rendererKey === "romantic-v1") ||
      (version.id === WATERCOLOR_ROSES_VERSION_ID &&
        version.templateId === "watercolor-roses" &&
        version.rendererKey === "watercolor-roses-v1") ||
      (version.id === WARM_PORTRAIT_VERSION_ID &&
        version.templateId === "warm-portrait" &&
        version.rendererKey === "warm-portrait-v1"))
  );
}

export function templateMetadata(
  version: string,
  locale: "ru" | "en",
): Pick<
  TemplateSummaryDto,
  "eventType" | "themes" | "blocks" | "demoPath" | "previewImagePath"
> {
  if (version === WARM_PORTRAIT_VERSION_ID) {
    return {
      eventType: "wedding",
      themes: [],
      blocks: [
        { id: "cover", required: true },
        { id: "welcome", required: false },
        { id: "calendar", required: false },
        { id: "dress", required: false },
        { id: "gifts", required: false },
        { id: "schedule", required: false },
        { id: "venue", required: false },
        { id: "rsvp", required: false },
        { id: "contacts", required: false },
      ],
      demoPath: "/templates/warm-portrait",
      previewImagePath: "/templates/warm-portrait/cover.webp",
    };
  }
  if (version === WATERCOLOR_ROSES_VERSION_ID) {
    return {
      eventType: "wedding",
      themes: [],
      blocks: [
        { id: "cover", required: true },
        { id: "greeting", required: false },
        { id: "schedule", required: false },
        { id: "dress-code", required: false },
        { id: "venue", required: true },
        { id: "rsvp", required: true },
      ],
      demoPath: "/templates/watercolor-roses",
      previewImagePath: "/templates/watercolor-roses/cover.webp",
    };
  }
  if (version === ROMANTIC_VERSION_ID) {
    return {
      eventType: "wedding",
      themes: [],
      blocks: [
        { id: "cover", required: true },
        { id: "greeting", required: false },
        { id: "details", required: false },
        { id: "schedule", required: false },
        { id: "gifts", required: false },
        { id: "rsvp", required: true },
        { id: "signoff", required: true },
      ],
      demoPath: "/templates/romantic",
      previewImagePath: "/templates/romantic/cover.webp",
    };
  }
  if (version === GREEN_GARDEN_VERSION_ID) {
    return {
      eventType: "wedding",
      themes: [],
      blocks: [
        { id: "cover", required: true },
        { id: "schedule", required: false },
        { id: "dress-code", required: false },
        { id: "gifts", required: false },
        { id: "rsvp", required: true },
        { id: "photo", required: false },
      ],
      demoPath: "/templates/green-garden",
      previewImagePath: "/templates/green-garden/cover.webp",
    };
  }
  if (version === OLIVE_LETTER_TEMPLATE_VERSION_ID) {
    return {
      eventType: "wedding",
      themes: [],
      blocks: [
        { id: "cover", required: true },
        { id: "photo-greeting", required: false },
        { id: "details", required: true },
        { id: "program", required: false },
        { id: "dress-and-gifts", required: false },
      ],
      demoPath: "/templates/olive-letter",
      previewImagePath: "/templates/olive-letter/cover.webp",
    };
  }
  if (version === CONFETTI_TEMPLATE_VERSION_ID || version === ANNIVERSARY_TEMPLATE_VERSION_ID) {
    const template = version === ANNIVERSARY_TEMPLATE_VERSION_ID ? "anniversary" : "confetti";
    return {
      eventType: "birthday",
      themes: [],
      blocks: [
        { id: "celebrant-name", required: true },
        { id: "event", required: true },
        { id: "venue", required: true },
        { id: "photo", required: false },
        { id: "note", required: false },
        { id: "rsvp", required: true },
        { id: "signoff", required: false },
      ],
      demoPath: `/templates/${template}`,
      previewImagePath: `/templates/${template}/cover.svg`,
    };
  }
  const together = version === "wedding-together-v1";
  return {
    eventType: "wedding",
    themes: together ? [] : palettes[locale].map((palette) => ({ ...palette })),
    blocks: [
      { id: "names", required: true },
      { id: "event", required: true },
      { id: "venue", required: true },
      { id: "photo", required: false },
      { id: together ? "note" : "program", required: false },
      { id: "rsvp", required: true },
    ],
    demoPath: together ? "/templates/vdvoem" : "/templates/quiet-garden",
    previewImagePath: together
      ? "/templates/vdvoem/cover.svg"
      : "/templates/quiet-garden/garden.svg",
  };
}
