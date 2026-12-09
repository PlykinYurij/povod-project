// @vitest-environment jsdom
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import ru from "@shared/i18n/ru.json";
import { setupIdentityTest } from "@shared/lib/testing/setup-identity-test";
import { AdminPublishAction } from "./admin-publish-action";
import { ApiRequestError } from "@shared/api";

const api = vi.hoisted(() => ({
  getProject: vi.fn(),
  publishAdminProject: vi.fn(),
}));
vi.mock("@shared/api", async (real) => ({
  ...(await real<typeof import("@shared/api")>()),
  ...api,
}));

const { show } = setupIdentityTest();

test("publishes the latest project revision with one click", async () => {
  api.getProject.mockResolvedValue({ revision: 6 });
  api.publishAdminProject.mockResolvedValue({
    url: "https://olive.example.test/",
  });
  const refresh = vi.fn();
  show(<AdminPublishAction projectId="demo" canPublish refresh={refresh} />);

  await userEvent.type(
    screen.getByLabelText(ru.AdminPublish.slug),
    "olive-day",
  );
  await userEvent.click(
    screen.getByRole("button", { name: ru.AdminPublish.submit }),
  );

  expect(api.getProject).toHaveBeenCalledWith("demo");
  expect(api.publishAdminProject).toHaveBeenCalledExactlyOnceWith("demo", {
    expectedProjectRevision: 6,
    slug: "olive-day",
  });
  expect(
    (
      await screen.findByRole("link", { name: ru.AdminPublish.open })
    ).getAttribute("href"),
  ).toBe("https://olive.example.test/");
  expect(refresh).toHaveBeenCalledTimes(1);
});

test("shows the saved guest link on a fresh render without a publish button", () => {
  show(
    <AdminPublishAction
      projectId="demo"
      canPublish={false}
      publicationUrl="https://olive.example.test/"
      refresh={vi.fn()}
    />,
  );

  expect(
    screen
      .getByRole("link", { name: ru.AdminPublish.open })
      .getAttribute("href"),
  ).toBe("https://olive.example.test/");
  expect(
    screen.queryByRole("button", { name: ru.AdminPublish.submit }),
  ).toBeNull();
  expect(
    screen.getByRole("button", { name: ru.AdminPublish.copy }),
  ).toBeTruthy();
});

test("names the schedule field rejected by publication validation", async () => {
  api.getProject.mockResolvedValue({ revision: 3 });
  api.publishAdminProject.mockRejectedValue(
    new ApiRequestError(422, "VALIDATION_FAILED", [
      { path: "content.schedule.3.description", code: "REQUIRED" },
    ]),
  );
  show(<AdminPublishAction projectId="demo" canPublish refresh={vi.fn()} />);
  await userEvent.type(
    screen.getByLabelText(ru.AdminPublish.slug),
    "garden-day",
  );
  await userEvent.click(
    screen.getByRole("button", { name: ru.AdminPublish.submit }),
  );
  expect(
    await screen.findByText("Расписание, пункт 4 — описание"),
  ).toBeTruthy();
  expect(
    screen.getByRole("link", { name: "Открыть редактор" }).getAttribute("href"),
  ).toBe("/projects/demo/edit");
});
