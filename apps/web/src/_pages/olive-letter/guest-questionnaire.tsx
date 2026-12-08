import styles from "./guest-questionnaire.module.css";

type QuestionBase = {
  id: string;
  enabled: boolean;
  label: string;
};

export type GuestQuestion = QuestionBase &
  (
    | { kind: "text" | "textarea"; hint?: string; placeholder?: string }
    | {
        kind: "single" | "multiple";
        options: readonly { id: string; label: string }[];
      }
  );

export type GuestQuestionnaireContent = {
  enabled: boolean;
  title: string;
  introduction: string;
  questions: readonly GuestQuestion[];
};

export function GuestQuestionnaire({
  content,
  notice,
  submitLabel,
}: {
  content: GuestQuestionnaireContent;
  notice: string;
  submitLabel: string;
}) {
  const questions = content.questions.filter(({ enabled }) => enabled);
  if (!content.enabled || questions.length === 0) return null;

  return (
    <section
      id="rsvp"
      className={styles.section}
      aria-labelledby="guest-questionnaire-title"
    >
      <header className={styles.header}>
        <h2 id="guest-questionnaire-title">{content.title}</h2>
        <p>{content.introduction}</p>
      </header>
      <div className={styles.questions}>
        {questions.map((question) => (
          <Question key={question.id} question={question} />
        ))}
        <div className={styles.actions}>
          <p id="olive-rsvp-demo-notice">{notice}</p>
          <button
            type="button"
            disabled
            aria-describedby="olive-rsvp-demo-notice"
          >
            {submitLabel}
          </button>
        </div>
      </div>
    </section>
  );
}

function Question({ question }: { question: GuestQuestion }) {
  const id = `olive-rsvp-${question.id}`;
  if ("options" in question) {
    return (
      <fieldset className={styles.choices}>
        <legend>{question.label}</legend>
        {question.options.map((option) => (
          <label key={option.id}>
            <input
              type={question.kind === "single" ? "radio" : "checkbox"}
              name={id}
              value={option.id}
            />
            {option.label}
          </label>
        ))}
      </fieldset>
    );
  }

  const inputProps = {
    id,
    name: id,
    placeholder: question.placeholder,
    "aria-describedby": question.hint ? `${id}-hint` : undefined,
  };
  return (
    <div className={styles.textField}>
      <label htmlFor={id}>{question.label}</label>
      {question.kind === "textarea" ? (
        <textarea {...inputProps} rows={4} />
      ) : (
        <input {...inputProps} type="text" autoComplete="name" />
      )}
      {question.hint && <p id={`${id}-hint`}>{question.hint}</p>}
    </div>
  );
}
