"use client";

import { useState } from "react";
import styles from "@entities/invitation/ui/green-garden/garden.module.css";

export function DemoReply() {
  const [submitted, setSubmitted] = useState(false);

  return (
    <form
      className={styles.reply}
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(true);
      }}
    >
      <fieldset>
        <legend>Сможете ли вы присутствовать на торжестве?</legend>
        {["Приду", "Приду с парой (+1)", "Не смогу прийти"].map((label) => (
          <label className={styles.option} key={label}>
            <input type="radio" name="attendance" value={label} required />
            <span>{label}</span>
          </label>
        ))}
      </fieldset>
      <label className={styles.field}>
        <span>Имя и фамилия</span>
        <input
          autoComplete="name"
          placeholder="Иван Иванов"
          required
          maxLength={150}
        />
        <small>
          Если вы будете с парой или семьёй, введите все имена и фамилии
        </small>
      </label>
      <label className={styles.field}>
        <span>Комментарий</span>
        <textarea placeholder="Пожелания, аллергии…" maxLength={500} />
      </label>
      <button type="submit">Отправить ответ</button>
      {submitted && <p role="status">Спасибо! В демо ответы не сохраняются.</p>}
    </form>
  );
}
