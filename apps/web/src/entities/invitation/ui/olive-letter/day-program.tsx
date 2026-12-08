import styles from "./day-program.module.css";

const icons = {
  arrival: "M3 7l9-4 9 4v13H3Zm0 1 9 6 9-6M3 20l5-6m13 6-5-6",
  ceremony:
    "M14 15a5 5 0 1 1-10 0 5 5 0 1 1 10 0Zm6 0a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 8s-4-2.5-4-4a2 2 0 0 1 4-1 2 2 0 0 1 4 1c0 1.5-4 4-4 4Z",
  photos: "M3 7h5l2-3h4l2 3h5v13H3Zm13 6a4 4 0 1 0-8 0 4 4 0 1 0 8 0Z",
  dinner:
    "M5 3h5v5a2.5 2.5 0 0 1-5 0Zm9 0h5v5a2.5 2.5 0 0 1-5 0ZM7.5 11v9m9-9v9M4 20h7m2 0h7M5 7h5m4 0h5",
  dancing:
    "M9 17V5l11-2v12M9 17c0 3-6 4-6 1 0-2 4-4 6-3m11 0c0 3-6 4-6 1 0-2 4-4 6-3M9 9l11-2",
};

export type ProgramStage = {
  id: keyof typeof icons;
  enabled: boolean;
  time: string;
  title: string;
  description: string;
};

export function DayProgram({
  title,
  stages,
}: {
  title: string;
  stages: readonly ProgramStage[];
}) {
  const visibleStages = stages.filter((stage) => stage.enabled);
  if (visibleStages.length === 0) return null;

  return (
    <section
      id="program"
      className={styles.section}
      aria-labelledby="program-title"
    >
      <div className={styles.paper}>
        <h2 id="program-title">{title}</h2>
        <ol className={styles.timeline} role="list">
          {visibleStages.map((stage) => (
            <li className={styles.stage} key={stage.id}>
              <span className={styles.badge} aria-hidden="true">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.15"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d={icons[stage.id]} />
                </svg>
              </span>
              <div className={styles.copy}>
                <time dateTime={stage.time}>{stage.time}</time>
                <h3>{stage.title}</h3>
                {stage.description && <p>{stage.description}</p>}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
