import type { ReactNode } from "react";
import type { OliveLetterContentDto } from "@shared/api";
import { OliveLetterCover } from "./cover";
import { DayProgram } from "./day-program";
import { EventDetails } from "./event-details";
import { DressAndGifts } from "./dress-and-gifts";
import { PhotoGreeting } from "./photo-greeting";
import styles from "./invitation.module.css";

export function OliveLetterInvitation({
  content,
  photoUrl,
  rsvp,
}: {
  content: OliveLetterContentDto;
  photoUrl?: string;
  rsvp?: ReactNode;
}) {
  const ru = content.locale === "ru";
  const connector = ru ? "и" : "and";
  const dateLabel = content.date
    ? new Date(content.date).toLocaleDateString(ru ? "ru-RU" : "en-GB", {
        dateStyle: "long",
        timeZone: "UTC",
      })
    : "";
  const [first, second, third, fourth] = content.palette;
  return (
    <div className={styles.page}>
      <OliveLetterCover
        content={content}
        dateLabel={dateLabel}
        connector={connector}
      />
      <PhotoGreeting
        content={{ ...content, photoUrl, photoAlt: content.photo.alt }}
        signature={`${content.name_1} ${connector} ${content.name_2}`}
      />
      <OliveLetterFlow>
        <EventDetails
          content={content}
          dateLabel={dateLabel}
          labels={{
            heading: ru ? "Детали" : "Details",
            date: ru ? "Дата" : "Date",
            time: ru ? "Сбор гостей" : "Guest arrival",
            venue: ru ? "Место" : "Venue",
            map: ru ? "Посмотреть" : "View",
          }}
        />
        <DayProgram title={content.programTitle} stages={content.program} />
        {first && second && third && fourth && (
          <DressAndGifts
            content={{
              ...content,
              palette: [
                `#${first.slice(1)}`,
                `#${second.slice(1)}`,
                `#${third.slice(1)}`,
                `#${fourth.slice(1)}`,
              ],
            }}
          />
        )}
        {rsvp}
      </OliveLetterFlow>
    </div>
  );
}

function OliveLetterFlow({ children }: { children: ReactNode }) {
  return <div className={styles.botanicalFlow}>{children}</div>;
}
