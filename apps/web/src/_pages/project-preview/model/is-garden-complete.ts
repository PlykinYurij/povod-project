import { warmPortraitMissingFields } from "@entities/invitation/warm-portrait-required";
import { watercolorRosesMissingFields } from "@entities/invitation/watercolor-roses-required";
import type { ProjectDto } from "@shared/api";

export function isGardenComplete({ content, title }: ProjectDto): boolean {
  if ("paletteWomen" in content)
    return (
      warmPortraitMissingFields(title, content, content.locale).length === 0
    );
  if ("venueAddress" in content)
    return (
      watercolorRosesMissingFields(title, content, content.locale).length === 0
    );
  if ("schedule" in content)
    return (
      [title, content.firstName, content.secondName, content.date].every(
        (value) => value.trim(),
      ) &&
      content.schedule.every(
        ({ time, description }) => time.trim() && description.trim(),
      )
    );
  if ("letter_1" in content)
    return (
      [
        title,
        content.name_1,
        content.name_2,
        content.date,
        content.guestArrivalTime,
        content.venue,
      ].every((value) => value.trim() !== "") &&
      content.program.every(
        ({ enabled, time, title: stageTitle }) =>
          !enabled || (time.trim() !== "" && stageTitle.trim() !== ""),
      )
    );
  if ("celebrant" in content)
    return [
      title,
      content.celebrant,
      content.event.date,
      content.event.startTime,
      content.event.timeZone,
      content.venue.name,
      content.venue.address,
      content.copy.rsvpAction,
    ].every((value) => value.trim() !== "");
  if ("celebrantName" in content)
    return [
      title,
      content.celebrantName,
      content.event.date,
      content.event.startTime,
      content.event.timeZone,
      content.venue.name,
      content.venue.address,
      content.copy.rsvpAction,
    ].every((value) => value.trim() !== "");
  if ("photo" in content)
    return [
      title,
      content.names.first,
      content.names.second,
      content.event.date,
      content.event.startTime,
      content.event.timeZone,
      content.venue.name,
      content.venue.address,
      content.copy.rsvpAction,
    ].every((value) => value.trim() !== "");
  const { names, event, venue, program } = content;
  const required = [
    title,
    names.first,
    names.second,
    event.localDate,
    event.localTime,
    event.timeZone,
    venue.name,
    venue.address,
  ];
  return (
    required.every((value) => value.trim() !== "") &&
    (program === null ||
      (program.length > 0 &&
        program.every(({ time, text }) => time.trim() && text.trim())))
  );
}
