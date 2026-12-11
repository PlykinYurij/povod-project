import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { loadCatalog } from "@entities/template/server";
import { parseLocale } from "@shared/config/locale";
import { CategoryPicker } from "./category-picker";
import { SectionHeading } from "./section-heading";
import styles from "./landing-categories.module.css";

async function CategoryOptions() {
  const locale = parseLocale(await getLocale());
  const t = await getTranslations("Home.categories");
  const catalog = await getTranslations("TemplateCatalog");
  const state = await loadCatalog(locale);

  if (state.kind === "unavailable" || state.categories.length === 0) {
    return (
      <>
        <p className={styles.status}>
          {state.kind === "unavailable" ? t("unavailable") : t("empty")}
        </p>
        <Link className={styles.action} href="/templates">
          {t("browse")}
        </Link>
      </>
    );
  }

  return (
    <CategoryPicker
      categories={state.categories}
      label={t("label")}
      templates={state.items}
      labels={{
        view: t("view"),
        order: t("order"),
        empty: t("emptyCategory"),
        watercolorRoses: catalog("watercolorRosesDescription"),
        warmPortrait: catalog("warmPortraitDescription"),
        romantic: catalog("romanticDescription"),
      }}
    />
  );
}

export async function LandingCategories() {
  const t = await getTranslations("Home.categories");
  return (
    <section
      id="categories"
      className={styles.section}
      aria-labelledby="landing-categories-title"
    >
      <SectionHeading id="landing-categories-title">
        {t("title")}
      </SectionHeading>
      <Suspense
        fallback={
          <p className={styles.status} role="status">
            {t("loading")}
          </p>
        }
      >
        <CategoryOptions />
      </Suspense>
    </section>
  );
}
