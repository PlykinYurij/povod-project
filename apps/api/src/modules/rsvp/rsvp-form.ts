import type { RsvpFormSchema } from "../../database/generated/client";
import type { PublicRsvpFormDto } from "./rsvp.dto";
import { OLIVE_LETTER_TEMPLATE_VERSION_ID } from "../templates/olive-letter/olive-letter-content.dto";

export const RSVP_NAME_MAX_LENGTH = 80;
export const RSVP_MAX_COMPANIONS = 2;
export const RSVP_ATTENDANCE = ["yes", "no"] as const;

export function supportsGuestRsvp(templateVersionId: string): boolean {
  return templateVersionId !== OLIVE_LETTER_TEMPLATE_VERSION_ID;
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
