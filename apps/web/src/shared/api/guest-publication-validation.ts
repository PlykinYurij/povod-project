import { isProjectId } from "@shared/config/project-navigation";

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function safePublicationUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      !url.port &&
      !url.username &&
      !url.password &&
      url.pathname === "/" &&
      !url.search &&
      !url.hash &&
      url.href === value
    );
  } catch {
    return false;
  }
}

export function isPublicationReceipt(value: unknown): boolean {
  return (
    record(value) &&
    typeof value.snapshotId === "string" &&
    isProjectId(value.snapshotId) &&
    typeof value.publicationId === "string" &&
    isProjectId(value.publicationId) &&
    safePublicationUrl(value.url) &&
    typeof value.requestVersion === "number" &&
    Number.isSafeInteger(value.requestVersion) &&
    typeof value.publishedAt === "string" &&
    Number.isFinite(Date.parse(value.publishedAt)) &&
    typeof value.expiresAt === "string" &&
    Number.isFinite(Date.parse(value.expiresAt))
  );
}

function validDimension(value: unknown): boolean {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value > 0 &&
    value <= 1600
  );
}

function hasText(value: unknown, fields: readonly string[]): boolean {
  return (
    record(value) && fields.every((field) => typeof value[field] === "string")
  );
}

function isTogetherContent(content: Record<string, unknown>): boolean {
  return (
    (content.locale === "ru" || content.locale === "en") &&
    hasText(content.names, ["first", "second"]) &&
    hasText(content.event, ["date", "startTime", "timeZone"]) &&
    hasText(content.venue, ["name", "address"]) &&
    hasText(content.photo, ["alt"]) &&
    record(content.note) &&
    typeof content.note.enabled === "boolean" &&
    hasText(content.note, ["heading", "body"]) &&
    hasText(content.copy, [
      "heroLabel",
      "separator",
      "intro",
      "eventHeading",
      "dateLabel",
      "venueLabel",
      "photoHeading",
      "rsvpHeading",
      "rsvpIntro",
      "rsvpAction",
      "signoff",
    ])
  );
}

function isConfettiContent(content: Record<string, unknown>): boolean {
  return (
    (content.locale === "ru" || content.locale === "en") &&
    typeof content.celebrantName === "string" &&
    !("names" in content) &&
    hasText(content.event, ["date", "startTime", "timeZone"]) &&
    hasText(content.venue, ["name", "address"]) &&
    hasText(content.photo, ["alt"]) &&
    record(content.note) &&
    typeof content.note.enabled === "boolean" &&
    hasText(content.note, ["heading", "body"]) &&
    hasText(content.copy, [
      "invitationLabel",
      "intro",
      "whenHeading",
      "whereHeading",
      "dateLabel",
      "timeLabel",
      "photoHeading",
      "rsvpHeading",
      "rsvpIntro",
      "rsvpAction",
      "signoff",
    ])
  );
}

function isAnniversaryContent(content: Record<string, unknown>): boolean {
  return (
    (content.locale === "ru" || content.locale === "en") &&
    typeof content.celebrant === "string" &&
    !("names" in content) &&
    hasText(content.event, ["date", "startTime", "timeZone"]) &&
    hasText(content.venue, ["name", "address"]) &&
    hasText(content.photo, ["alt"]) &&
    record(content.note) &&
    typeof content.note.enabled === "boolean" &&
    hasText(content.note, ["text"]) &&
    hasText(content.copy, [
      "eyebrow",
      "letter",
      "noteHeading",
      "placeHeading",
      "dateLabel",
      "caption",
      "photoHeading",
      "rsvpHeading",
      "rsvpIntro",
      "rsvpAction",
      "signoff",
    ])
  );
}

function isOliveLetterContent(content: Record<string, unknown>): boolean {
  const { photo, palette, program } = content;
  return (
    (content.locale === "ru" || content.locale === "en") &&
    [
      "letter_1",
      "letter_2",
      "name_1",
      "name_2",
      "date",
      "invitation_text",
      "welcome_text",
      "greeting",
      "message",
      "signOff",
      "guestArrivalTime",
      "venue",
      "mapUrl",
      "programTitle",
      "dressTitle",
      "dressText",
      "giftsTitle",
      "giftsText",
    ].every((key) => typeof content[key] === "string") &&
    record(photo) &&
    (photo.mediaId === null || typeof photo.mediaId === "string") &&
    typeof photo.alt === "string" &&
    Array.isArray(palette) &&
    palette.length === 4 &&
    palette.every(
      (color) => typeof color === "string" && /^#[\da-f]{6}$/i.test(color),
    ) &&
    Array.isArray(program) &&
    program.length <= 5 &&
    program.every(
      (stage) =>
        record(stage) &&
        typeof stage.id === "string" &&
        ["arrival", "ceremony", "photos", "dinner", "dancing"].includes(
          stage.id,
        ) &&
        typeof stage.enabled === "boolean" &&
        typeof stage.time === "string" &&
        typeof stage.title === "string" &&
        typeof stage.description === "string",
    )
  );
}

export function isGuestPublication(value: unknown): boolean {
  if (
    !record(value) ||
    (value.templateVersionId !== "wedding-garden-v1" &&
      value.templateVersionId !== "wedding-together-v1" &&
      value.templateVersionId !== "birthday-confetti-v1" &&
      value.templateVersionId !== "birthday-anniversary-v1" &&
      value.templateVersionId !== "olive-letter-v1" &&
      value.templateVersionId !== "green-garden-v1" &&
      value.templateVersionId !== "romantic-v1" &&
      value.templateVersionId !== "watercolor-roses-v1" &&
      value.templateVersionId !== "warm-portrait-v1") ||
    typeof value.snapshotId !== "string" ||
    !isProjectId(value.snapshotId) ||
    !record(value.content)
  )
    return false;
  if (value.templateVersionId === "warm-portrait-v1")
    return isWarmPortraitPublication(
      value.content,
      value.snapshotId,
      value.cover,
      value.rsvp,
    );
  if ("paletteWomen" in value.content) return false;
  if (
    value.templateVersionId === "olive-letter-v1"
      ? value.rsvp !== null
      : !record(value.rsvp) ||
        value.rsvp.formVersionId !== value.snapshotId ||
        value.rsvp.schema !== "garden-v1" ||
        value.rsvp.nameMaxLength !== 80 ||
        value.rsvp.maxCompanions !== 2
  )
    return false;
  const content = value.content;
  const greenGarden = value.templateVersionId === "green-garden-v1";
  if (value.templateVersionId === "watercolor-roses-v1")
    return (
      value.cover === null &&
      !("photo" in content) &&
      !("heroMediaId" in content) &&
      (content.locale === "ru" || content.locale === "en") &&
      hasText(content, [
        "firstName",
        "secondName",
        "date",
        "greeting",
        "message",
        "dressCode",
        "venueName",
        "venueAddress",
        "venueNote",
      ]) &&
      Array.isArray(content.palette) &&
      content.palette.length <= 5 &&
      content.palette.every(
        (color) => typeof color === "string" && /^#[\da-f]{6}$/i.test(color),
      ) &&
      Array.isArray(content.schedule) &&
      content.schedule.length <= 5 &&
      content.schedule.every((item) => hasText(item, ["time", "description"]))
    );
  if ("venueAddress" in content) return false;
  if (value.templateVersionId === "romantic-v1")
    return (
      value.cover === null &&
      !("photo" in content) &&
      !("heroMediaId" in content) &&
      (content.locale === "ru" || content.locale === "en") &&
      hasText(content, [
        "firstName",
        "secondName",
        "date",
        "greeting",
        "message",
        "ceremony",
        "venue",
        "dressCode",
        "transfer",
        "gifts",
        "signoff",
      ]) &&
      Array.isArray(content.schedule) &&
      content.schedule.length <= 5 &&
      content.schedule.every((item) => hasText(item, ["time", "description"]))
    );
  if (greenGarden !== "schedule" in content || "ceremony" in content)
    return false;
  if ("letter_1" in content && value.templateVersionId !== "olive-letter-v1")
    return false;
  if (
    "celebrant" in content &&
    value.templateVersionId !== "birthday-anniversary-v1"
  )
    return false;
  const together = value.templateVersionId === "wedding-together-v1";
  if (
    greenGarden
      ? !isGreenGardenContent(content) || "heroMediaId" in content
      : value.templateVersionId === "olive-letter-v1"
        ? !isOliveLetterContent(content) || "heroMediaId" in content
        : value.templateVersionId === "birthday-anniversary-v1"
          ? !isAnniversaryContent(content) || "heroMediaId" in content
          : value.templateVersionId === "birthday-confetti-v1"
            ? !isConfettiContent(content) || "heroMediaId" in content
            : together
              ? !isTogetherContent(content) || "heroMediaId" in content
              : "photo" in content
  )
    return false;
  const photoId = record(content.photo)
    ? content.photo.mediaId
    : content.heroMediaId;
  if (value.cover === null) return photoId === null;
  return (
    record(value.cover) &&
    validDimension(value.cover.width) &&
    validDimension(value.cover.height) &&
    photoId === value.snapshotId
  );
}

function isGreenGardenContent(content: Record<string, unknown>): boolean {
  return (
    (content.locale === "ru" || content.locale === "en") &&
    hasText(content, [
      "firstName",
      "secondName",
      "date",
      "greeting",
      "message",
      "dressText",
      "gifts",
    ]) &&
    hasText(content.photo, ["alt"]) &&
    Array.isArray(content.palette) &&
    content.palette.every(
      (color) => typeof color === "string" && /^#[\da-f]{6}$/i.test(color),
    ) &&
    Array.isArray(content.schedule) &&
    content.schedule.every((item) => hasText(item, ["time", "description"]))
  );
}

export function isRsvpReceipt(value: unknown): boolean {
  return (
    record(value) &&
    typeof value.responseId === "string" &&
    isProjectId(value.responseId) &&
    typeof value.receivedAt === "string" &&
    Number.isFinite(Date.parse(value.receivedAt))
  );
}

function isWarmPortraitPublication(
  content: Record<string, unknown>,
  snapshotId: string,
  cover: unknown,
  rsvp: unknown,
): boolean {
  const { blocks, photo, contacts, schedule } = content;
  if (
    !record(blocks) ||
    ![
      "welcome",
      "calendar",
      "dress",
      "gifts",
      "schedule",
      "venue",
      "rsvp",
      "contacts",
    ].every((key) => typeof blocks[key] === "boolean")
  )
    return false;
  if (
    blocks.rsvp
      ? !record(rsvp) ||
        rsvp.formVersionId !== snapshotId ||
        rsvp.schema !== "garden-v1" ||
        rsvp.nameMaxLength !== 80 ||
        rsvp.maxCompanions !== 2
      : rsvp !== null
  )
    return false;
  if (
    !record(photo) ||
    typeof photo.alt !== "string" ||
    "heroMediaId" in content
  )
    return false;
  if (
    cover === null
      ? photo.mediaId !== null
      : !record(cover) ||
        photo.mediaId !== snapshotId ||
        !validDimension(cover.width) ||
        !validDimension(cover.height)
  )
    return false;
  const palette = (colors: unknown, limit: number) =>
    Array.isArray(colors) &&
    colors.length <= limit &&
    colors.every(
      (color) => typeof color === "string" && /^#[\da-f]{6}$/i.test(color),
    );
  return (
    (content.locale === "ru" || content.locale === "en") &&
    hasText(content, [
      "firstName",
      "secondName",
      "date",
      "greeting",
      "message",
      "dressCode",
      "dressMenNote",
      "dressNote",
      "gifts",
      "giftsNote",
      "rsvpNote",
      "venueName",
      "venueAddress",
      "venueNote",
    ]) &&
    palette(content.paletteWomen, 5) &&
    palette(content.paletteMen, 2) &&
    Array.isArray(schedule) &&
    schedule.length <= 5 &&
    schedule.every((entry) => hasText(entry, ["time", "description"])) &&
    Array.isArray(contacts) &&
    contacts.length <= 4 &&
    contacts.every((entry) => hasText(entry, ["name", "phone"]))
  );
}
