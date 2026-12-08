import { OliveLetterInvitation } from "@entities/invitation/olive-letter";
import type { OliveLetterContentDto } from "@shared/api";
import type { Locale } from "@shared/config/locale";
import { demoQuestions } from "./demo-questions";
import { GuestQuestionnaire } from "./guest-questionnaire";
import { letters } from "./letters";

export function OliveLetterPage({ locale }: { locale: Locale }) {
  const letter = letters[locale];
  const content: OliveLetterContentDto = {
    locale,
    letter_1: Array.from(letter.firstName)[0] ?? "",
    letter_2: Array.from(letter.secondName)[0] ?? "",
    name_1: letter.firstName,
    name_2: letter.secondName,
    date: "2027-09-11",
    invitation_text:
      locale === "ru"
        ? "Приглашаем вас на нашу свадьбу"
        : "Please join us for our wedding",
    welcome_text:
      locale === "ru" ? "Будем рады видеть вас!" : "We would love to see you!",
    greeting: letter.greeting,
    message: letter.intro,
    signOff: letter.signOff,
    guestArrivalTime: "16:00",
    venue: letter.venue,
    mapUrl: `https://yandex.ru/maps/?${new URLSearchParams({ text: "Павловский парк, Павловск, Санкт-Петербург" })}`,
    programTitle: letter.schedule,
    program: letter.program.map((stage) => ({ ...stage, enabled: true })),
    dressTitle: letter.dressCode,
    dressText: letter.dressNote,
    palette: ["#eee8df", "#cfcdbb", "#929477", "#464b36"],
    giftsTitle: letter.gifts,
    giftsText: letter.giftNote,
    photo: { mediaId: null, alt: "" },
  };
  return (
    <main>
      <OliveLetterInvitation
        content={content}
        photoUrl="/olive-letter/demo-couple.webp"
        rsvp={
          <GuestQuestionnaire
            content={{
              enabled: true,
              title: letter.rsvp,
              introduction: letter.replyNote,
              questions: demoQuestions(locale),
            }}
            notice={letter.notice}
            submitLabel={letter.submit}
          />
        }
      />
    </main>
  );
}
