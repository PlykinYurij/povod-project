// @vitest-environment jsdom
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import type { ProjectDto, SaveProjectDraftDto } from "@shared/api";
import ru from "@shared/i18n/ru.json";
import { setupIdentityTest } from "@shared/lib/testing/setup-identity-test";
import { GreenGardenEditor } from "./green-garden-editor";

const { show } = setupIdentityTest();

test("saves editable schedule and palette changes through the assisted draft access", async () => {
  const project: ProjectDto = {
    id: "f729d400-0942-4633-9bc7-f33ffe78c422",
    templateVersionId: "green-garden-v1",
    title: "Приглашение",
    revision: 3,
    createdAt: "2026-11-21T00:00:00.000Z",
    updatedAt: "2026-11-21T00:00:00.000Z",
    firstPublishedAt: null,
    canEditDraft: true,
    content: {
      locale: "ru",
      firstName: "Лида",
      secondName: "Роман",
      date: "2027-09-11",
      greeting: "",
      message: "",
      schedule: [],
      dressText: "",
      palette: ["#6b8f6e"],
      gifts: "",
      photo: { mediaId: null, alt: "" },
    },
  };
  const save = vi.fn(async (input: SaveProjectDraftDto) => ({
    ...project,
    ...input,
    revision: 4,
  }));
  const onProject = vi.fn();
  show(
    <GreenGardenEditor
      project={project}
      access={{ save, onProject, load: async () => project }}
    />,
  );

  fireEvent.change(screen.getByLabelText(/^Первое имя/), {
    target: { value: "Алиса" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Добавить пункт" }));
  expect(screen.getByText("Расписание, пункт 1 — описание")).toBeTruthy();
  fireEvent.change(screen.getByLabelText(/^Время/), {
    target: { value: "18:00" },
  });
  fireEvent.change(
    screen.getByLabelText(/^Описание/, { selector: "textarea" }),
    {
      target: { value: "Ужин" },
    },
  );
  expect(screen.queryByText("Расписание, пункт 1 — описание")).toBeNull();
  fireEvent.click(
    screen.getByRole("button", { name: "Удалить последний цвет" }),
  );
  fireEvent.click(screen.getByRole("button", { name: ru.DraftEditor.save }));

  await waitFor(() => expect(onProject).toHaveBeenCalledOnce());
  expect(save).toHaveBeenCalledWith(
    {
      title: project.title,
      expectedRevision: 3,
      content: {
        ...project.content,
        firstName: "Алиса",
        schedule: [{ time: "18:00", description: "Ужин" }],
        palette: [],
      },
    },
    expect.anything(),
  );
  expect(screen.getByLabelText<HTMLInputElement>(/^Первое имя/).value).toBe(
    "Алиса",
  );
});
