import { getTranslations } from "next-intl/server";
import styles from "./landing-faq.module.css";

const questionIds = [
  "payment",
  "delivery",
  "rsvp",
  "included",
  "extras",
  "duration",
  "switchTemplate",
  "named",
  "materials",
] as const;

export async function LandingFaq() {
  const t = await getTranslations("Home.faqContent");

  return (
    <section id="faq" aria-labelledby="faq-title" className={styles.section}>
      <h2 id="faq-title" className={styles.title}>
        {t("heading")}
      </h2>
      <div className={styles.questions}>
        {questionIds.map((id) => (
          <details key={id} className={styles.item}>
            <summary className={styles.question}>
              {t(`items.${id}.question`)}
              <span aria-hidden="true" className={styles.icon} />
            </summary>
            <div className={styles.answer}>
              {id === "included" || id === "extras" ? (
                <ul>
                  {(t.raw(`items.${id}.list`) as string[]).map((text) => (
                    <li key={text}>{text}</li>
                  ))}
                </ul>
              ) : (
                <p>{t(`items.${id}.answer`)}</p>
              )}
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
