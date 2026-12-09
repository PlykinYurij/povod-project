import type { Locale } from "@shared/config/locale";
import type { GuestQuestion } from "./guest-questionnaire";

export function demoQuestions(locale: Locale): GuestQuestion[] {
  const ru = locale === "ru";
  return [
    {
      id: "attendance",
      enabled: true,
      kind: "single",
      label: ru ? "Сможете ли вы прийти?" : "Can you make it?",
      options: [
        { id: "yes", label: ru ? "Обязательно приду" : "I'll be there" },
        {
          id: "with-guest",
          label: ru ? "Приду с гостем" : "I'll bring a guest",
        },
        { id: "no", label: ru ? "Не смогу прийти" : "I can't make it" },
      ],
    },
    {
      id: "name",
      enabled: true,
      kind: "text",
      label: ru ? "Ваше имя и фамилия" : "Your full name",
      placeholder: ru ? "Имя Фамилия" : "First and last name",
      hint: ru
        ? "Если придёте с гостем, укажите оба имени."
        : "If you're bringing a guest, enter both names.",
    },
    {
      id: "meal",
      enabled: true,
      kind: "single",
      label: ru ? "Предпочтения по горячему блюду" : "Main course preference",
      options: [
        { id: "meat", label: ru ? "Мясо" : "Meat" },
        { id: "fish", label: ru ? "Рыба" : "Fish" },
        { id: "poultry", label: ru ? "Птица" : "Poultry" },
      ],
    },
    {
      id: "drinks",
      enabled: true,
      kind: "multiple",
      label: ru ? "Предпочтения в напитках" : "Drink preferences",
      options: [
        { id: "soft", label: ru ? "Безалкогольные напитки" : "Soft drinks" },
        { id: "sparkling", label: ru ? "Игристое" : "Sparkling wine" },
        { id: "white", label: ru ? "Белое вино" : "White wine" },
        { id: "red", label: ru ? "Красное вино" : "Red wine" },
      ],
    },
    {
      id: "comment",
      enabled: true,
      kind: "textarea",
      label: ru ? "Комментарий" : "Comment",
      placeholder: ru
        ? "Если хотите что-то уточнить, напишите здесь"
        : "Anything you'd like us to know?",
    },
  ];
}
