import type { ReactNode } from "react";
import type { WatercolorRosesContentDto } from "@shared/api";
import styles from "./invitation.module.css";

const copy = {
  ru: { cover: "Свадебное приглашение", welcome: "Приглашение", confirm: "Подтвердить присутствие", dress: "Дресс-код", schedule: "План дня", venue: "Место проведения", reply: "Анкета гостя" },
  en: { cover: "Wedding invitation", welcome: "Invitation", confirm: "Confirm your attendance", dress: "Dress code", schedule: "Order of the day", venue: "Venue", reply: "Guest RSVP" },
};

function Flowers({ className }: { className: string }) {
  return <div className={className} aria-hidden="true" />;
}

function StageIcon({ index }: { index: number }) {
  const paths = [
    "M5 5h14l-7 9L5 5Zm7 9v6m-4 0h8M9 10h6m-1-5 3-3",
    "M8 5h8l2 3-2 3H8L6 8l2-3Zm3 0-1 3 2 3 2-3-1-3M12 11a5 5 0 1 1 0 10 5 5 0 0 1 0-10ZM12 1v2M5 2l2 2m12-2-2 2",
    "M4 3h6l1 5a4 4 0 0 1-8 0l1-5Zm3 9v8m-3 0h6M14 4h6l1 5a4 4 0 0 1-8 0l1-5Zm3 9v7m-3 0h6M4 7h6m4 1h6",
  ];
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[Math.min(index, paths.length - 1)]} />
    </svg>
  );
}

export function WatercolorRosesInvitation({ content, reply }: {
  content: WatercolorRosesContentDto;
  reply?: ReactNode;
}) {
  const { locale, firstName, secondName, date, greeting, message, dressCode,
    palette, schedule, venueName, venueAddress, venueNote } = content;
  const labels = copy[locale];
  const dateParts = date ? new Intl.DateTimeFormat(locale === "ru" ? "ru-RU" : "en-GB", {
    weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  }).formatToParts(new Date(date)) : [];
  const datePart = (type: Intl.DateTimeFormatPartTypes) => dateParts.find((part) => part.type === type)?.value;
  const program = schedule.filter(({ time, description }) => time || description);
  return (
    <article className={styles.page} lang={locale}>
      <header className={styles.cover}>
        <div className={styles.frame} aria-hidden="true"><span /><span /></div>
        <Flowers className={styles.coverTop} />
        <Flowers className={styles.coverBottom} />
        <div className={styles.coverCopy}>
          <h1 className={styles.names} aria-label={[firstName, secondName].filter(Boolean).join(" & ") || labels.cover}>
            {firstName && <span>{firstName}</span>}
            {firstName && secondName && <span className={styles.amp} aria-hidden="true">&amp;</span>}
            {secondName && <span>{secondName}</span>}
          </h1>
          {date && (
            <time className={styles.date} dateTime={date}>
              <span>{datePart("weekday")} | <b>{datePart("day")}</b> | {datePart("month")}</span>
              <span>{datePart("year")}</span>
            </time>
          )}
        </div>
      </header>

      {(greeting || message || reply) && (
        <section className={styles.welcome} aria-label={labels.welcome}>
          <Flowers className={styles.welcomeFlowers} />
          {greeting && <h2>{greeting}</h2>}
          {message && <p className={styles.prose}>{message}</p>}
          {reply && <a className={styles.cta} href="#watercolor-roses-rsvp">{labels.confirm}</a>}
        </section>
      )}

      {(dressCode || palette.length > 0) && (
        <section className={styles.dress}>
          <Flowers className={styles.dressFlowers} />
          <h2>{labels.dress}</h2>
          {dressCode && <p className={styles.prose}>{dressCode}</p>}
          {palette.length > 0 && (
            <ul className={styles.swatches} aria-label={labels.dress}>
              {palette.map((color, index) => <li key={index} aria-label={color} style={{ backgroundColor: color }} />)}
            </ul>
          )}
        </section>
      )}

      {program.length > 0 && (
        <section className={styles.schedule}>
          <Flowers className={styles.scheduleFlowers} />
          <h2>{labels.schedule}</h2>
          <ol className={styles.timeline}>
            {program.map(({ time, description }, index) => (
              <li key={index}>
                <StageIcon index={index} />
                <div>{time && <time dateTime={time}>{time}</time>}<p>{description}</p></div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {(venueName || venueAddress || venueNote) && (
        <section className={styles.venue}>
          <h2>{labels.venue}</h2>
          {[venueName, venueAddress, venueNote].map((line, index) => line && <p key={index} className={styles.prose}>{line}</p>)}
          <Flowers className={styles.venueFlowers} />
        </section>
      )}

      {reply && (
        <section className={styles.reply} id="watercolor-roses-rsvp" aria-labelledby="watercolor-roses-rsvp-heading">
          <Flowers className={styles.replyFlowers} />
          <h2 id="watercolor-roses-rsvp-heading">{labels.reply}</h2>
          {reply}
        </section>
      )}
    </article>
  );
}
