import Image from "next/image";
import Link from "next/link";
import type { TemplateSummaryDto } from "@shared/api";
import styles from "./landing-categories.module.css";

export function TemplateShowcase({
  templates,
  labels,
}: {
  templates: readonly TemplateSummaryDto[];
  labels: { view: string; order: string; empty: string };
}) {
  if (templates.length === 0) {
    return (
      <p className={styles.status} role="status">
        {labels.empty}
      </p>
    );
  }

  return (
    <ul className={styles.showcase}>
      {templates.map((template) => (
        <li key={template.templateVersionId} className={styles.card}>
          <div className={styles.phone}>
            <Image
              src={template.previewImagePath}
              alt=""
              fill
              sizes="(max-width: 46rem) 45vw, 180px"
              className={styles.screen}
            />
          </div>
          <h3 className={styles.cardTitle}>
            <Link href={template.demoPath}>{template.title}</Link>
          </h3>
          <div className={styles.cardActions}>
            <Link
              aria-label={`${labels.view}: ${template.title}`}
              href={template.demoPath}
            >
              {labels.view}
            </Link>
            <Link
              aria-label={`${labels.order}: ${template.title}`}
              href="/request-help"
            >
              {labels.order}
            </Link>
          </div>
        </li>
      ))}
    </ul>
  );
}
