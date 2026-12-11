import type { Prisma, RsvpFormSchema } from "../../database/generated/client";
import {
  activePublicationBySlug,
  invitationUnavailable,
} from "../publication/active-publication";
import { supportsGuestRsvp } from "./rsvp-form";

export async function readActiveRsvpForm(
  tx: Prisma.TransactionClient,
  slug: string,
) {
  const [form] = await tx.$queryRaw<
    {
      publicationId: string;
      formVersionId: string;
      formSchema: RsvpFormSchema;
      templateVersionId: string;
      content: unknown;
    }[]
  >`
    SELECT p.id AS "publicationId", s.id AS "formVersionId", s.form_schema::text AS "formSchema",
      project.template_version_id AS "templateVersionId", s.content
    ${activePublicationBySlug(slug)}
  `;
  if (!form || !supportsGuestRsvp(form.templateVersionId, form.content)) throw invitationUnavailable();
  return form;
}

export async function lockPublishedProject(
  tx: Prisma.TransactionClient,
  slug: string,
) {
  // The publication writer must take the same project lock before changing visibility or snapshot.
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT project.id FROM projects project
    JOIN publications p ON p.project_id = project.id
    WHERE p.slug = ${slug} FOR UPDATE OF project
  `;
  if (rows.length === 0) throw invitationUnavailable();
}
