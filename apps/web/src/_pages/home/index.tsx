import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ACCOUNT_ROUTE } from "@shared/config/auth-navigation";
import styles from "./home.module.css";

export async function HomePage() {
  const t = await getTranslations("Home");

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link href="/" className={styles.wordmark}>
            {t("brand")}
          </Link>
          <nav aria-label={t("navigation")} className={styles.navigation}>
            <Link href="/templates">{t("templates")}</Link>
            <span className={styles.upcoming}>{t("howToOrder")}</span>
            <span className={styles.upcoming}>{t("faq")}</span>
          </nav>
          <div className={styles.headerActions}>
            <Link href={ACCOUNT_ROUTE}>{t("account")}</Link>
            <Link href="/request-help" className={styles.consultation}>
              {t("consultation")}
            </Link>
          </div>
        </div>
      </header>

      <main className={styles.hero}>
        <div className={styles.copy}>
          <h1 className={styles.title}>
            {t("title")}
            <span>{t("titleDetail")}</span>
          </h1>
          <p className={styles.description}>{t("description")}</p>
          <Link href="/templates" className={styles.primary}>
            {t("action")} <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div className={styles.artwork}>
          <Image
            src="/landing/hero.webp"
            alt={t("imageAlt")}
            fill
            preload
            sizes="(max-width: 46rem) 90vw, (max-width: 81rem) 40vw, 32rem"
            className={styles.image}
          />
        </div>
      </main>
    </div>
  );
}
