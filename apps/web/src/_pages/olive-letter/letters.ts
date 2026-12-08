import type { ProgramStage } from "@entities/invitation/olive-letter";

type ProgramText = Pick<ProgramStage, "id" | "time" | "title" | "description">;

export const letters = {
  ru: {
    title: "Оливковое письмо",
    sample: "Демо приглашения",
    back: "К шаблонам",
    firstName: "Лида",
    secondName: "Роман",
    date: "11 сентября 2027",
    greeting: "Дорогие наши!",
    signOff: "С любовью,",
    intro:
      "Мы женимся в начале осени и хотим провести этот день с вами. Обещаем долгий ужин, много объятий и танцы, пока не погаснут огни.",
    details: "Детали",
    dateLabel: "Дата",
    arrivalLabel: "Сбор гостей",
    venueLabel: "Место",
    mapLink: "Посмотреть",
    venue: "Павловск, встречаемся у входа в парк",
    schedule: "Программа дня",
    program: [
      {
        id: "arrival",
        time: "16:00",
        title: "Сбор гостей",
        description: "Встречаемся в саду и знакомимся.",
      },
      {
        id: "ceremony",
        time: "16:45",
        title: "Церемония",
        description: "Обмениваемся кольцами.",
      },
      {
        id: "photos",
        time: "17:15",
        title: "Фотосессия",
        description: "Сохраняем этот день на снимках.",
      },
      {
        id: "dinner",
        time: "18:00",
        title: "Ужин",
        description: "Садимся за стол и поднимаем бокалы.",
      },
      {
        id: "dancing",
        time: "20:30",
        title: "Танцы",
        description: "Встречаем вечер на танцполе.",
      },
    ] satisfies ProgramText[],
    dressCode: "Дресс-код",
    dressNote:
      "Если хочется поддержать оттенки вечера, выбирайте тёплые природные цвета.",
    gifts: "Пожелания о подарках",
    giftNote:
      "Возьмите с собой хорошее настроение. Если хотите подарить цветы, вместо букета принесите открытку с вашим любимым местом для путешествий.",
    rsvp: "Анкета для гостей",
    replyNote:
      "Дайте знать до 28 августа, чтобы мы оставили для вас место за столом.",
    notice: "Это демонстрация. Ответы не отправляются.",
    submit: "Отправить ответ",
  },
  en: {
    title: "Olive Letter",
    sample: "Invitation demo",
    back: "Back to templates",
    firstName: "Lida",
    secondName: "Roman",
    date: "11 September 2027",
    greeting: "Dear friends and family",
    signOff: "With love,",
    intro:
      "We're getting married in early autumn and would love to spend the day with you. Expect a long dinner, plenty of hugs and dancing until the lights go out.",
    details: "Details",
    dateLabel: "Date",
    arrivalLabel: "Guest arrival",
    venueLabel: "Venue",
    mapLink: "View",
    venue: "Pavlovsk, meet us at the park entrance",
    schedule: "Order of the day",
    program: [
      {
        id: "arrival",
        time: "16:00",
        title: "Guest arrival",
        description: "Meet and mingle in the garden.",
      },
      {
        id: "ceremony",
        time: "16:45",
        title: "Ceremony",
        description: "Watch us exchange rings.",
      },
      {
        id: "photos",
        time: "17:15",
        title: "Photos",
        description: "Capture a few memories together.",
      },
      {
        id: "dinner",
        time: "18:00",
        title: "Dinner",
        description: "Take your seat and raise a glass.",
      },
      {
        id: "dancing",
        time: "20:30",
        title: "Dancing",
        description: "Join us on the dance floor.",
      },
    ] satisfies ProgramText[],
    dressCode: "What to wear",
    dressNote:
      "If you'd like to match the evening, wear warm colors inspired by nature.",
    gifts: "A note on gifts",
    giftNote:
      "Bring a smile. If you're thinking of bringing flowers, we'd love a postcard of your favorite place to travel instead.",
    rsvp: "Guest questionnaire",
    replyNote: "Please reply by 28 August so we can save your seat.",
    notice: "This is a demo. Responses are not sent.",
    submit: "Send reply",
  },
} as const;
