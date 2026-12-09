import type { ReactNode } from "react";
import type { GreenGardenContentDto } from "@shared/api";
import styles from "./garden.module.css";

const labels = {
  ru: {
    invitation: "Приглашение на свадьбу",
    and: "и",
    next: "Далее",
    schedule: "Ждём вас",
    at: "В",
    dress: "Дресс-код",
    palette: "Палитра дресс-кода",
    gifts: "Подарки",
    reply: "Пожалуйста, подтвердите своё присутствие",
  },
  en: {
    invitation: "Wedding invitation",
    and: "and",
    next: "Next",
    schedule: "Join us",
    at: "At",
    dress: "Dress code",
    palette: "Dress code palette",
    gifts: "Gifts",
    reply: "Please confirm your attendance",
  },
};

function Divider() {
  return (
    <div className={styles.divider} aria-hidden="true">
      ☙
    </div>
  );
}

export function GreenGardenInvitation({
  content,
  photoUrl,
  rsvp,
  idPrefix = "green-garden",
}: {
  content: GreenGardenContentDto;
  photoUrl?: string;
  rsvp?: ReactNode;
  idPrefix?: string;
}) {
  const {
    firstName,
    secondName,
    locale,
    greeting,
    message,
    date,
    dressText,
    palette,
    gifts,
    photo,
  } = content;
  const t = labels[locale];
  const schedule = content.schedule.filter(
    ({ time, description }) => time || description,
  );
  const eventDate = new Date(date);
  return (
    <article className={styles.garden} lang={locale}>
      <header className={styles.hero}>
        <p className={styles.label}>{t.invitation}</p>
        <h1 className={styles.names}>
          <span>{firstName}</span> {firstName && secondName && <em>{t.and}</em>}{" "}
          <span>{secondName}</span>
        </h1>
        {(greeting || message || date) && <Divider />}
        <div className={styles.intro}>
          {greeting && <p>{greeting}</p>}
          {message && <p>{message}</p>}
        </div>
        {Number.isFinite(eventDate.getTime()) && (
          <time dateTime={date} className={styles.date}>
            {new Intl.DateTimeFormat(locale, {
              dateStyle: "long",
              timeZone: "UTC",
            })
              .format(eventDate)
              .replace(/ г\.$/, " года")}
          </time>
        )}
        {schedule.length > 0 && (
          <a
            className={styles.down}
            href={`#${idPrefix}-schedule`}
            aria-label={t.next}
          >
            ⌄
          </a>
        )}
      </header>
      {schedule?.length ? (
        <section className={styles.section} id={`${idPrefix}-schedule`}>
          <h2 className={styles.script}>{t.schedule}</h2>
          <div className={styles.cards}>
            {schedule.map(({ time, description }, index) => (
              <article className={styles.card} key={index}>
                {time && (
                  <h3>
                    {t.at} <time>{time}</time>
                  </h3>
                )}
                <p>{description}</p>
              </article>
            ))}
          </div>
        </section>
      ) : null}
      {(dressText || palette.length > 0) && (
        <section className={styles.section}>
          <h2 className={styles.label}>{t.dress}</h2>
          {dressText && <p>{dressText}</p>}
          {palette.length > 0 && (
            <ul className={styles.palette} aria-label={t.palette}>
              {palette.map((color, index) => (
                <li
                  key={index}
                  style={{ backgroundColor: color }}
                  aria-label={color}
                />
              ))}
            </ul>
          )}
        </section>
      )}
      {gifts && (
        <section className={styles.gifts} aria-label={t.gifts}>
          <Divider />
          <p>{gifts}</p>
        </section>
      )}
      {rsvp && (
        <section className={styles.section}>
          <h2 className={styles.script}>{t.reply}</h2>
          {rsvp}
        </section>
      )}
      {photoUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className={styles.photo}
          src={photoUrl}
          alt={photo.alt}
          loading="lazy"
        />
      )}
    </article>
  );
}
