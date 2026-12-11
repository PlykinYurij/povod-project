import type { Metadata } from "next";
import Link from "next/link";
import { WarmPortraitInvitation } from "@entities/invitation/ui/warm-portrait/invitation";
import { demoContent } from "@pages/warm-portrait/demo-content";
import { RomanticDemoReply } from "@pages/romantic/demo-reply";
import { newProjectHref } from "@shared/config/project-navigation";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Тёплый кадр — свадебное приглашение",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <main>
      <WarmPortraitInvitation
        content={demoContent}
        photoUrl="/templates/warm-portrait/portrait.webp"
        reply={<RomanticDemoReply />}
      />
      <div className={styles.actions}>
        <Link href={newProjectHref("warm-portrait-v1")}>Выбрать шаблон</Link>
      </div>
    </main>
  );
}
