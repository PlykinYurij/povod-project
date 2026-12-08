import styles from "./cover.module.css";

export type OliveLetterCoverContent = {
  letter_1: string;
  letter_2: string;
  name_1: string;
  name_2: string;
  date: string;
  invitation_text: string;
  welcome_text: string;
};

export function OliveLetterCover({
  content,
  dateLabel,
  connector,
}: {
  content: OliveLetterCoverContent;
  dateLabel: string;
  connector: string;
}) {
  return (
    <header className={styles.cover}>
      <div className={styles.content}>
        <div className={styles.monogram} aria-hidden="true">
          <span>{content.letter_1}</span>
          <span>{content.letter_2}</span>
        </div>
        <h1 className={styles.names}>
          <span>{content.name_1}</span> <i>{connector}</i>{" "}
          <span>{content.name_2}</span>
        </h1>
        <p className={styles.invitation}>{content.invitation_text}</p>
        <time className={styles.date} dateTime={content.date}>
          {dateLabel}
        </time>
        <p className={styles.welcome}>{content.welcome_text}</p>
        <span className={styles.heart} aria-hidden="true">
          {"\u2665"}
        </span>
      </div>
    </header>
  );
}
