"use client";

import { useLocale, useTranslations } from "next-intl";
import { useWatch, type FieldPathByValue } from "react-hook-form";
import type { PhotoSource } from "@entities/project-photo";
import type { OliveLetterContentDto, ProjectDto } from "@shared/api";
import { Checkbox, NativeSelect, Textarea, TextInput } from "@shared/ui";
import {
  useVersionedDraftEditor,
  type DraftEditorAccess,
} from "../model/use-draft-editor";
import { DraftPhotoField } from "./draft-photo-field";
import { DraftEditorForm } from "./garden-editor";

type Values = { title: string; content: OliveLetterContentDto };
type TextPath = FieldPathByValue<Values, string>;

const fields = [
  ["title", "Название проекта", "Project title", "text"],
  [
    "content.letter_1",
    "Первая буква монограммы",
    "First monogram letter",
    "text",
  ],
  [
    "content.letter_2",
    "Вторая буква монограммы",
    "Second monogram letter",
    "text",
  ],
  ["content.name_1", "Первое имя", "First name", "text"],
  ["content.name_2", "Второе имя", "Second name", "text"],
  ["content.date", "Дата", "Date", "date"],
  [
    "content.invitation_text",
    "Текст на обложке",
    "Cover invitation text",
    "textarea",
  ],
  [
    "content.welcome_text",
    "Приветствие на обложке",
    "Cover welcome text",
    "textarea",
  ],
  ["content.greeting", "Обращение", "Greeting", "text"],
  ["content.message", "Текст приветствия", "Greeting message", "textarea"],
  ["content.signOff", "Подпись", "Sign-off", "text"],
  [
    "content.guestArrivalTime",
    "Время сбора гостей",
    "Guest arrival time",
    "time",
  ],
  ["content.venue", "Место", "Venue", "text"],
  ["content.mapUrl", "Ссылка на карту", "Map link", "url"],
  ["content.programTitle", "Заголовок программы", "Schedule heading", "text"],
  ["content.dressTitle", "Заголовок дресс-кода", "Dress code heading", "text"],
  ["content.dressText", "Дресс-код", "Dress code", "textarea"],
  [
    "content.giftsTitle",
    "Заголовок пожеланий о подарках",
    "Gift heading",
    "text",
  ],
  ["content.giftsText", "Пожелания о подарках", "Gift preferences", "textarea"],
  ["content.photo.alt", "Описание фотографии", "Photo description", "text"],
] as const satisfies readonly (readonly [TextPath, string, string, string])[];

function read(project: ProjectDto): Values {
  if (
    project.templateVersionId !== "olive-letter-v1" ||
    !("letter_1" in project.content)
  )
    throw new Error("Unexpected invitation schema for the Olive Letter editor");
  return { title: project.title, content: project.content };
}

export function OliveLetterEditor({
  project,
  access,
  photoSource,
}: {
  project: ProjectDto;
  access?: DraftEditorAccess;
  photoSource?: PhotoSource;
}) {
  const ru = useLocale() === "ru";
  const t = useTranslations("DraftEditor");
  const editor = useVersionedDraftEditor<Values>(
    project,
    {
      read,
      write: (values, expectedRevision) => ({ ...values, expectedRevision }),
    },
    access,
  );
  const { register, control, getFieldState, formState, setValue } = editor.form;
  const photo = useWatch({ control, name: "content.photo.mediaId" });
  const stages = useWatch({ control, name: "content.program" });
  const rejected = new Set(editor.error?.fields.map(({ path }) => path));
  const error = (name: TextPath) =>
    getFieldState(name, formState).error?.message ??
    (rejected.has(name) ? t("invalid") : undefined);

  return (
    <DraftEditorForm editor={editor}>
      <NativeSelect
        label={ru ? "Язык приглашения" : "Invitation language"}
        data={[
          { value: "ru", label: "Русский" },
          { value: "en", label: "English" },
        ]}
        {...register("content.locale")}
      />
      {fields.map(([name, labelRu, labelEn, kind]) => {
        const props = {
          ...register(name),
          label: ru ? labelRu : labelEn,
          error: error(name),
        };
        return kind === "textarea" ? (
          <Textarea key={name} {...props} rows={3} resize="vertical" />
        ) : (
          <TextInput key={name} {...props} type={kind} />
        );
      })}
      <fieldset>
        <legend>{ru ? "Этапы программы" : "Schedule stages"}</legend>
        {stages.map((stage, index) => (
          <fieldset key={stage.id}>
            <legend>{stage.title || stage.id}</legend>
            <Checkbox
              label={ru ? "Показывать" : "Show"}
              {...register(`content.program.${index}.enabled`)}
            />
            <TextInput
              type="time"
              label={ru ? "Время" : "Time"}
              error={error(`content.program.${index}.time`)}
              {...register(`content.program.${index}.time`)}
            />
            <TextInput
              label={ru ? "Название этапа" : "Stage title"}
              error={error(`content.program.${index}.title`)}
              {...register(`content.program.${index}.title`)}
            />
            <Textarea
              label={ru ? "Описание этапа" : "Stage description"}
              error={error(`content.program.${index}.description`)}
              {...register(`content.program.${index}.description`)}
            />
          </fieldset>
        ))}
      </fieldset>
      <fieldset>
        <legend>{ru ? "Палитра дресс-кода" : "Dress-code palette"}</legend>
        {([0, 1, 2, 3] as const).map((index) => (
          <TextInput
            type="color"
            key={index}
            label={`${ru ? "Цвет" : "Colour"} ${index + 1}`}
            {...register(`content.palette.${index}`)}
          />
        ))}
      </fieldset>
      {photoSource && (
        <DraftPhotoField
          source={photoSource}
          selected={photo}
          select={(id) =>
            setValue("content.photo.mediaId", id, { shouldDirty: true })
          }
          rejected={rejected.has("content.photo.mediaId")}
        />
      )}
    </DraftEditorForm>
  );
}
