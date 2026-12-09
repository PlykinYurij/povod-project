// @vitest-environment jsdom
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { saveProjectDraft, type ProjectDto } from "@shared/api";
import ru from "@shared/i18n/ru.json";
import { setupIdentityTest } from "@shared/lib/testing/setup-identity-test";
import { OliveLetterEditor } from "./olive-letter-editor";

vi.mock("@shared/api", async (load) => ({
  ...(await load<typeof import("@shared/api")>()),
  saveProjectDraft: vi.fn(),
}));

const { show } = setupIdentityTest();

test("saves the authored couple and stage visibility for the current revision", async () => {
  const project: ProjectDto = {
    id: "f729d400-0942-4633-9bc7-f33ffe78c422",
    templateVersionId: "olive-letter-v1",
    title: "Приглашение",
    revision: 3,
    createdAt: "2026-11-21T00:00:00.000Z",
    updatedAt: "2026-11-21T00:00:00.000Z",
    firstPublishedAt: null,
    canEditDraft: true,
    content: {
      locale: "ru",
      letter_1: "Л",
      letter_2: "Р",
      name_1: "Лида",
      name_2: "Роман",
      date: "2027-09-11",
      invitation_text: "",
      welcome_text: "",
      greeting: "",
      message: "",
      signOff: "",
      guestArrivalTime: "16:00",
      venue: "Парк",
      mapUrl: "",
      programTitle: "Программа",
      program: [
        {
          id: "dancing",
          enabled: true,
          time: "20:00",
          title: "Танцы",
          description: "Музыка",
        },
      ],
      dressTitle: "",
      dressText: "",
      palette: ["#eee8df", "#cfcdbb", "#929477", "#464b36"],
      giftsTitle: "",
      giftsText: "",
      photo: { mediaId: null, alt: "" },
    },
  };
  const save = vi.mocked(saveProjectDraft);
  save.mockImplementation(async (_id, input) => ({
    ...project,
    ...input,
    revision: 4,
  }));
  show(<OliveLetterEditor project={project} />);
  fireEvent.change(screen.getByLabelText("Первое имя"), {
    target: { value: "Алиса" },
  });
  fireEvent.click(screen.getByRole("checkbox", { name: "Показывать" }));
  fireEvent.click(screen.getByRole("button", { name: ru.DraftEditor.save }));

  await waitFor(() =>
    expect(save).toHaveBeenCalledWith(
      project.id,
      {
        title: project.title,
        expectedRevision: 3,
        content: {
          ...project.content,
          name_1: "Алиса",
          program: [
            {
              id: "dancing",
              enabled: false,
              time: "20:00",
              title: "Танцы",
              description: "Музыка",
            },
          ],
        },
      },
      expect.anything(),
    ),
  );
});
