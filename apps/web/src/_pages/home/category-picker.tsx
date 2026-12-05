"use client";

import { useId, useState } from "react";
import type { TemplateCategoryDto, TemplateSummaryDto } from "@shared/api";
import { TemplateShowcase } from "./template-showcase";
import styles from "./landing-categories.module.css";

export function CategoryPicker({
  categories,
  label,
  templates,
  labels,
}: {
  categories: readonly TemplateCategoryDto[];
  label: string;
  templates: readonly TemplateSummaryDto[];
  labels: { view: string; order: string; empty: string };
}) {
  const id = useId();
  const [selectedId, setSelectedId] = useState(categories[0]?.id ?? "");
  const category =
    categories.find(({ id }) => id === selectedId) ?? categories[0];
  const value = category?.id ?? "";

  return (
    <div className={styles.picker}>
      <fieldset className={styles.pills}>
        <legend className={styles.visuallyHidden}>{label}</legend>
        {categories.map(({ id: categoryId, title }) => (
          <label className={styles.pill} key={categoryId}>
            <input
              className={styles.visuallyHidden}
              type="radio"
              name={id}
              value={categoryId}
              checked={value === categoryId}
              onChange={() => setSelectedId(categoryId)}
            />
            <span>{title}</span>
          </label>
        ))}
      </fieldset>
      <div className={styles.mobile}>
        <label className={styles.visuallyHidden} htmlFor={id}>
          {label}
        </label>
        <select
          id={id}
          className={styles.select}
          value={value}
          onChange={(event) => setSelectedId(event.target.value)}
        >
          {categories.map(({ id, title }) => (
            <option value={id} key={id}>
              {title}
            </option>
          ))}
        </select>
      </div>
      <TemplateShowcase
        templates={templates.filter(
          (template) => template.categoryId === value,
        )}
        labels={labels}
      />
    </div>
  );
}
