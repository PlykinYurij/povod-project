import { getSchemaPath } from "@nestjs/swagger";
import {
  GREEN_GARDEN_VERSION_ID,
  GreenGardenContentDto,
  createGreenGardenDraft,
  validateGreenGardenComplete,
  validateGreenGardenContent,
  validateGreenGardenDraft,
} from "./green-garden/green-garden-template";
import {
  ROMANTIC_VERSION_ID,
  RomanticContentDto,
  createRomanticDraft,
  validateRomanticComplete,
  validateRomanticContent,
  validateRomanticDraft,
} from "./romantic/romantic-template";
import {
  WATERCOLOR_ROSES_VERSION_ID,
  WatercolorRosesContentDto,
  createWatercolorRosesDraft,
  validateWatercolorRosesComplete,
  validateWatercolorRosesContent,
  validateWatercolorRosesDraft,
} from "./watercolor-roses/watercolor-roses-template";
import {
  WARM_PORTRAIT_VERSION_ID,
  WarmPortraitContentDto,
  createWarmPortraitDraft,
  validateWarmPortraitComplete,
  validateWarmPortraitContent,
  validateWarmPortraitDraft,
} from "./warm-portrait/warm-portrait-template";
import { OLIVE_LETTER_TEMPLATE_VERSION_ID, OliveLetterContentDto } from "./olive-letter/olive-letter-content.dto";
import { createOliveLetterDraft, validateOliveLetterComplete, validateOliveLetterContent, validateOliveLetterDraft } from "./olive-letter/olive-letter-template";
import {
  ANNIVERSARY_TEMPLATE_VERSION_ID,
  AnniversaryContentDto,
} from "./anniversary/anniversary-content.dto";
import { createAnniversaryDraft } from "./anniversary/anniversary-template";
import {
  validateAnniversaryComplete,
  validateAnniversaryContent,
  validateAnniversaryDraft,
} from "./anniversary/validate-anniversary";
import {
  CONFETTI_TEMPLATE_VERSION_ID,
  ConfettiContentDto,
} from "./confetti/confetti-content.dto";
import { createConfettiDraft } from "./confetti/confetti-template";
import {
  validateConfettiComplete,
  validateConfettiContent,
  validateConfettiDraft,
} from "./confetti/validate-confetti";
import type { GardenTemplateService } from "./garden/garden-template.service";
import { createTogetherDraft } from "./together/together-template";
import { ApiError } from "../../http/api-error";
import { GardenContentDto } from "./garden/garden-content.dto";
import {
  validateGardenComplete,
  validateGardenContent,
  validateGardenDraft,
} from "./garden/validate-garden";
import {
  TogetherContentDto,
  TOGETHER_TEMPLATE_VERSION_ID,
} from "./together/together-content.dto";
import {
  validateTogetherComplete,
  validateTogetherContent,
  validateTogetherDraft,
} from "./together/validate-together";

export const GARDEN_VERSION_ID = "wedding-garden-v1";
export const TEMPLATE_VERSION_IDS = [
  GARDEN_VERSION_ID,
  TOGETHER_TEMPLATE_VERSION_ID,
  CONFETTI_TEMPLATE_VERSION_ID,
  ANNIVERSARY_TEMPLATE_VERSION_ID,
  OLIVE_LETTER_TEMPLATE_VERSION_ID,
  GREEN_GARDEN_VERSION_ID,
  ROMANTIC_VERSION_ID,
  WATERCOLOR_ROSES_VERSION_ID,
  WARM_PORTRAIT_VERSION_ID,
] as const;
export type TemplateVersionId = (typeof TEMPLATE_VERSION_IDS)[number];
export type TemplateContent =
  GardenContentDto | TogetherContentDto | ConfettiContentDto | AnniversaryContentDto | OliveLetterContentDto | GreenGardenContentDto | RomanticContentDto | WatercolorRosesContentDto | WarmPortraitContentDto;

export const templateContentModels = [
  GardenContentDto,
  TogetherContentDto,
  ConfettiContentDto,
  AnniversaryContentDto,
  OliveLetterContentDto,
  GreenGardenContentDto,
  RomanticContentDto,
  WatercolorRosesContentDto,
  WarmPortraitContentDto,
];
export const templateContentSchema = {
  oneOf: templateContentModels.map((model) => ({ $ref: getSchemaPath(model) })),
};

export function createTemplateDraft(
  garden: GardenTemplateService,
  version: string,
  title: string,
) {
  if (version === WARM_PORTRAIT_VERSION_ID) return createWarmPortraitDraft(title);
  if (version === WATERCOLOR_ROSES_VERSION_ID) return createWatercolorRosesDraft(title);
  if (version === ROMANTIC_VERSION_ID) return createRomanticDraft(title);
  if (version === GREEN_GARDEN_VERSION_ID)
    return createGreenGardenDraft(title);
  if (version === OLIVE_LETTER_TEMPLATE_VERSION_ID)
    return createOliveLetterDraft(title);
  if (version === ANNIVERSARY_TEMPLATE_VERSION_ID)
    return createAnniversaryDraft(title);
  if (version === CONFETTI_TEMPLATE_VERSION_ID)
    return createConfettiDraft(title);
  return version === TOGETHER_TEMPLATE_VERSION_ID
    ? createTogetherDraft(title)
    : garden.createDraft(version, title);
}

export function templateValidators(version: string) {
  switch (version) {
    case WARM_PORTRAIT_VERSION_ID:
      return {
        draft: validateWarmPortraitDraft,
        complete: validateWarmPortraitComplete,
        content: validateWarmPortraitContent,
      };
    case WATERCOLOR_ROSES_VERSION_ID:
      return {
        draft: validateWatercolorRosesDraft,
        complete: validateWatercolorRosesComplete,
        content: validateWatercolorRosesContent,
      };
    case ROMANTIC_VERSION_ID:
      return {
        draft: validateRomanticDraft,
        complete: validateRomanticComplete,
        content: validateRomanticContent,
      };
    case GREEN_GARDEN_VERSION_ID:
      return {
        draft: validateGreenGardenDraft,
        complete: validateGreenGardenComplete,
        content: validateGreenGardenContent,
      };
    case OLIVE_LETTER_TEMPLATE_VERSION_ID:
      return {
        draft: validateOliveLetterDraft,
        complete: validateOliveLetterComplete,
        content: validateOliveLetterContent,
      };
    case ANNIVERSARY_TEMPLATE_VERSION_ID:
      return {
        draft: validateAnniversaryDraft,
        complete: validateAnniversaryComplete,
        content: validateAnniversaryContent,
      };
    case GARDEN_VERSION_ID:
      return {
        draft: validateGardenDraft,
        complete: validateGardenComplete,
        content: validateGardenContent,
      };
    case TOGETHER_TEMPLATE_VERSION_ID:
      return {
        draft: validateTogetherDraft,
        complete: validateTogetherComplete,
        content: validateTogetherContent,
      };
    case CONFETTI_TEMPLATE_VERSION_ID:
      return {
        draft: validateConfettiDraft,
        complete: validateConfettiComplete,
        content: validateConfettiContent,
      };
    default:
      throw new ApiError(404, "TEMPLATE_NOT_FOUND", "Шаблон не найден");
  }
}

export function templatePhoto(content: TemplateContent) {
  if ("heroMediaId" in content)
    return { id: content.heroMediaId, path: "content.heroMediaId" };
  if ("photo" in content)
    return { id: content.photo.mediaId, path: "content.photo.mediaId" };
  return { id: null, path: "content" };
}

export function withPublicPhoto(
  content: TemplateContent,
  token: string | null,
): TemplateContent {
  if ("heroMediaId" in content) return { ...content, heroMediaId: token };
  if ("photo" in content)
    return { ...content, photo: { ...content.photo, mediaId: token } };
  return content;
}
