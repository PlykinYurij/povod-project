import type { RsvpFormSchema } from "../../database/generated/client";
import type { PublicRsvpFormDto } from "./rsvp.dto";
import { OLIVE_LETTER_TEMPLATE_VERSION_ID } from "../templates/olive-letter/olive-letter-content.dto";

import { WARM_PORTRAIT_VERSION_ID } from "../templates/warm-portrait/warm-portrait-template";

export const RSVP_NAME_MAX_LENGTH = 80;
export const RSVP_MAX_COMPANIONS = 2;
export const RSVP_ATTENDANCE = ["yes", "no"] as const;

export function supportsGuestRsvp(templateVersionId: string, content: unknown): boolean {
  if (templateVersionId !== WARM_PORTRAIT_VERSION_ID)
    return templateVersionId !== OLIVE_LETTER_TEMPLATE_VERSION_ID;
  if (!content || typeof content !== "object" || !("blocks" in content))
    return false;
  const { blocks } = content;
  return !!blocks && typeof blocks === "object" && "rsvp" in blocks && blocks.rsvp === true;
}

export function describeRsvpForm(
  formVersionId: string,
  schema: RsvpFormSchema,
): PublicRsvpFormDto {
  switch (schema) {
    case "garden_v1":
      return {
        formVersionId,
        schema: "garden-v1",
        nameMaxLength: RSVP_NAME_MAX_LENGTH,
        maxCompanions: RSVP_MAX_COMPANIONS,
      };
  }
}
