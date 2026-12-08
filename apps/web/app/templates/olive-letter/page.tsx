import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { OliveLetterPage } from "@pages/olive-letter";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function Page() {
  return (
    <OliveLetterPage locale={(await getLocale()) === "en" ? "en" : "ru"} />
  );
}
