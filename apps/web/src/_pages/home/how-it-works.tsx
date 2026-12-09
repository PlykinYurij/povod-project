import { getTranslations } from "next-intl/server";
import { SectionHeading } from "./section-heading";
import styles from "./how-it-works.module.css";

const steps = [
  { id: "create", icon: "M4 20h5l11-11-5-5L4 15v5Zm8-13 5 5" },
  { id: "share", icon: "m3 10 18-7-7 18-3-8-8-3Zm8 3L21 3" },
  { id: "respond", icon: "M4 5h16v12H9l-5 4V5Zm4 5 3 3 5-5" },
  {
    id: "manage",
    icon: "M4 20v-2a4 4 0 0 1 4-4h3a4 4 0 0 1 4 4v2m3-6a4 4 0 0 1 3 4v2M13 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Zm3-3a3 3 0 1 1 0 6",
  },
] as const;

export async function HowItWorks() {
  const t = await getTranslations("Home.howItWorks");

  return (
    <section
      id="how-it-works"
      className={styles.section}
      aria-labelledby="how-it-works-title"
    >
      <SectionHeading id="how-it-works-title">{t("title")}</SectionHeading>
      <ol className={styles.steps} role="list">
        {steps.map(({ id, icon }, index) => (
          <li key={id} className={styles.step}>
            <svg
              className={styles.icon}
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.55"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d={icon} />
            </svg>
            <div className={styles.copy}>
              <span aria-hidden="true" className={styles.number}>
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3>{t(`steps.${id}.title`)}</h3>
              <p>{t(`steps.${id}.description`)}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
