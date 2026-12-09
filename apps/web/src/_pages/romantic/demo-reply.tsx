"use client";

import { useState } from "react";

export function RomanticDemoReply() {
  const [submitted, setSubmitted] = useState(false);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(true);
      }}
    >
      <label>
        Имя и фамилия
        <input autoComplete="name" name="name" required maxLength={80} />
      </label>
      <fieldset>
        <legend>Сможете ли вы прийти?</legend>
        <label>
          <input type="radio" name="attendance" value="yes" required />С
          радостью приду
        </label>
        <label>
          <input type="radio" name="attendance" value="no" />
          Не смогу прийти
        </label>
      </fieldset>
      <button type="submit">Отправить ответ</button>
      {submitted && <p role="status">Спасибо! В демо ответы не сохраняются.</p>}
    </form>
  );
}
