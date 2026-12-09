"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { safePublicationUrl } from "@shared/api";
import { Button, Group, Stack, Text, TextInput } from "@shared/ui";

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

export function PublishedLink({ publicationUrl }: { publicationUrl: string }) {
  const t = useTranslations("AdminPublish");
  const [copy, setCopy] = useState<"idle" | "copied" | "manual">("idle");
  if (!safePublicationUrl(publicationUrl)) {
    return <Text role="alert">{t("invalidReceipt")}</Text>;
  }
  const url = openUrl(publicationUrl);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopy("copied");
    } catch {
      setCopy("manual");
    }
  }

  return (
    <Stack align="start">
      <Text fw={600}>{t("published")}</Text>
      <TextInput
        label={t("linkLabel")}
        value={url}
        readOnly
        onFocus={(event) => event.currentTarget.select()}
        w="100%"
      />
      <Group>
        <Button variant="default" onClick={() => void copyLink()}>
          {t("copy")}
        </Button>
        <Button
          component="a"
          href={url}
          target="_blank"
          rel="noopener noreferrer"
        >
          {t("open")}
        </Button>
      </Group>
      {copy !== "idle" && <Text role="status">{t(copy)}</Text>}
    </Stack>
  );
}
