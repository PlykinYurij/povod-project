import type { ReactNode } from "react";
import type { RomanticContentDto } from "@shared/api";
import styles from "./invitation.module.css";

const labels = {
  ru: {
    cover: "Приглашение на свадьбу",
    greeting: "Приглашение",
    details: "Детали торжества",
    ceremony: "Церемония",
    venue: "Место проведения",
    dressCode: "Дресс-код",
    transfer: "Трансфер",
    schedule: "Программа дня",
    gifts: "Пожелания о подарках",
    reply: "Ответ на приглашение",
    replyHeading: "Пожалуйста, подтвердите своё присутствие",
    signoff: "До встречи",
  },
  en: {
    cover: "Wedding invitation",
    greeting: "Invitation",
    details: "Wedding details",
    ceremony: "Ceremony",
    venue: "Venue",
    dressCode: "Dress code",
    transfer: "Transport",
    schedule: "Order of the day",
    gifts: "Gift wishes",
    reply: "Reply to the invitation",
    replyHeading: "Please let us know if you can join us",
    signoff: "See you soon",
  },
};

function Divider() {
  return <div className={styles.divider} aria-hidden="true"><span /></div>;
}

export function RomanticInvitation({
  content,
  reply,
}: {
  content: RomanticContentDto;
  reply?: ReactNode;
}) {
  const { firstName, secondName, date, greeting, message, ceremony, venue,
    dressCode, transfer, gifts, signoff, schedule } = content;
  const copy = labels[content.locale];
  const locale = content.locale === "ru" ? "ru-RU" : "en-GB";
  const dateLabel = date ? new Date(date).toLocaleDateString(locale, {
    day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  }) : "";
  const details = [
    { title: copy.ceremony, body: ceremony, date: dateLabel },
    { title: copy.venue, body: venue },
    { title: copy.dressCode, body: dressCode },
    { title: copy.transfer, body: transfer },
  ].filter((detail) => detail.body || detail.date);
  const program = schedule.filter(({ time, description }) => time || description);
  const links = [
    ["cover", copy.cover],
    ...(greeting || message ? [["greeting", copy.greeting]] : []),
    ...(details.length ? [["details", copy.details]] : []),
    ...(program.length ? [["schedule", copy.schedule]] : []),
    ...(gifts ? [["gifts", copy.gifts]] : []),
    ...(reply ? [["reply", copy.reply]] : []),
    ["signoff", copy.signoff],
  ];

  return (
    <article className={styles.page} lang={content.locale}>
      <nav className={styles.navigation} aria-label={copy.cover}>
        {links.map(([id, label]) => (
          <a key={id} href={`#romantic-${id}`} aria-label={label} title={label} />
        ))}
      </nav>
      <header id="romantic-cover" className={styles.cover}>
        <div className={styles.corners} aria-hidden="true">
          <span /><span /><span /><span />
        </div>
        <p className={styles.eyebrow}>{copy.cover}</p>
        <h1 className={styles.names}>
          <span>{firstName}</span>
          {firstName && secondName && <span className={styles.amp}>&amp;</span>}
          <span>{secondName}</span>
        </h1>
        {dateLabel && <time className={styles.date} dateTime={date}>{dateLabel}</time>}
      </header>

      {(greeting || message) && (
        <section id="romantic-greeting" className={styles.greeting} aria-label={copy.greeting}>
          <span className={styles.flower} aria-hidden="true">✿</span>
          <Divider />
          {greeting && <h2 className={styles.script}>{greeting}</h2>}
          {message && <p className={styles.prose}>{message}</p>}
          <Divider />
        </section>
      )}

      {details.length > 0 && (
        <section id="romantic-details" className={styles.details}>
          <h2>{copy.details}</h2>
          <div className={styles.cards}>
            {details.map((detail) => (
              <div key={detail.title} className={styles.card}>
                <h3>{detail.title}</h3>
                {detail.date && <time dateTime={date}>{detail.date}</time>}
                {detail.body && <p>{detail.body}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {program.length > 0 && (
        <section id="romantic-schedule" className={styles.program}>
          <h2>{copy.schedule}</h2>
          <ol className={styles.timeline}>
            {program.map(({ time, description }, index) => (
              <li key={index}><time>{time}</time><span>{description}</span></li>
            ))}
          </ol>
        </section>
      )}

      {gifts && (
        <section id="romantic-gifts" className={styles.gifts}>
          <h2>{copy.gifts}</h2>
          <Divider />
          <p className={styles.prose}>{gifts}</p>
        </section>
      )}

      {reply && (
        <section id="romantic-reply" className={styles.reply} aria-labelledby="romantic-reply-heading">
          <h2 id="romantic-reply-heading">{copy.replyHeading}</h2>
          {reply}
        </section>
      )}

      <footer id="romantic-signoff" className={styles.footer}>
        <span className={styles.flower} aria-hidden="true">♥</span>
        <p className={styles.script}>{[firstName, secondName].filter(Boolean).join(" & ")}</p>
        {dateLabel && <time className={styles.date} dateTime={date}>{dateLabel}</time>}
        {signoff && <p className={styles.prose}>{signoff}</p>}
      </footer>
    </article>
  );
}
