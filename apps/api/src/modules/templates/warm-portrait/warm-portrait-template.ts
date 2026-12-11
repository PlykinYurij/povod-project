import { applyDecorators } from "@nestjs/common";
import { ApiProperty } from "@nestjs/swagger";
import { plainToInstance, Type, type ClassConstructor } from "class-transformer";
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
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

export const WARM_PORTRAIT_VERSION_ID = "warm-portrait-v1";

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

export class WarmPortraitScheduleDto {
  @Text(5) @IsGardenValue("time") time!: string;
  @Text(400) description!: string;
}

export class WarmPortraitBlocksDto {
  @ApiProperty({ type: Boolean }) @IsBoolean() welcome!: boolean;
  @ApiProperty({ type: Boolean }) @IsBoolean() calendar!: boolean;
  @ApiProperty({ type: Boolean }) @IsBoolean() dress!: boolean;
  @ApiProperty({ type: Boolean }) @IsBoolean() gifts!: boolean;
  @ApiProperty({ type: Boolean }) @IsBoolean() schedule!: boolean;
  @ApiProperty({ type: Boolean }) @IsBoolean() venue!: boolean;
  @ApiProperty({ type: Boolean }) @IsBoolean() rsvp!: boolean;
  @ApiProperty({ type: Boolean }) @IsBoolean() contacts!: boolean;
}

export class WarmPortraitContactDto {
  @Text(80) name!: string;
  @Text(32) @Matches(/^(?:\+?[0-9][0-9 ()-]*|)$/) phone!: string;
}

export class WarmPortraitContentDto {
  @ApiProperty({ enum: ["ru", "en"] }) @IsIn(["ru", "en"]) locale!: "ru" | "en";
  @Text(20) firstName!: string;
  @Text(20) secondName!: string;
  @Text(10) @IsGardenValue("date") date!: string;
  @Text(80) greeting!: string;
  @Text(4000) message!: string;
  @ApiProperty({ type: [WarmPortraitScheduleDto], maxItems: 5 })
  @IsArray()
  @ArrayMaxSize(5)
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => WarmPortraitScheduleDto)
  schedule!: WarmPortraitScheduleDto[];
  @Section(AnniversaryPhotoDto) photo!: AnniversaryPhotoDto;
  @Section(WarmPortraitBlocksDto) blocks!: WarmPortraitBlocksDto;
  @Text(2000) dressCode!: string;
  @Text(2000) dressMenNote!: string;
  @Text(2000) dressNote!: string;
  @Text(2000) gifts!: string;
  @Text(2000) giftsNote!: string;
  @Text(2000) rsvpNote!: string;
  @ApiProperty({ type: [String], maxItems: 5 })
  @IsArray()
  @ArrayMaxSize(5)
  @Matches(/^#[\da-f]{6}$/i, { each: true })
  paletteWomen!: string[];
  @ApiProperty({ type: [String], maxItems: 2 })
  @IsArray()
  @ArrayMaxSize(2)
  @Matches(/^#[\da-f]{6}$/i, { each: true })
  paletteMen!: string[];
  @ApiProperty({ type: [WarmPortraitContactDto], maxItems: 4 })
  @IsArray()
  @ArrayMaxSize(4)
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => WarmPortraitContactDto)
  contacts!: WarmPortraitContactDto[];
  @Text(80) venueName!: string;
  @Text(150) venueAddress!: string;
  @Text(400) venueNote!: string;
}

class WarmPortraitDraftDto {
  @IsIn([WARM_PORTRAIT_VERSION_ID]) templateVersionId!: typeof WARM_PORTRAIT_VERSION_ID;
  @Text(24) title!: string;
  @Section(WarmPortraitContentDto) content!: WarmPortraitContentDto;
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

export function validateWarmPortraitContent(input: unknown) {
  return validate(WarmPortraitContentDto, input);
}

export function validateWarmPortraitDraft(input: unknown) {
  return validate(WarmPortraitDraftDto, input);
}

export function validateWarmPortraitComplete(input: unknown) {
  const draft = validateWarmPortraitDraft(input);
  const { firstName, secondName, date, blocks, schedule } = draft.content;
  const required = {
    title: draft.title,
    "content.firstName": firstName,
    "content.secondName": secondName,
    "content.date": date,
  };
  const fields = Object.entries(required).flatMap(([path, value]) =>
    value.trim() ? [] : [{ path, code: "REQUIRED" }],
  );
  for (const [index, item] of (blocks.schedule ? schedule : []).entries()) {
    for (const field of ["time", "description"] as const) {
      if (!item[field].trim())
        fields.push({ path: `content.schedule.${index}.${field}`, code: "REQUIRED" });
    }
  }
  if (fields.length) throw invalid(fields);
  return draft;
}

export function createWarmPortraitDraft(title: string) {
  return validateWarmPortraitDraft({
    templateVersionId: WARM_PORTRAIT_VERSION_ID,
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
      photo: { mediaId: null, alt: "" },
      blocks: {
        welcome: true,
        calendar: true,
        dress: true,
        gifts: true,
        schedule: true,
        venue: true,
        rsvp: true,
        contacts: true,
      },
      dressMenNote: "",
      dressNote: "",
      gifts: "",
      giftsNote: "",
      rsvpNote: "",
      paletteWomen: ["#F5DFDF", "#DFB1B6", "#B07585", "#A9A187", "#6F7161"],
      paletteMen: ["#64605A", "#2B2927"],
      contacts: [],
      venueName: "",
      venueAddress: "",
      venueNote: "",
    },
  });
}

export function publicWarmPortraitContent(content: WarmPortraitContentDto): WarmPortraitContentDto {
  const { blocks } = content;
  return {
    ...content,
    ...(blocks.welcome ? {} : { greeting: "", message: "" }),
    ...(blocks.dress ? {} : {
      dressCode: "", dressMenNote: "", dressNote: "", paletteWomen: [], paletteMen: [],
    }),
    ...(blocks.gifts ? {} : { gifts: "", giftsNote: "" }),
    ...(blocks.schedule ? {} : { schedule: [] }),
    ...(blocks.venue ? {} : { venueName: "", venueAddress: "", venueNote: "" }),
    ...(blocks.rsvp ? {} : { rsvpNote: "" }),
    ...(blocks.contacts ? {} : { contacts: [] }),
  };
}
