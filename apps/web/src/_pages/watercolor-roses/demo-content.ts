import type { WatercolorRosesContentDto } from "@shared/api";

export const demoContent: WatercolorRosesContentDto = {
  locale: "ru",
  firstName: "Артём",
  secondName: "Карина",
  date: "2027-08-27",
  greeting: "Дорогие родные и друзья!",
  message:
    "Мы будем счастливы разделить с вами радость нашего свадебного дня. Приглашаем вас на торжество!",
  schedule: [
    {
      time: "16:00",
      description:
        "Дворец бракосочетания города Томска\nг. Томск, пр. Ленина, 83",
    },
    { time: "17:30", description: "Сбор гостей, фуршет" },
    { time: "18:00", description: "Начало торжества" },
  ],
  dressCode:
    "Будем благодарны, если вы поддержите цветовую гамму нашего торжества.",
  palette: ["#f1e0df", "#e7bcbd", "#d9ad98", "#bfc5a6", "#899a82"],
  venueName: "Банкетный зал «Озеро Холл»",
  venueAddress: "г. Томск, ул. Пушкина, 32а",
  venueNote: "Второй этаж",
};
