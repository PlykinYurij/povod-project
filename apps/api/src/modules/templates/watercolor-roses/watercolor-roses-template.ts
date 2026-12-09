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
import { IsGardenValue } from "../garden/content-constraints";

export const WATERCOLOR_ROSES_VERSION_ID = "watercolor-roses-v1";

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

export class WatercolorRosesScheduleDto {
  @Text(5) @IsGardenValue("time") time!: string;
  @Text(400) description!: string;
}

export class WatercolorRosesContentDto {
  @ApiProperty({ enum: ["ru", "en"] }) @IsIn(["ru", "en"]) locale!: "ru" | "en";
  @Text(20) firstName!: string;
  @Text(20) secondName!: string;
  @Text(10) @IsGardenValue("date") date!: string;
  @Text(80) greeting!: string;
  @Text(4000) message!: string;
  @ApiProperty({ type: [WatercolorRosesScheduleDto], maxItems: 5 })
  @IsArray()
  @ArrayMaxSize(5)
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => WatercolorRosesScheduleDto)
  schedule!: WatercolorRosesScheduleDto[];
  @Text(2000) dressCode!: string;
  @ApiProperty({ type: [String], maxItems: 5 })
  @IsArray()
  @ArrayMaxSize(5)
  @Matches(/^#[\da-f]{6}$/i, { each: true })
  palette!: string[];
  @Text(80) venueName!: string;
  @Text(150) venueAddress!: string;
  @Text(400) venueNote!: string;
}

class WatercolorRosesDraftDto {
  @IsIn([WATERCOLOR_ROSES_VERSION_ID]) templateVersionId!: typeof WATERCOLOR_ROSES_VERSION_ID;
  @Text(24) title!: string;
  @Section(WatercolorRosesContentDto) content!: WatercolorRosesContentDto;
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

export function validateWatercolorRosesContent(input: unknown) {
  return validate(WatercolorRosesContentDto, input);
}

export function validateWatercolorRosesDraft(input: unknown) {
  return validate(WatercolorRosesDraftDto, input);
}

export function validateWatercolorRosesComplete(input: unknown) {
  const draft = validateWatercolorRosesDraft(input);
  const { firstName, secondName, date, venueName, venueAddress, schedule } = draft.content;
  const required = {
    title: draft.title,
    "content.firstName": firstName,
    "content.secondName": secondName,
    "content.date": date,
    "content.venueName": venueName,
    "content.venueAddress": venueAddress,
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

export function createWatercolorRosesDraft(title: string) {
  return validateWatercolorRosesDraft({
    templateVersionId: WATERCOLOR_ROSES_VERSION_ID,
    title,
    content: {
      locale: "ru",
      firstName: "",
      secondName: "",
      date: "",
      greeting: "Дорогие и любимые!",
      message: "",
      schedule: [],
      dressCode: "",
      palette: ["#F5DFDF", "#DFB1B6", "#B07585", "#A9A187", "#6F7161"],
      venueName: "",
      venueAddress: "",
      venueNote: "",
    },
  });
}
