import type { Project } from "../../database/generated/client";
import { ApiError } from "../../http/api-error";
import {
  canEditProject,
  publicationStatus,
  type PublicationLifecycle,
} from "../publication/publication-lifecycle";
import { publicationUrl } from "../publication/publication-address";
import { templateValidators } from "../templates/template-content";
import { ProjectDto, ProjectSummaryDto } from "./project.dto";

export type ProjectWithPublication = Project & {
  publication?: (PublicationLifecycle & { slug?: string }) | null;
};

export function projectSummary(
  project: ProjectWithPublication,
  adminOwner = false,
): ProjectSummaryDto {
  const now = new Date();
  const url = visiblePublicationUrl(project.publication, now);
  const publication = project.publication;
  const status = publication && publicationStatus(publication, now);
  const control =
    adminOwner && publication && publication.version < 2_147_483_647
      ? {
          projectRevision: project.revision,
          publicationVersion: publication.version,
        }
      : undefined;
  return {
    id: project.id,
    templateVersionId: project.templateVersionId,
    title: project.title,
    revision: project.revision,
    firstPublishedAt: project.firstPublishedAt?.toISOString() ?? null,
    createdAt: project.createdAt.toISOString(),
    updatedAt: project.updatedAt.toISOString(),
    canEditDraft: canEditProject(project, now),
    ...(url ? { publicationUrl: url } : {}),
    ...(control && status === "PUBLISHED"
      ? { publicationControl: control }
      : {}),
    ...(control && (status === "PAUSED" || status === "UNPUBLISHED")
      ? { publicationResumeControl: control }
      : {}),
  };
}

function visiblePublicationUrl(
  publication: ProjectWithPublication["publication"],
  now: Date,
) {
  if (!publication?.slug || publicationStatus(publication, now) !== "PUBLISHED")
    return undefined;
  try {
    return publicationUrl(publication.slug);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return undefined;
  }
}

export function projectResponse(project: ProjectWithPublication): ProjectDto {
  try {
    const draft = templateValidators(project.templateVersionId).draft({
      templateVersionId: project.templateVersionId,
      title: project.title,
      content: project.content,
    });
    return { ...projectSummary(project), content: draft.content };
  } catch {
    // Corrupt persisted data is a service failure, not a validation error caused by this GET.
    throw new ApiError(
      503,
      "SERVICE_UNAVAILABLE",
      "Не удалось прочитать проект",
    );
  }
}
