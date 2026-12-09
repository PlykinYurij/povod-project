"use client";

import { useLocale, useTranslations } from "next-intl";
import {
  useFieldArray,
  useWatch,
  type FieldPathByValue,
} from "react-hook-form";
import type { PhotoSource } from "@entities/project-photo";
import { greenGardenMissingFields } from "@entities/invitation/green-garden-required";
import type { GreenGardenContentDto, ProjectDto } from "@shared/api";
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
import { DraftPhotoField } from "./draft-photo-field";
import { DraftEditorForm } from "./garden-editor";

type Values = { title: string; content: GreenGardenContentDto };
type TextPath = FieldPathByValue<Values, string>;

const fields = [
  ["title", "Название проекта", "Project title", "text"],
  ["content.firstName", "Первое имя", "First name", "text"],
  ["content.secondName", "Второе имя", "Second name", "text"],
  ["content.date", "Дата", "Date", "date"],
  ["content.greeting", "Обращение", "Greeting", "text"],
  ["content.message", "Текст приглашения", "Invitation message", "textarea"],
  ["content.dressText", "Дресс-код", "Dress code", "textarea"],
  ["content.gifts", "Пожелания о подарках", "Gift preferences", "textarea"],
  ["content.photo.alt", "Описание фотографии", "Photo description", "text"],
] as const satisfies readonly (readonly [TextPath, string, string, string])[];

function read(project: ProjectDto): Values {
  if (
    project.templateVersionId !== "green-garden-v1" ||
    !("schedule" in project.content) ||
    "ceremony" in project.content ||
    "venueAddress" in project.content
  ) {
    throw new Error("Unexpected invitation schema for the Green Garden editor");
  }
  return { title: project.title, content: project.content };
}

export function GreenGardenEditor({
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
  const current = useWatch({ control });
  const missing = greenGardenMissingFields(
    current.title ?? "",
    {
      ...read(project).content,
      firstName: current.content?.firstName ?? "",
      secondName: current.content?.secondName ?? "",
      date: current.content?.date ?? "",
      schedule: (current.content?.schedule ?? []).map((row) => ({
        time: row?.time ?? "",
        description: row?.description ?? "",
      })),
    },
    ru ? "ru" : "en",
  );
  const palette = useWatch({ control, name: "content.palette" });
  const photo = useWatch({ control, name: "content.photo.mediaId" });
  const rejected = new Set(editor.error?.fields.map(({ path }) => path));
  const error = (name: TextPath) =>
    getFieldState(name, formState).error?.message ??
    (rejected.has(name) ? t("invalid") : undefined);
  const setPalette = (colors: string[]) =>
    setValue("content.palette", colors, { shouldDirty: true });

  return (
    <DraftEditorForm editor={editor}>
      <Text>
        {ru
          ? "Поля со звёздочкой нужны для публикации. Черновик можно сохранить в любой момент. Фото необязательно."
          : "Fields marked with an asterisk are required to publish. You can save the draft at any time. A photo is optional."}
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
          {rejected.has("content.palette") && (
            <Text role="alert">{t("invalid")}</Text>
          )}
          <Button
            type="button"
            variant="light"
            disabled={palette.length >= 6}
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
