import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import styles from "./home.module.css";

export async function HomePage() {
  const t = await getTranslations("Home");

  const navigationLinks = (
    <>
      <Link href="/templates">{t("templates")}</Link>
      <span className={styles.upcoming}>{t("howToOrder")}</span>
      <span className={styles.upcoming}>{t("faq")}</span>
    </>
  );

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link href="/" className={styles.wordmark}>
            <Image
              src="/landing/logo.svg"
              alt={t("brand")}
              width={104}
              height={32}
              unoptimized
            />
          </Link>
          <nav aria-label={t("navigation")} className={styles.navigation}>
            {navigationLinks}
          </nav>
          <div className={styles.headerActions}>
            <Link href="/request-help" className={styles.consultation}>
              {t("consultation")}
            </Link>
            <details className={styles.mobileMenu}>
              <summary aria-label={t("navigation")}>
                <span aria-hidden="true" className={styles.menuIcon} />
              </summary>
              <nav
                aria-label={t("navigation")}
                className={styles.mobileNavigation}
              >
                {navigationLinks}
              </nav>
            </details>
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
            src="/landing/hero-cutout.webp"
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
