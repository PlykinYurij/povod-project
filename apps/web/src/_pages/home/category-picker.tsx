"use client";

import Link from "next/link";
import { useId, useState } from "react";
import type { TemplateCategoryDto } from "@shared/api";
import styles from "./landing-categories.module.css";

export function CategoryPicker({
  categories,
  label,
  action,
}: {
  categories: readonly TemplateCategoryDto[];
  label: string;
  action: string;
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
      <Link
        className={styles.action}
        href={
          category
            ? `/templates?${new URLSearchParams({ category: value })}`
            : "/templates"
        }
      >
        {action}
      </Link>
    </div>
  );
}
