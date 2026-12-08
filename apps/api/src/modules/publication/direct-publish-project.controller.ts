import {
  Body,
  Controller,
  Header,
  HttpCode,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import {
  ApiCookieAuth,
  ApiHeader,
  ApiOperation,
  ApiProperty,
  ApiPropertyOptional,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { IsInt, Matches, Max, Min, ValidateIf } from "class-validator";
import { ApiErrorDto } from "../../http/api-error";
import { JsonOriginGuard } from "../../http/json-origin.guard";
import { rejectUnknownQuery } from "../../http/request-contract";
import { AdminGuard } from "../administration/admin.guard";
import { CsrfGuard } from "../identity/csrf.guard";
import {
  AuthenticatedRequest,
  requireActor,
  SessionGuard,
} from "../identity/session.guard";
import { ProjectIdDto } from "../projects/project.dto";
import { PublishRequestService } from "./publish-request.service";
import { PUBLICATION_SLUG } from "./publication-address";

class DirectPublishProjectDto {
  @ApiPropertyOptional({
    type: String,
    minLength: 3,
    maxLength: 63,
    pattern: PUBLICATION_SLUG.source,
  })
  @ValidateIf((_input, value) => value !== undefined)
  @Matches(PUBLICATION_SLUG)
  slug?: string;

  @ApiProperty({ minimum: 1, maximum: 2147483647 })
  @IsInt()
  @Min(1)
  @Max(2147483647)
  expectedProjectRevision!: number;
}

class DirectPublicationDto {
  @ApiProperty()
  url!: string;
}

@ApiTags("administration")
@ApiCookieAuth("session")
@UseGuards(SessionGuard, AdminGuard, JsonOriginGuard, CsrfGuard)
@Controller("api/v1/admin/projects/:id/publish")
export class DirectPublishProjectController {
  constructor(private readonly service: PublishRequestService) {}

  @Post()
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ operationId: "publishAdminProject" })
  @ApiHeader({ name: "X-CSRF-Token", required: true })
  @ApiResponse({ status: 200, type: DirectPublicationDto })
  @ApiResponse({ status: 401, type: ApiErrorDto })
  @ApiResponse({ status: 403, type: ApiErrorDto })
  @ApiResponse({ status: 404, type: ApiErrorDto })
  @ApiResponse({ status: 409, type: ApiErrorDto })
  @ApiResponse({ status: 422, type: ApiErrorDto })
  @ApiResponse({ status: 503, type: ApiErrorDto })
  publish(
    @Req() request: AuthenticatedRequest,
    @Param() { id }: ProjectIdDto,
    @Body() input: DirectPublishProjectDto,
    @Query() query: Record<string, unknown>,
  ): Promise<DirectPublicationDto> {
    rejectUnknownQuery(query);
    return this.service.publishOwnDraft(
      requireActor(request).id,
      id,
      input.expectedProjectRevision,
      input.slug,
    );
  }
}
