import { plainToClass, type ClassConstructor } from "class-transformer";
import { validateSync } from "class-validator";
import { ApiError, type FieldErrorDto } from "../../../http/api-error";
import {
  reservedFieldErrors,
  validationFields,
} from "../../../http/validation-errors";
import {
  OLIVE_LETTER_TEMPLATE_VERSION_ID,
  OliveLetterContentDto,
  OliveLetterDraftDto,
  oliveLetterStageIds,
} from "./olive-letter-content.dto";

function invalid(fields: FieldErrorDto[]) {
  return new ApiError(422, "VALIDATION_FAILED", "Проверьте поля", fields);
}

function validate<T extends object>(
  type: ClassConstructor<T>,
  input: unknown,
): T {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw invalid([{ path: "content", code: "INVALID_VALUE" }]);
  }
  const reserved = reservedFieldErrors(input);
  if (reserved.length) throw invalid(reserved);
  const dto = plainToClass(type, input);
  const fields = validationFields(
    validateSync(dto, {
      whitelist: true,
      forbidNonWhitelisted: true,
      forbidUnknownValues: true,
      validationError: { target: false, value: false },
    }),
  );
  if (fields.length) throw invalid(fields);
  return dto;
}

export function validateOliveLetterContent(input: unknown) {
  const content = validate(OliveLetterContentDto, input);
  validateMapUrl(content);
  return content;
}

export function validateOliveLetterDraft(input: unknown) {
  const draft = validate(OliveLetterDraftDto, input);
  validateMapUrl(draft.content);
  return draft;
}

function validateMapUrl(content: OliveLetterContentDto) {
  const map = content.mapUrl ? URL.parse(content.mapUrl) : null;
  if (
    content.mapUrl &&
    (map?.origin !== "https://yandex.ru" ||
      map.username ||
      map.password ||
      !map.pathname.startsWith("/maps/"))
  ) {
    throw invalid([{ path: "content.mapUrl", code: "INVALID_VALUE" }]);
  }
}

export function validateOliveLetterComplete(input: unknown) {
  const draft = validateOliveLetterDraft(input);
  const { name_1, name_2, date, venue, guestArrivalTime } = draft.content;
  const required = {
    title: draft.title,
    "content.name_1": name_1,
    "content.name_2": name_2,
    "content.date": date,
    "content.venue": venue,
    "content.guestArrivalTime": guestArrivalTime,
  };
  const fields = Object.entries(required).flatMap(([path, value]) =>
    value.trim() ? [] : [{ path, code: "REQUIRED" }],
  );
  for (const [index, stage] of draft.content.program.entries()) {
    if (!stage.enabled) continue;
    for (const field of ["time", "title"] as const) {
      if (!stage[field].trim())
        fields.push({
          path: `content.program.${index}.${field}`,
          code: "REQUIRED",
        });
    }
  }
  if (fields.length) throw invalid(fields);
  return draft;
}

export function createOliveLetterDraft(title: string) {
  return validateOliveLetterDraft({
    title,
    templateVersionId: OLIVE_LETTER_TEMPLATE_VERSION_ID,
    content: {
      locale: "ru",
      letter_1: "",
      letter_2: "",
      name_1: "",
      name_2: "",
      date: "",
      invitation_text: "Приглашаем вас на нашу свадьбу",
      welcome_text: "Будем рады видеть вас!",
      greeting: "Дорогие наши!",
      message: "Мы хотим разделить этот день с вами.",
      signOff: "С любовью,",
      guestArrivalTime: "",
      venue: "",
      mapUrl: "",
      programTitle: "Программа дня",
      program: oliveLetterStageIds.map((id) => ({
        id,
        enabled: false,
        time: "",
        title: "",
        description: "",
      })),
      dressTitle: "Дресс-код",
      dressText: "Будем рады, если вы поддержите палитру свадьбы.",
      palette: ["#eee8df", "#cfcdbb", "#929477", "#464b36"],
      giftsTitle: "Пожелания о подарках",
      giftsText: "Ваше присутствие — лучший подарок для нас.",
      photo: { mediaId: null, alt: "" },
    },
  });
}
