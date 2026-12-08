import styles from "./event-details.module.css";

export type EventDetailsContent = {
  date: string;
  guestArrivalTime: string;
  venue: string;
  mapUrl?: string;
};

const icons = {
  date: "M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4m10-4v4M3 9h18m-12 6 2 2 4-4",
  time: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm0-16v6l4 2",
  venue:
    "M19 9c0 5-7 12-7 12S5 14 5 9a7 7 0 0 1 14 0Zm-4 0a3 3 0 1 0-6 0 3 3 0 0 0 6 0Z",
};

export function EventDetails({
  content,
  dateLabel,
  labels,
}: {
  content: EventDetailsContent;
  dateLabel: string;
  labels: {
    heading: string;
    date: string;
    time: string;
    venue: string;
    map: string;
  };
}) {
  const mapUrl = content.mapUrl ? URL.parse(content.mapUrl) : null;
  const mapHref =
    mapUrl?.origin === "https://yandex.ru" &&
    !mapUrl.username &&
    !mapUrl.password &&
    mapUrl.pathname.startsWith("/maps/")
      ? mapUrl.href
      : undefined;

  return (
    <section
      className={styles.section}
      id="details"
      aria-labelledby="olive-details-heading"
    >
      <div className={styles.paper}>
        <h2 id="olive-details-heading">{labels.heading}</h2>
        <dl className={styles.items}>
          <div className={styles.item}>
            <dt>
              <DetailIcon name="date" />
              {labels.date}
            </dt>
            <dd>
              <time dateTime={content.date}>{dateLabel}</time>
            </dd>
          </div>
          <div className={styles.item}>
            <dt>
              <DetailIcon name="time" />
              {labels.time}
            </dt>
            <dd>
              <time dateTime={content.guestArrivalTime}>
                {content.guestArrivalTime}
              </time>
            </dd>
          </div>
          <div className={styles.item}>
            <dt>
              <DetailIcon name="venue" />
              {labels.venue}
            </dt>
            <dd>{content.venue}</dd>
            {mapHref && (
              <dd>
                <a
                  className={styles.mapLink}
                  href={mapHref}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {labels.map}
                </a>
              </dd>
            )}
          </div>
        </dl>
      </div>
    </section>
  );
}

function DetailIcon({ name }: { name: keyof typeof icons }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={icons[name]} />
    </svg>
  );
}
