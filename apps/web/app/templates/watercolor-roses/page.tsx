import type { Metadata } from "next";
import Link from "next/link";
import { WatercolorRosesInvitation } from "@entities/invitation/ui/watercolor-roses/invitation";
import { demoContent } from "@pages/watercolor-roses/demo-content";
import { RomanticDemoReply } from "@pages/romantic/demo-reply";
import { newProjectHref } from "@shared/config/project-navigation";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Акварельные розы — свадебное приглашение",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <main>
      <WatercolorRosesInvitation
        content={demoContent}
        reply={<RomanticDemoReply />}
      />
      <div className={styles.actions}>
        <Link href={newProjectHref("watercolor-roses-v1")}>Выбрать шаблон</Link>
      </div>
    </main>
  );
}
