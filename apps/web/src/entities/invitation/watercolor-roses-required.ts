import type { WatercolorRosesContentDto } from "@shared/api";
import { greenGardenMissingFields } from "./green-garden-required";

export function watercolorRosesMissingFields(
  title: string,
  content: Pick<
    WatercolorRosesContentDto,
    | "firstName"
    | "secondName"
    | "date"
    | "schedule"
    | "venueName"
    | "venueAddress"
  >,
  locale: "ru" | "en",
) {
  const missing = greenGardenMissingFields(title, content, locale);
  if (!content.venueName.trim())
    missing.push(locale === "ru" ? "Название места" : "Venue name");
  if (!content.venueAddress.trim())
    missing.push(locale === "ru" ? "Адрес" : "Address");
  return missing;
}
