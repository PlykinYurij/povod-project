import type { ReactNode } from "react";
import type { WarmPortraitContentDto } from "@shared/api";
import styles from "./invitation.module.css";

const labels = {
  ru: { title: "Свадебное приглашение", welcome: "Приглашение", calendar: "Календарь", dress: "Дресс-код", women: "Для девушек", men: "Для мужчин", gifts: "Пожелания", schedule: "План мероприятия", venue: "Место проведения", reply: "Анкета гостя", contacts: "Контакты" },
  en: { title: "Wedding invitation", welcome: "Welcome", calendar: "Calendar", dress: "Dress code", women: "For women", men: "For men", gifts: "Gift wishes", schedule: "Order of the day", venue: "Venue", reply: "Guest RSVP", contacts: "Contacts" },
};

function Calendar({ date, locale, title }: { date: Date; locale: string; title: string }) {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const firstDay = new Date(Date.UTC(year, month, 1));
  const leading = (firstDay.getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const heading = new Intl.DateTimeFormat(locale, { month: "long", timeZone: "UTC" }).format(date);
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" });
  return (
    <section className={styles.calendar} aria-label={title}>
      <h2><span>{heading}</span><span>{year}</span></h2>
      <div className={styles.calendarGrid}>
        {Array.from({ length: 7 }, (_, index) => (
          <span className={styles.weekday} key={index}>{weekday.format(new Date(Date.UTC(2024, 0, index + 1)))}</span>
        ))}
        {Array.from({ length: leading }, (_, index) => <span key={index + 7} aria-hidden="true" />)}
        {Array.from({ length: days }, (_, index) => {
          const day = index + 1;
          const active = day === date.getUTCDate();
          return <span key={day + 14} className={styles.day} aria-current={active ? "date" : undefined}>
            {active && <svg viewBox="0 0 42 39" aria-hidden="true"><path d="M21 36 4 19C-6 7 11-5 21 9 31-5 48 7 38 19Z" fill="none" stroke="currentColor" strokeWidth="1.25" /></svg>}
            {day}
          </span>;
        })}
      </div>
    </section>
  );
}

function Palette({ colors, title }: { colors: readonly string[]; title: string }) {
  if (!colors.length) return null;
  return <div className={styles.palette}><h3>{title}</h3><ul aria-label={title}>
    {colors.map((color, index) => <li key={index} aria-label={color} style={{ backgroundColor: color }} />)}
  </ul></div>;
}

export function WarmPortraitInvitation({ content, photoUrl, reply }: {
  content: WarmPortraitContentDto;
  photoUrl?: string;
  reply?: ReactNode;
}) {
  const { locale, firstName, secondName, date, greeting, message, dressCode, paletteWomen, paletteMen, dressMenNote, dressNote, gifts, giftsNote, schedule, venueName, venueAddress, venueNote, rsvpNote, contacts } = content;
  const { blocks } = content;
  const copy = labels[locale];
  const formatLocale = locale === "ru" ? "ru-RU" : "en-GB";
  const eventDate = date ? new Date(date) : null;
  const dateParts = eventDate ? new Intl.DateTimeFormat(formatLocale, { weekday: "long", day: "2-digit", month: "long", year: "numeric", timeZone: "UTC" }).formatToParts(eventDate) : [];
  const datePart = (type: Intl.DateTimeFormatPartTypes) => dateParts.find((part) => part.type === type)?.value;
  const programs = schedule.filter(({ time, description }) => time || description);
  const publishedContacts = contacts.filter(({ name, phone }) => name && phone);
  return (
    <article lang={locale} className={styles.page}>
      <header>
        <div className={styles.hero}>
          {photoUrl && <img className={styles.photo} src={photoUrl} alt={content.photo.alt} />}
          <h1 className={styles.names} aria-label={[firstName, secondName].filter(Boolean).join(" & ") || copy.title}>
            {firstName && <span>{firstName}</span>}
            {firstName && secondName && <span className={styles.amp} aria-hidden="true">&amp;</span>}
            {secondName && <span>{secondName}</span>}
          </h1>
        </div>
        {eventDate && <time className={styles.date} dateTime={date}><span>{datePart("weekday")} | {datePart("day")} | {datePart("month")}</span><span>{datePart("year")}</span></time>}
      </header>
      {blocks.welcome && (greeting || message) && <section className={styles.welcome} aria-label={copy.welcome}>
        {greeting && <h2>{greeting}</h2>}{message && <p>{message}</p>}
      </section>}
      {blocks.calendar && eventDate && <Calendar date={eventDate} locale={formatLocale} title={copy.calendar} />}
      {blocks.dress && (dressCode || paletteWomen.length > 0 || paletteMen.length > 0 || dressMenNote || dressNote) && <section className={styles.dress}>
        <h2>{copy.dress}</h2>{dressCode && <p>{dressCode}</p>}
        <Palette colors={paletteWomen} title={copy.women} /><Palette colors={paletteMen} title={copy.men} />
        {dressMenNote && <p>{dressMenNote}</p>}{dressNote && <p>{dressNote}</p>}
      </section>}
      {blocks.gifts && (gifts || giftsNote) && <section className={styles.gifts}>
        <h2>{copy.gifts}</h2>{gifts && <p>{gifts}</p>}
        {gifts && giftsNote && <span className={styles.heart} aria-hidden="true">♡</span>}
        {giftsNote && <p>{giftsNote}</p>}
      </section>}
      {blocks.schedule && programs.length > 0 && <section className={styles.schedule}>
        <h2>{copy.schedule}</h2>
        <ol>{programs.map(({ time, description }, index) => (
          <li key={index}><span aria-hidden="true">✧</span><div>{time && <time dateTime={time}>{time}</time>}<p>{description}</p></div></li>
        ))}</ol>
      </section>}
      {blocks.venue && (venueName || venueAddress || venueNote) && <section className={styles.venue}>
        <h2>{copy.venue}</h2>{[venueName, venueAddress, venueNote].map((line, index) => line && <p key={index}>{line}</p>)}
      </section>}
      {blocks.rsvp && reply && <section className={styles.reply}>
        <h2>{copy.reply}</h2>{rsvpNote && <p>{rsvpNote}</p>}{reply}
      </section>}
      {blocks.contacts && publishedContacts.length > 0 && <section className={styles.contacts}>
        <h2>{copy.contacts}</h2><ul>{publishedContacts.map(({ name, phone }, index) => (
          <li key={index}>{name} <a href={`tel:${phone.replace(/[^+\d]/g, "")}`}>{phone}</a></li>
        ))}</ul>
      </section>}
    </article>
  );
}
