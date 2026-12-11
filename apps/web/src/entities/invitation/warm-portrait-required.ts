import type { WarmPortraitContentDto } from "@shared/api";
import { greenGardenMissingFields } from "./green-garden-required";

export function warmPortraitMissingFields(
  title: string,
  content: Pick<
    WarmPortraitContentDto,
    "firstName" | "secondName" | "date" | "schedule"
  > & { blocks: Pick<WarmPortraitContentDto["blocks"], "schedule"> },
  locale: "ru" | "en",
) {
  return greenGardenMissingFields(
    title,
    { ...content, schedule: content.blocks.schedule ? content.schedule : [] },
    locale,
  );
}
