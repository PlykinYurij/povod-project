"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { UnpublishProjectAction } from "@features/unpublish-project";
import { ResumeProjectAction } from "@features/resume-project";
import { useGetAdminAccess, useGetProjects } from "@shared/api";
import { Alert, Anchor, Button, Group, Stack, Text, Title } from "@shared/ui";
import {
  projectEditorHref,
  projectPreviewHref,
  projectResponsesHref,
} from "@shared/config/project-navigation";
import styles from "../account.module.css";
import { AdminPublishAction } from "./admin-publish-action";

export function AccountProjects() {
  const t = useTranslations("Projects");
  const account = useTranslations("Account");
  const responses = useTranslations("RsvpDashboard");
  const adminAccess = useGetAdminAccess({ query: { retry: false } });
  const isAdmin = adminAccess.isSuccess && adminAccess.data.role === "ADMIN";
  const projects = useGetProjects();

  return (
    <Stack
      component="section"
      className={styles.empty}
      aria-labelledby="projects-title"
    >
      <Title id="projects-title" order={2}>
        {t("list")}
      </Title>
      {projects.isPending && <Text role="status">{t("loading")}</Text>}
      {projects.isError && (
        <Alert color="red" role="alert">
          <Stack align="start">
            <Text>{t("listError")}</Text>
            <Button variant="default" onClick={() => void projects.refetch()}>
              {t("retry")}
            </Button>
          </Stack>
        </Alert>
      )}
      {projects.isSuccess &&
        (projects.data.items.length === 0 ? (
          <Text>{account("empty")}</Text>
        ) : (
          <Stack component="ul" className={styles.projectList}>
            {projects.data.items.map((project) => (
              <li key={project.id}>
                <Text fw={600}>{project.title}</Text>
                {project.firstPublishedAt === null && (
                  <Text size="sm">{t("draft")}</Text>
                )}
                <Group>
                  {project.canEditDraft && (
                    <Anchor
                      component={Link}
                      href={projectEditorHref(project.id)}
                    >
                      {t("edit")}
                    </Anchor>
                  )}
                  <Anchor
                    component={Link}
                    href={projectPreviewHref(project.id)}
                  >
                    {t("preview")}
                  </Anchor>
                  <AdminPublishAction
                    projectId={project.id}
                    publicationUrl={project.publicationUrl}
                    canPublish={
                      isAdmin &&
                      project.canEditDraft &&
                      project.firstPublishedAt === null
                    }
                    refresh={() => void projects.refetch()}
                  />
                  {isAdmin && project.publicationControl && (
                    <UnpublishProjectAction
                      projectId={project.id}
                      projectRevision={
                        project.publicationControl.projectRevision
                      }
                      publicationVersion={
                        project.publicationControl.publicationVersion
                      }
                      refresh={() => projects.refetch({ throwOnError: true })}
                    />
                  )}
                  {isAdmin && project.publicationResumeControl && (
                    <ResumeProjectAction
                      key={`${project.publicationResumeControl.projectRevision}:${project.publicationResumeControl.publicationVersion}`}
                      projectId={project.id}
                      projectRevision={
                        project.publicationResumeControl.projectRevision
                      }
                      publicationVersion={
                        project.publicationResumeControl.publicationVersion
                      }
                      refresh={() => projects.refetch({ throwOnError: true })}
                    />
                  )}
                  {project.firstPublishedAt !== null && (
                    <Anchor
                      component={Link}
                      href={projectResponsesHref(project.id)}
                    >
                      {responses("heading")}
                    </Anchor>
                  )}
                </Group>
              </li>
            ))}
          </Stack>
        ))}
      <Button
        component={Link}
        href="/templates"
        variant="light"
        w="fit-content"
      >
        {t("catalog")}
      </Button>
    </Stack>
  );
}
