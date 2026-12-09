// @vitest-environment jsdom
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import ru from "@shared/i18n/ru.json";
import { setupIdentityTest } from "@shared/lib/testing/setup-identity-test";
import { AccountProjects } from "./account-projects";

const api = vi.hoisted(() => ({
  useGetProjects: vi.fn(),
  useGetAdminAccess: vi.fn(),
  unpublishAdminProject: vi.fn(),
  resumeAdminProject: vi.fn(),
}));
vi.mock("@shared/api", async (real) => ({
  ...(await real<typeof import("@shared/api")>()),
  ...api,
}));

const { show } = setupIdentityTest();
const project = {
  id: "00000000-0000-4000-8000-000000000001",
  title: "Test invitation",
  canEditDraft: false,
  firstPublishedAt: "2026-12-08T10:00:00Z",
  publicationUrl: "https://olive.example.test/",
  publicationControl: { projectRevision: 4, publicationVersion: 2 },
};

test("admin can hide a published project and the refreshed row loses its guest link", async () => {
  api.useGetAdminAccess.mockReturnValue({
    isSuccess: true,
    data: { role: "ADMIN" },
  });
  let published = true;
  const refetch = vi.fn(async () => {
    published = false;
  });
  api.useGetProjects.mockImplementation(() => ({
    isSuccess: true,
    data: {
      items: [
        published
          ? project
          : {
              ...project,
              publicationUrl: undefined,
              publicationControl: undefined,
              publicationResumeControl: {
                projectRevision: 4,
                publicationVersion: 3,
              },
            },
      ],
    },
    refetch,
  }));
  api.unpublishAdminProject.mockResolvedValue({});
  const view = show(<AccountProjects />);
  const user = userEvent.setup();

  await user.click(
    screen.getByRole("button", { name: ru.AdminUnpublish.title }),
  );
  await user.selectOptions(
    await screen.findByLabelText(ru.AdminUnpublish.mode),
    "PAUSE_PERIOD",
  );
  await user.type(
    screen.getByLabelText(ru.AdminUnpublish.reason),
    "Updated event details",
  );
  await user.click(
    screen.getByRole("button", { name: ru.AdminUnpublish.confirm }),
  );

  expect(api.unpublishAdminProject).toHaveBeenCalledWith(
    project.id,
    {
      mode: "PAUSE_PERIOD",
      reason: "Updated event details",
      expectedProjectRevision: 4,
      expectedPublicationVersion: 2,
    },
    expect.anything(),
  );
  expect(refetch).toHaveBeenCalledWith({ throwOnError: true });
  view.unmount();
  show(<AccountProjects />);
  expect(screen.queryByRole("link", { name: ru.AdminPublish.open })).toBeNull();
  expect(
    screen.queryByRole("button", { name: ru.AdminUnpublish.title }),
  ).toBeNull();
  api.resumeAdminProject.mockResolvedValue({});
  await user.click(screen.getByRole("button", { name: ru.AdminResume.title }));
  await user.click(
    await screen.findByRole("button", { name: ru.AdminResume.confirm }),
  );
  expect(api.resumeAdminProject).toHaveBeenCalledWith(
    project.id,
    { expectedProjectRevision: 4, expectedPublicationVersion: 3 },
    expect.anything(),
  );
});

test("ordinary owners do not get an unpublish action", () => {
  api.useGetAdminAccess.mockReturnValue({ data: undefined });
  api.useGetProjects.mockReturnValue({
    isSuccess: true,
    data: { items: [project] },
  });
  show(<AccountProjects />);
  expect(
    screen.queryByRole("button", { name: ru.AdminUnpublish.title }),
  ).toBeNull();
});
