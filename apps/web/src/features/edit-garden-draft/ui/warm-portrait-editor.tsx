"use client";

import type { PhotoSource } from "@entities/project-photo";
import { DraftPhotoField } from "./draft-photo-field";
import { useLocale, useTranslations } from "next-intl";
import {
  useFieldArray,
  useWatch,
  type FieldPathByValue,
} from "react-hook-form";
import { warmPortraitMissingFields } from "@entities/invitation/warm-portrait-required";
import type { WarmPortraitContentDto, ProjectDto } from "@shared/api";
import {
  Button,
  NativeSelect,
  Stack,
  Text,
  Textarea,
  TextInput,
} from "@shared/ui";
import {
  useVersionedDraftEditor,
  type DraftEditorAccess,
} from "../model/use-draft-editor";
import { DraftEditorForm } from "./garden-editor";

type Values = { title: string; content: WarmPortraitContentDto };
type TextPath = FieldPathByValue<Values, string>;

const blocks = [
  ["welcome", "Приветствие", "Welcome"],
  ["calendar", "Календарь", "Calendar"],
  ["dress", "Дресс-код", "Dress code"],
  ["gifts", "Подарки", "Gifts"],
  ["schedule", "Расписание", "Schedule"],
  ["venue", "Место", "Venue"],
  ["rsvp", "Анкета", "RSVP"],
  ["contacts", "Контакты", "Contacts"],
] as const;

const fields = [
  ["title", "Название проекта", "Project title", "text"],
  ["content.firstName", "Первое имя", "First name", "text"],
  ["content.secondName", "Второе имя", "Second name", "text"],
  ["content.date", "Дата", "Date", "date"],
  ["content.greeting", "Обращение", "Greeting", "text"],
  ["content.message", "Текст приглашения", "Invitation message", "textarea"],
  ["content.photo.alt", "Описание фотографии", "Photo description", "text"],
  [
    "content.dressMenNote",
    "Дресс-код для мужчин",
    "Men’s dress code",
    "textarea",
  ],
  [
    "content.dressNote",
    "Примечание к дресс-коду",
    "Dress code note",
    "textarea",
  ],
  ["content.gifts", "Пожелания о подарках", "Gift preferences", "textarea"],
  ["content.giftsNote", "Примечание о подарках", "Gift note", "textarea"],
  ["content.rsvpNote", "Примечание к анкете", "RSVP note", "textarea"],
  ["content.dressCode", "Дресс-код", "Dress code", "textarea"],
  ["content.venueName", "Название места", "Venue name", "text"],
  ["content.venueAddress", "Адрес", "Address", "text"],
  ["content.venueNote", "Примечание о месте", "Venue note", "textarea"],
] as const satisfies readonly (readonly [TextPath, string, string, string])[];

function read(project: ProjectDto): Values {
  if (
    project.templateVersionId !== "warm-portrait-v1" ||
    !("paletteWomen" in project.content)
  ) {
    throw new Error(
      "Unexpected invitation schema for the Warm Portrait editor",
    );
  }
  return { title: project.title, content: project.content };
}

export function WarmPortraitEditor({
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
  const schedule = useFieldArray({ control, name: "content.schedule" });
  const contacts = useFieldArray({ control, name: "content.contacts" });
  const photo = useWatch({ control, name: "content.photo.mediaId" });
  const current = useWatch({ control });
  const palette = useWatch({ control, name: "content.paletteWomen" });
  const setPalette = (colors: string[]) =>
    setValue("content.paletteWomen", colors, { shouldDirty: true });
  const menPalette = useWatch({ control, name: "content.paletteMen" });
  const setMenPalette = (colors: string[]) =>
    setValue("content.paletteMen", colors, { shouldDirty: true });
  const missing = warmPortraitMissingFields(
    current.title ?? "",
    {
      firstName: current.content?.firstName ?? "",
      secondName: current.content?.secondName ?? "",
      date: current.content?.date ?? "",
      blocks: { schedule: current.content?.blocks?.schedule ?? true },
      schedule: (current.content?.schedule ?? []).map((row) => ({
        time: row?.time ?? "",
        description: row?.description ?? "",
      })),
    },
    ru ? "ru" : "en",
  );
  const rejected = new Set(editor.error?.fields.map(({ path }) => path));
  const error = (name: TextPath) =>
    getFieldState(name, formState).error?.message ??
    (rejected.has(name) ? t("invalid") : undefined);

  return (
    <DraftEditorForm editor={editor}>
      <Text>
        {ru
          ? "Поля со звёздочкой нужны для публикации. Черновик можно сохранить в любой момент."
          : "Fields marked with an asterisk are required to publish. You can save the draft at any time."}
      </Text>
      {missing.length > 0 && (
        <div>
          <Text fw={600}>
            {ru ? "До публикации заполните" : "Complete before publishing"}
          </Text>
          <ul>
            {missing.map((label) => (
              <li key={label}>{label}</li>
            ))}
          </ul>
        </div>
      )}
      <NativeSelect
        label={ru ? "Язык приглашения" : "Invitation language"}
        data={[
          { value: "ru", label: "Русский" },
          { value: "en", label: "English" },
        ]}
        {...register("content.locale")}
      />
      <fieldset>
        <legend>{ru ? "Разделы приглашения" : "Invitation sections"}</legend>
        <Stack>
          {blocks.map(([key, ruLabel, enLabel]) => (
            <label key={key}>
              <input type="checkbox" {...register(`content.blocks.${key}`)} />{" "}
              {ru ? ruLabel : enLabel}
            </label>
          ))}
        </Stack>
      </fieldset>
      {fields.map(([name, labelRu, labelEn, kind]) => {
        const props = {
          ...register(name),
          label: ru ? labelRu : labelEn,
          error: error(name),
        };
        return kind === "textarea" ? (
          <Textarea key={name} {...props} rows={3} resize="vertical" />
        ) : (
          <TextInput
            key={name}
            {...props}
            type={kind}
            withAsterisk={
              name === "title" ||
              name === "content.firstName" ||
              name === "content.secondName" ||
              name === "content.date"
            }
          />
        );
      })}
      <fieldset>
        <legend>{ru ? "Расписание" : "Schedule"}</legend>
        <Text size="sm">
          {ru
            ? "Расписание необязательно. У каждого добавленного пункта заполните время и описание или удалите пункт."
            : "The schedule is optional. Fill in the time and description for each entry or remove it."}
        </Text>
        <Stack>
          {schedule.fields.map((stage, index) => (
            <fieldset key={stage.id}>
              <legend>
                {ru ? "Пункт" : "Entry"} {index + 1}
              </legend>
              <TextInput
                withAsterisk
                type="time"
                label={ru ? "Время" : "Time"}
                error={error(`content.schedule.${index}.time`)}
                {...register(`content.schedule.${index}.time`)}
              />
              <Textarea
                withAsterisk
                label={ru ? "Описание" : "Description"}
                error={error(`content.schedule.${index}.description`)}
                {...register(`content.schedule.${index}.description`)}
              />
              <Button
                type="button"
                variant="subtle"
                onClick={() => schedule.remove(index)}
              >
                {ru ? "Удалить пункт" : "Remove entry"}
              </Button>
            </fieldset>
          ))}
          <Button
            type="button"
            variant="light"
            disabled={schedule.fields.length >= 5}
            onClick={() => schedule.append({ time: "", description: "" })}
          >
            {ru ? "Добавить пункт" : "Add entry"}
          </Button>
        </Stack>
      </fieldset>
      <fieldset>
        <legend>{ru ? "Палитра дресс-кода" : "Dress-code palette"}</legend>
        <Stack>
          {palette.map((color, index) => (
            <TextInput
              type="color"
              key={index}
              label={`${ru ? "Цвет" : "Colour"} ${index + 1}`}
              value={color}
              onChange={(event) => {
                const nextColor = event.currentTarget.value;
                setPalette(
                  palette.map((previous, position) =>
                    position === index ? nextColor : previous,
                  ),
                );
              }}
            />
          ))}
          {rejected.has("content.paletteWomen") && (
            <Text role="alert">{t("invalid")}</Text>
          )}
          <Button
            type="button"
            variant="light"
            disabled={palette.length >= 5}
            onClick={() => setPalette([...palette, "#78907a"])}
          >
            {ru ? "Добавить цвет" : "Add colour"}
          </Button>
          {palette.length > 0 && (
            <Button
              type="button"
              variant="subtle"
              onClick={() => setPalette(palette.slice(0, -1))}
            >
              {ru ? "Удалить последний цвет" : "Remove last colour"}
            </Button>
          )}
        </Stack>
      </fieldset>
      <fieldset>
        <legend>{ru ? "Мужская палитра" : "Men’s palette"}</legend>
        <Stack>
          {menPalette.map((color, index) => (
            <TextInput
              type="color"
              key={index}
              label={`${ru ? "Цвет" : "Colour"} ${index + 1}`}
              value={color}
              onChange={(event) => {
                const nextColor = event.currentTarget.value;
                setMenPalette(
                  menPalette.map((previous, position) =>
                    position === index ? nextColor : previous,
                  ),
                );
              }}
            />
          ))}
          {rejected.has("content.paletteMen") && (
            <Text role="alert">{t("invalid")}</Text>
          )}
          <Button
            type="button"
            variant="light"
            disabled={menPalette.length >= 2}
            onClick={() => setMenPalette([...menPalette, "#78907a"])}
          >
            {ru ? "Добавить цвет" : "Add colour"}
          </Button>
          {menPalette.length > 0 && (
            <Button
              type="button"
              variant="subtle"
              onClick={() => setMenPalette(menPalette.slice(0, -1))}
            >
              {ru ? "Удалить последний цвет" : "Remove last colour"}
            </Button>
          )}
        </Stack>
      </fieldset>
      <fieldset>
        <legend>{ru ? "Контакты" : "Contacts"}</legend>
        <Stack>
          {contacts.fields.map((contact, index) => (
            <fieldset key={contact.id}>
              <legend>
                {ru ? "Контакт" : "Contact"} {index + 1}
              </legend>
              <TextInput
                label={ru ? "Имя" : "Name"}
                error={error(`content.contacts.${index}.name`)}
                {...register(`content.contacts.${index}.name`)}
              />
              <TextInput
                label={ru ? "Телефон" : "Phone"}
                type="tel"
                error={error(`content.contacts.${index}.phone`)}
                {...register(`content.contacts.${index}.phone`)}
              />
              <Button
                type="button"
                variant="subtle"
                onClick={() => contacts.remove(index)}
              >
                {ru ? "Удалить контакт" : "Remove contact"}
              </Button>
            </fieldset>
          ))}
          <Button
            type="button"
            disabled={contacts.fields.length >= 4}
            onClick={() => contacts.append({ name: "", phone: "" })}
          >
            {ru ? "Добавить контакт" : "Add contact"}
          </Button>
        </Stack>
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
