import { Injectable } from "@nestjs/common";
import { DatabaseService } from "../../database/database.service";
import type { RsvpFormSchema } from "../../database/generated/client";
import { ApiError } from "../../http/api-error";
import { photoRenditionKey, PhotoStorage } from "../media/photo-storage";
import {
  TEMPLATE_VERSION_IDS,
  templatePhoto,
  templateValidators,
  withPublicPhoto,
} from "../templates/template-content";
import { publicWarmPortraitContent } from "../templates/warm-portrait/warm-portrait-template";
import { describeRsvpForm, supportsGuestRsvp } from "../rsvp/rsvp-form";
import {
  activePublicationBySlug,
  invitationUnavailable,
} from "./active-publication";
import type { GuestPublicationDto } from "./guest-publication.dto";

@Injectable()
export class GuestPublicationService {
  constructor(
    private readonly database: DatabaseService,
    private readonly storage: PhotoStorage,
  ) {}

  async get(slug: string): Promise<GuestPublicationDto> {
    const snapshot = await this.snapshot(slug);
    const cover = await this.findCover(
      snapshot.projectId,
      templatePhoto(snapshot.content).id,
    );
    const content = withPublicPhoto(snapshot.content, cover ? snapshot.id : null);
    return {
      templateVersionId: snapshot.templateVersionId,
      snapshotId: snapshot.id,
      content: "blocks" in content ? publicWarmPortraitContent(content) : content,
      cover: cover ? { width: cover.width, height: cover.height } : null,
      rsvp: supportsGuestRsvp(snapshot.templateVersionId, snapshot.content)
        ? describeRsvpForm(snapshot.id, snapshot.formSchema)
        : null,
    };
  }

  async cover(slug: string, snapshotId: string): Promise<Buffer> {
    const snapshot = await this.snapshot(slug);
    if (snapshot.id !== snapshotId.toLowerCase()) throw invitationUnavailable();
    const cover = await this.findCover(
      snapshot.projectId,
      templatePhoto(snapshot.content).id,
    );
    if (!cover) throw invitationUnavailable();
    return this.storage.readObject(
      photoRenditionKey(snapshot.projectId, cover.id, cover.token, "display"),
    );
  }

  private async snapshot(slug: string) {
    const [row] = await this.database.getClient().$queryRaw<
      {
        id: string;
        projectId: string;
        templateVersionId: string;
        content: unknown;
        formSchema: RsvpFormSchema;
      }[]
    >`
      SELECT s.id, project.id AS "projectId", project.template_version_id AS "templateVersionId",
        s.content, s.form_schema::text AS "formSchema"
      ${activePublicationBySlug(slug)}
    `;
    if (!row) throw invitationUnavailable();
    try {
      const version = TEMPLATE_VERSION_IDS.find(
        (candidate) => candidate === row.templateVersionId,
      );
      if (!version) throw new Error("Unknown template");
      return {
        id: row.id,
        projectId: row.projectId,
        templateVersionId: version,
        content: templateValidators(version).content(row.content),
        formSchema: row.formSchema,
      } as const;
    } catch {
      throw new ApiError(
        503,
        "SERVICE_UNAVAILABLE",
        "Не удалось прочитать приглашение",
      );
    }
  }

  private async findCover(projectId: string, photoId: string | null) {
    if (!photoId) return null;
    const photo = await this.database.getClient().projectPhoto.findFirst({
      where: { id: photoId, projectId, status: "READY" },
      select: {
        id: true,
        renditionToken: true,
        renderWidth: true,
        renderHeight: true,
      },
    });
    if (!photo?.renditionToken || !photo.renderWidth || !photo.renderHeight)
      return null;
    return {
      id: photo.id,
      token: photo.renditionToken,
      width: photo.renderWidth,
      height: photo.renderHeight,
    };
  }
}
