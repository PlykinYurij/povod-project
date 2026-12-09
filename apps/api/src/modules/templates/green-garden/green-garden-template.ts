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
  Matches,
  MaxLength,
  ValidateNested,
  validateSync,
} from "class-validator";
import { ApiError, type FieldErrorDto } from "../../../http/api-error";
import { reservedFieldErrors, validationFields } from "../../../http/validation-errors";
import { AnniversaryPhotoDto } from "../anniversary/anniversary-content.dto";
import { IsGardenValue } from "../garden/content-constraints";

export const GREEN_GARDEN_VERSION_ID = "green-garden-v1";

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

export class GreenGardenScheduleDto {
  @Text(5) @IsGardenValue("time") time!: string;
  @Text(400) description!: string;
}

export class GreenGardenContentDto {
  @ApiProperty({ enum: ["ru", "en"] }) @IsIn(["ru", "en"]) locale!: "ru" | "en";
  @Text(20) firstName!: string;
  @Text(20) secondName!: string;
  @Text(10) @IsGardenValue("date") date!: string;
  @Text(80) greeting!: string;
  @Text(4000) message!: string;
  @ApiProperty({ type: [GreenGardenScheduleDto], maxItems: 5 })
  @IsArray()
  @ArrayMaxSize(5)
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => GreenGardenScheduleDto)
  schedule!: GreenGardenScheduleDto[];
  @Text(2000) dressText!: string;
  @ApiProperty({ type: [String], maxItems: 6 })
  @IsArray()
  @ArrayMaxSize(6)
  @Matches(/^#[\da-f]{6}$/i, { each: true })
  palette!: string[];
  @Text(2000) gifts!: string;
  @Section(AnniversaryPhotoDto) photo!: AnniversaryPhotoDto;
}

class GreenGardenDraftDto {
  @IsIn([GREEN_GARDEN_VERSION_ID]) templateVersionId!: typeof GREEN_GARDEN_VERSION_ID;
  @Text(24) title!: string;
  @Section(GreenGardenContentDto) content!: GreenGardenContentDto;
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

export function validateGreenGardenContent(input: unknown) {
  return validate(GreenGardenContentDto, input);
}

export function validateGreenGardenDraft(input: unknown) {
  return validate(GreenGardenDraftDto, input);
}

export function validateGreenGardenComplete(input: unknown) {
  const draft = validateGreenGardenDraft(input);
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

export function createGreenGardenDraft(title: string) {
  return validateGreenGardenDraft({
    templateVersionId: GREEN_GARDEN_VERSION_ID,
    title,
    content: {
      locale: "ru",
      firstName: "",
      secondName: "",
      date: "",
      greeting: "Дорогие и любимые!",
      message: "",
      schedule: [],
      dressText: "",
      palette: ["#C6AD91", "#D5BFA7", "#AE8160", "#E7DFCB", "#7E522F", "#212121"],
      gifts: "",
      photo: { mediaId: null, alt: "" },
    },
  });
}
