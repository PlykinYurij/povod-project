import { applyDecorators } from "@nestjs/common";
import { ApiProperty } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsDefined,
  IsIn,
  IsObject,
  IsString,
  Matches,
  MaxLength,
  ValidateNested,
  ArrayMinSize,
} from "class-validator";
import { AnniversaryPhotoDto } from "../anniversary/anniversary-content.dto";
import { IsGardenValue } from "../garden/content-constraints";

export const OLIVE_LETTER_TEMPLATE_VERSION_ID = "olive-letter-v1";
export const oliveLetterStageIds = [
  "arrival",
  "ceremony",
  "photos",
  "dinner",
  "dancing",
] as const;

function compactYandexMapUrl(value: unknown): unknown {
  if (typeof value !== "string") return value;
  const text = value.trim();
  if (text.length <= 200 || text.length > 8192) return text;
  const map = URL.parse(text);
  if (
    map?.origin !== "https://yandex.ru" ||
    map.username ||
    map.password ||
    !map.pathname.startsWith("/maps/")
  )
    return text;

  map.searchParams.delete("sctx");
  if (map.href.length <= 200) return map.href;

  const organization = /^ymapsbm1:\/\/org\?oid=(\d{1,20})$/.exec(
    map.searchParams.get("poi[uri]") ?? "",
  );
  return organization
    ? `https://yandex.ru/maps/org/${organization[1]}/`
    : map.href;
}

function Text(maxLength: number): PropertyDecorator {
  return applyDecorators(
    ApiProperty({ type: String, maxLength }),
    IsString(),
    MaxLength(maxLength),
  );
}

export class OliveLetterStageDto {
  @ApiProperty({ enum: [...oliveLetterStageIds] })
  @IsIn(oliveLetterStageIds)
  id!: (typeof oliveLetterStageIds)[number];
  @ApiProperty({ type: Boolean }) @IsBoolean() enabled!: boolean;
  @Text(5) @IsGardenValue("time") time!: string;
  @Text(80) title!: string;
  @Text(400) description!: string;
}

export class OliveLetterContentDto {
  @ApiProperty({ enum: ["ru", "en"] }) @IsIn(["ru", "en"]) locale!: "ru" | "en";
  @Text(1) @Matches(/^(?:\p{L})?$/u) letter_1!: string;
  @Text(1) @Matches(/^(?:\p{L})?$/u) letter_2!: string;
  @Text(20) name_1!: string;
  @Text(20) name_2!: string;
  @Text(10) @IsGardenValue("date") date!: string;
  @Text(160) invitation_text!: string;
  @Text(160) welcome_text!: string;
  @Text(80) greeting!: string;
  @Text(4000) message!: string;
  @Text(80) signOff!: string;
  @Text(5) @IsGardenValue("time") guestArrivalTime!: string;
  @Text(150) venue!: string;
  @Transform(({ value }) => compactYandexMapUrl(value), { toClassOnly: true })
  @Text(200)
  @IsGardenValue("route")
  mapUrl!: string;
  @Text(80) programTitle!: string;
  @ApiProperty({ type: () => [OliveLetterStageDto], maxItems: 5 })
  @IsArray()
  @ArrayMaxSize(5)
  @ArrayUnique((stage: OliveLetterStageDto | null) => stage?.id)
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => OliveLetterStageDto)
  program!: OliveLetterStageDto[];
  @Text(80) dressTitle!: string;
  @Text(2000) dressText!: string;
  @ApiProperty({ type: [String], minItems: 4, maxItems: 4 })
  @IsArray()
  @ArrayMinSize(4)
  @ArrayMaxSize(4)
  @Matches(/^#[\da-f]{6}$/i, { each: true })
  palette!: string[];
  @Text(80) giftsTitle!: string;
  @Text(2000) giftsText!: string;

  @ApiProperty({ type: AnniversaryPhotoDto })
  @IsDefined()
  @IsObject()
  @ValidateNested()
  @Type(() => AnniversaryPhotoDto)
  photo!: AnniversaryPhotoDto;
}

export class OliveLetterDraftDto {
  @ApiProperty({ enum: [OLIVE_LETTER_TEMPLATE_VERSION_ID] })
  @IsIn([OLIVE_LETTER_TEMPLATE_VERSION_ID])
  templateVersionId!: typeof OLIVE_LETTER_TEMPLATE_VERSION_ID;
  @Text(24) title!: string;
  @ApiProperty({ type: OliveLetterContentDto })
  @IsDefined()
  @IsObject()
  @ValidateNested()
  @Type(() => OliveLetterContentDto)
  content!: OliveLetterContentDto;
}
