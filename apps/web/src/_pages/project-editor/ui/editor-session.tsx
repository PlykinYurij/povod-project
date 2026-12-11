"use client";

import { useTranslations } from "next-intl";
import {
  SessionFailure,
  SessionLoading,
  usePrivateSession,
} from "@entities/identity";
import { Alert, Text } from "@shared/ui";
import { ApiRequestError, useGetProject } from "@shared/api";
import {
  ConfettiEditor,
  AnniversaryEditor,
  GardenEditor,
  GreenGardenEditor,
  RomanticEditor,
  WatercolorRosesEditor,
  WarmPortraitEditor,
  OliveLetterEditor,
  TogetherEditor,
} from "@features/edit-garden-draft";

export function EditorSession({ projectId }: { projectId: string }) {
  const t = useTranslations("Account");
  const { session, unauthorized } = usePrivateSession({ checkOnFocus: false });
  if (unauthorized) return <Text role="status">{t("expired")}</Text>;
  if (session.isPending) return <SessionLoading />;
  if (!session.data)
    return <SessionFailure retry={() => void session.refetch()} />;
  return <EditorContent key={session.data.user.id} projectId={projectId} />;
}

function EditorContent({ projectId }: { projectId: string }) {
  const t = useTranslations("DraftEditor");
  const project = useGetProject(projectId, {
    query: {
      retry: false,
      refetchOnMount: "always",
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    },
  });
  if (
    project.isPending ||
    (project.isFetching && !project.isFetchedAfterMount)
  ) {
    return <SessionLoading />;
  }
  if (
    project.error instanceof ApiRequestError &&
    project.error.status === 404
  ) {
    return (
      <Alert role="alert" color="red">
        {t("missing")}
      </Alert>
    );
  }
  if (!project.data || project.isError) {
    return <SessionFailure retry={() => void project.refetch()} />;
  }
  if (!project.data.canEditDraft) return <Alert>{t("locked")}</Alert>;
  if (
    project.data.templateVersionId === "warm-portrait-v1" &&
    "paletteWomen" in project.data.content
  )
    return (
      <WarmPortraitEditor
        project={project.data}
        photoSource={{ kind: "owner", id: projectId }}
      />
    );
  if (
    project.data.templateVersionId === "watercolor-roses-v1" &&
    "venueAddress" in project.data.content &&
    !("paletteWomen" in project.data.content)
  )
    return <WatercolorRosesEditor project={project.data} />;
  if (
    project.data.templateVersionId === "romantic-v1" &&
    "ceremony" in project.data.content
  )
    return <RomanticEditor project={project.data} />;
  if (
    project.data.templateVersionId === "green-garden-v1" &&
    "schedule" in project.data.content &&
    !("ceremony" in project.data.content) &&
    !("venueAddress" in project.data.content)
  )
    return (
      <GreenGardenEditor
        project={project.data}
        photoSource={{ kind: "owner", id: projectId }}
      />
    );
  if (
    project.data.templateVersionId === "olive-letter-v1" &&
    "letter_1" in project.data.content
  )
    return (
      <OliveLetterEditor
        project={project.data}
        photoSource={{ kind: "owner", id: projectId }}
      />
    );
  if (
    project.data.templateVersionId === "birthday-anniversary-v1" &&
    "celebrant" in project.data.content
  )
    return (
      <AnniversaryEditor
        project={project.data}
        photoSource={{ kind: "owner", id: projectId }}
      />
    );
  if (
    project.data.templateVersionId === "birthday-confetti-v1" &&
    "celebrantName" in project.data.content
  )
    return (
      <ConfettiEditor
        project={project.data}
        photoSource={{ kind: "owner", id: projectId }}
      />
    );
  if (
    project.data.templateVersionId === "wedding-together-v1" &&
    "photo" in project.data.content
  )
    return (
      <TogetherEditor
        project={project.data}
        photoSource={{ kind: "owner", id: projectId }}
      />
    );
  if (
    project.data.templateVersionId !== "wedding-garden-v1" ||
    !("program" in project.data.content)
  )
    return <Alert>{t("unsupported")}</Alert>;
  return (
    <GardenEditor
      project={project.data}
      photoSource={{ kind: "owner", id: projectId }}
    />
  );
}
