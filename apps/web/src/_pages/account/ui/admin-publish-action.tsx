"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  ApiRequestError,
  getProject,
  publishAdminProject,
  safePublicationUrl,
} from "@shared/api";
import { Alert, Anchor, Button, Stack, Text, TextInput } from "@shared/ui";
import { PublishedLink } from "@features/publish-request";
import { projectEditorHref } from "@shared/config/project-navigation";
import { PUBLICATION_SLUG } from "@shared/config/publication-host";

function publicationFieldLabel(path: string, ru: boolean) {
  const schedule = /^content\.schedule\.(\d+)\.(time|description)$/.exec(path);
  if (schedule) {
    const index = Number(schedule[1]) + 1;
    const time = schedule[2] === "time";
    return ru
      ? `Расписание, пункт ${index} — ${time ? "время" : "описание"}`
      : `Schedule, entry ${index} — ${time ? "time" : "description"}`;
  }
  switch (path) {
    case "title":
      return ru ? "Название проекта" : "Project title";
    case "content.firstName":
      return ru ? "Первое имя" : "First name";
    case "content.secondName":
      return ru ? "Второе имя" : "Second name";
    case "content.date":
      return ru ? "Дата" : "Date";
    case "content.heroMediaId":
    case "content.photo.mediaId":
      return ru ? "Выбранное фото" : "Selected photo";
  }
}

export function AdminPublishAction({
  projectId,
  canPublish,
  publicationUrl,
  refresh,
}: {
  projectId: string;
  canPublish: boolean;
  publicationUrl?: string | null;
  refresh: () => void;
}) {
  const t = useTranslations("AdminPublish");
  const ru = useLocale() === "ru";
  const [busy, setBusy] = useState(false);
  const [receiptUrl, setReceiptUrl] = useState<string>();
  const [error, setError] = useState<string>();
  const [invalidFields, setInvalidFields] = useState<string[]>([]);
  const [slug, setSlug] = useState("");
  const [slugError, setSlugError] = useState<string>();
  const candidate = publicationUrl ?? (canPublish ? receiptUrl : undefined);
  const url = safePublicationUrl(candidate) ? candidate : undefined;

  async function publish() {
    if (busy) return;
    if (!PUBLICATION_SLUG.test(slug)) {
      setSlugError(t("slugInvalid"));
      return;
    }
    setBusy(true);
    setError(undefined);
    setInvalidFields([]);
    try {
      const { revision } = await getProject(projectId);
      const receipt = await publishAdminProject(projectId, {
        expectedProjectRevision: revision,
        slug,
      });
      if (!safePublicationUrl(receipt.url)) {
        setError(t("invalidReceipt"));
      } else {
        setReceiptUrl(receipt.url);
      }
      refresh();
    } catch (failure) {
      const code =
        failure instanceof ApiRequestError ? failure.code : undefined;
      if (code === "SLUG_TAKEN") {
        setSlugError(t("slugTaken"));
        return;
      }
      if (
        failure instanceof ApiRequestError &&
        failure.fields.some(({ path }) => path === "slug")
      ) {
        setSlugError(t("slugInvalid"));
        return;
      }
      if (failure instanceof ApiRequestError && code === "VALIDATION_FAILED") {
        setInvalidFields([
          ...new Set(
            failure.fields.flatMap(({ path }) => {
              const label = publicationFieldLabel(path, ru);
              return label ? [label] : [];
            }),
          ),
        ]);
      }
      setError(
        t(
          code === "VALIDATION_FAILED"
            ? "invalidContent"
            : code === "PUBLICATION_LIMIT_REACHED"
              ? "quota"
              : code === "REVISION_CONFLICT"
                ? "stale"
                : code === "REQUEST_STATE_CONFLICT"
                  ? "activeRequest"
                  : "failed",
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  if (!canPublish && !url && !error) return null;

  return (
    <Stack gap="xs">
      {canPublish && !url && (
        <>
          <TextInput
            label={t("slug")}
            description={t("slugHint")}
          placeholder="green-garden"
            value={slug}
            error={slugError}
            maxLength={63}
            autoCapitalize="off"
            spellCheck={false}
            disabled={busy}
            onChange={(event) => {
              setSlug(event.currentTarget.value);
              setSlugError(undefined);
            }}
          />
          <Button
            variant="light"
            size="xs"
            loading={busy}
            onClick={() => void publish()}
          >
            {t("submit")}
          </Button>
        </>
      )}
      {error && (
        <Alert role="alert" color="red">
          {invalidFields.length === 0 ? (
            error
          ) : (
            <>
              <Text>
                {ru
                  ? "Для публикации проверьте"
                  : "Check these fields before publishing"}
              </Text>
              <ul>
                {invalidFields.map((label) => (
                  <li key={label}>{label}</li>
                ))}
              </ul>
              <Anchor href={projectEditorHref(projectId)}>
                {ru ? "Открыть редактор" : "Open editor"}
              </Anchor>
            </>
          )}
        </Alert>
      )}
      {url && <PublishedLink publicationUrl={url} />}
    </Stack>
  );
}
