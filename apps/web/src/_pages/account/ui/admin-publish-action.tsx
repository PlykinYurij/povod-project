"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  ApiRequestError,
  getProject,
  publishAdminProject,
  safePublicationUrl,
} from "@shared/api";
import { Alert, Anchor, Button, Stack, Text } from "@shared/ui";

function openUrl(value: string) {
  const url = new URL(value);
  if (
    process.env.NODE_ENV !== "production" &&
    typeof window !== "undefined" &&
    ["127.0.0.1", "localhost"].includes(window.location.hostname) &&
    url.hostname.endsWith(".invite.localhost")
  ) {
    url.protocol = "http:";
    url.port = window.location.port;
  }
  return url.href;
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
  const [busy, setBusy] = useState(false);
  const [receiptUrl, setReceiptUrl] = useState<string>();
  const [error, setError] = useState<string>();
  const candidate = publicationUrl ?? (canPublish ? receiptUrl : undefined);
  const url = safePublicationUrl(candidate) ? openUrl(candidate) : undefined;

  async function publish() {
    if (busy) return;
    setBusy(true);
    setError(undefined);
    try {
      const { revision } = await getProject(projectId);
      const receipt = await publishAdminProject(projectId, {
        expectedProjectRevision: revision,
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
        <Button
          variant="light"
          size="xs"
          loading={busy}
          onClick={() => void publish()}
        >
          {t("submit")}
        </Button>
      )}
      {error && (
        <Alert role="alert" color="red">
          {error}
        </Alert>
      )}
      {url && (
        <Stack role="status" gap="xs">
          <Text>{t("published")}</Text>
          <Anchor href={url} target="_blank" rel="noopener noreferrer">
            {t("open")}
          </Anchor>
        </Stack>
      )}
    </Stack>
  );
}
