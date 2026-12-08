import type { GreenGardenContentDto } from "@shared/api";

export function greenGardenMissingFields(
  title: string,
  content: Pick<
    GreenGardenContentDto,
    "firstName" | "secondName" | "date" | "schedule"
  >,
  locale: "ru" | "en",
) {
  const ru = locale === "ru";
  const required = [
    [title, ru ? "Название проекта" : "Project title"],
    [content.firstName, ru ? "Первое имя" : "First name"],
    [content.secondName, ru ? "Второе имя" : "Second name"],
    [content.date, ru ? "Дата" : "Date"],
  ];
  const missing = required
    .filter(([value]) => !value.trim())
    .map(([, label]) => label);
  content.schedule.forEach(({ time, description }, index) => {
    const entry = ru
      ? `Расписание, пункт ${index + 1}`
      : `Schedule, entry ${index + 1}`;
    if (!time.trim()) missing.push(`${entry} — ${ru ? "время" : "time"}`);
    if (!description.trim())
      missing.push(`${entry} — ${ru ? "описание" : "description"}`);
  });
  return missing;
}
