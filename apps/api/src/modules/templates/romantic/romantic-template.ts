import { applyDecorators } from "@nestjs/common";
import { ApiProperty } from "@nestjs/swagger";
import { plainToInstance, Type, type ClassConstructor } from "class-transformer";
import {
  ArrayMaxSize,
  IsArray,
  IsDefined,
  IsIn,
  IsObject,
  IsString,
  MaxLength,
  ValidateNested,
  validateSync,
} from "class-validator";
import { ApiError, type FieldErrorDto } from "../../../http/api-error";
import { reservedFieldErrors, validationFields } from "../../../http/validation-errors";
import { IsGardenValue } from "../garden/content-constraints";

export const ROMANTIC_VERSION_ID = "romantic-v1";

function Text(maxLength: number): PropertyDecorator {
  return applyDecorators(
    ApiProperty({ type: String, maxLength }),
    IsString(),
    MaxLength(maxLength),
  );
}

function Section(type: ClassConstructor<object>): PropertyDecorator {
  return applyDecorators(
    ApiProperty({ type }),
    IsDefined(),
    IsObject(),
    ValidateNested(),
    Type(() => type),
  );
}

export class RomanticScheduleDto {
  @Text(5) @IsGardenValue("time") time!: string;
  @Text(400) description!: string;
}

export class RomanticContentDto {
  @ApiProperty({ enum: ["ru", "en"] }) @IsIn(["ru", "en"]) locale!: "ru" | "en";
  @Text(20) firstName!: string;
  @Text(20) secondName!: string;
  @Text(10) @IsGardenValue("date") date!: string;
  @Text(80) greeting!: string;
  @Text(4000) message!: string;
  @ApiProperty({ type: [RomanticScheduleDto], maxItems: 5 })
  @IsArray()
  @ArrayMaxSize(5)
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => RomanticScheduleDto)
  schedule!: RomanticScheduleDto[];
  @Text(2000) ceremony!: string;
  @Text(2000) venue!: string;
  @Text(2000) dressCode!: string;
  @Text(2000) transfer!: string;
  @Text(2000) gifts!: string;
  @Text(2000) signoff!: string;
}

class RomanticDraftDto {
  @IsIn([ROMANTIC_VERSION_ID]) templateVersionId!: typeof ROMANTIC_VERSION_ID;
  @Text(24) title!: string;
  @Section(RomanticContentDto) content!: RomanticContentDto;
}

function invalid(fields: FieldErrorDto[]) {
  return new ApiError(422, "VALIDATION_FAILED", "Проверьте поля", fields);
}

function validate<T extends object>(type: ClassConstructor<T>, input: unknown): T {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw invalid([{ path: "content", code: "INVALID_VALUE" }]);
  const reserved = reservedFieldErrors(input);
  if (reserved.length) throw invalid(reserved);
  const dto = plainToInstance(type, input);
  const fields = validationFields(validateSync(dto, {
    whitelist: true,
    forbidNonWhitelisted: true,
    forbidUnknownValues: true,
    validationError: { target: false, value: false },
  }));
  if (fields.length) throw invalid(fields);
  return dto;
}

export function validateRomanticContent(input: unknown) {
  return validate(RomanticContentDto, input);
}

export function validateRomanticDraft(input: unknown) {
  return validate(RomanticDraftDto, input);
}

export function validateRomanticComplete(input: unknown) {
  const draft = validateRomanticDraft(input);
  const { firstName, secondName, date, schedule } = draft.content;
  const required = {
    title: draft.title,
    "content.firstName": firstName,
    "content.secondName": secondName,
    "content.date": date,
  };
  const fields = Object.entries(required).flatMap(([path, value]) =>
    value.trim() ? [] : [{ path, code: "REQUIRED" }],
  );
  for (const [index, item] of schedule.entries()) {
    for (const field of ["time", "description"] as const) {
      if (!item[field].trim())
        fields.push({ path: `content.schedule.${index}.${field}`, code: "REQUIRED" });
    }
  }
  if (fields.length) throw invalid(fields);
  return draft;
}

export function createRomanticDraft(title: string) {
  return validateRomanticDraft({
    templateVersionId: ROMANTIC_VERSION_ID,
    title,
    content: {
      locale: "ru",
      firstName: "",
      secondName: "",
      date: "",
      greeting: "Дорогие и любимые!",
      message: "",
      schedule: [],
      ceremony: "",
      venue: "",
      dressCode: "",
      transfer: "",
      gifts: "",
      signoff: "",
    },
  });
}
