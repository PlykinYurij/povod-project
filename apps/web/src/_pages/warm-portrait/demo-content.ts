import type { WarmPortraitContentDto } from "@shared/api";

export const demoContent: WarmPortraitContentDto = {
  locale: "ru",
  firstName: "Елена",
  secondName: "Павел",
  date: "2027-09-04",
  greeting: "Дорогие родные и друзья!",
  message:
    "Мы будем счастливы разделить с вами наш свадебный день. Ждём вас на торжестве!",
  schedule: [
    { time: "15:30", description: "Сбор гостей" },
    { time: "16:00", description: "Церемония" },
    { time: "17:00", description: "Праздничный ужин" },
  ],
  photo: { mediaId: null, alt: "Пара на прогулке" },
  dressCode: "Будем рады видеть вас в нарядах в природной гамме.",
  dressMenNote:
    "Для мужчин подойдут светлые рубашки и костюмы спокойных оттенков.",
  dressNote: "Вдохновляйтесь палитрой и выбирайте то, в чём вам комфортно.",
  paletteWomen: ["#eee0d5", "#d9c5b7", "#c5a494", "#a48b79", "#756154"],
  paletteMen: ["#d9c5b7", "#756154"],
  gifts: "Ваше присутствие — лучший подарок для нас.",
  giftsNote:
    "Если захотите сделать подарок, будем рады вкладу в наше путешествие.",
  venueName: "Загородная усадьба",
  venueAddress: "Лесная улица, 12",
  venueNote: "Встречаемся у главного входа.",
  rsvpNote: "Пожалуйста, подтвердите своё присутствие заранее.",
  contacts: [{ name: "Организатор", phone: "+7 000 000-00-00" }],
  blocks: {
    welcome: true,
    calendar: true,
    dress: true,
    gifts: true,
    schedule: true,
    venue: true,
    rsvp: true,
    contacts: true,
  },
};
