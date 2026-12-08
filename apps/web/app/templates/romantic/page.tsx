import type { Metadata } from "next";
import Link from "next/link";
import { RomanticInvitation } from "@entities/invitation/ui/romantic/invitation";
import { demoContent } from "@pages/romantic/demo-content";
import { RomanticDemoReply } from "@pages/romantic/demo-reply";
import { newProjectHref } from "@shared/config/project-navigation";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Романтика — свадебное приглашение",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <main>
      <RomanticInvitation content={demoContent} reply={<RomanticDemoReply />} />
      <div className={styles.actions}>
        <Link href={newProjectHref("romantic-v1")}>Выбрать шаблон</Link>
      </div>
    </main>
  );
}
