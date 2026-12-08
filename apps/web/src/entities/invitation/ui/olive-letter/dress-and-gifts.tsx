import styles from "./dress-and-gifts.module.css";

type Color = `#${string}`;

export type DressAndGiftsContent = {
  dressTitle: string;
  dressText: string;
  palette: readonly [Color, Color, Color, Color];
  giftsTitle: string;
  giftsText: string;
};

export function DressAndGifts({ content }: { content: DressAndGiftsContent }) {
  return (
    <div id="dress-and-gifts" className={styles.section}>
      <div className={styles.paper}>
        <section className={styles.column} aria-labelledby="olive-dress-title">
          <h2 id="olive-dress-title">{content.dressTitle}</h2>
          <p>{content.dressText}</p>
          <ul className={styles.palette} role="list">
            {content.palette.map((color, index) => (
              <li key={index} style={{ backgroundColor: color }}>
                <span className={styles.srOnly}>{color}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className={styles.column} aria-labelledby="olive-gifts-title">
          <h2 id="olive-gifts-title">{content.giftsTitle}</h2>
          <p>{content.giftsText}</p>
          <svg
            className={styles.postmark}
            viewBox="0 0 48 32"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="3" y="4" width="42" height="24" rx="3" />
            <path d="m4 6 16 11m24-11L28 17M4 26l12-10m28 10L32 16" />
            <path
              d="M24 21s-5-3-5-6a2.8 2.8 0 0 1 5-1.6 2.8 2.8 0 0 1 5 1.6c0 3-5 6-5 6Z"
              fill="currentColor"
              stroke="none"
            />
          </svg>
        </section>
      </div>
    </div>
  );
}
