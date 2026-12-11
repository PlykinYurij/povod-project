// @vitest-environment jsdom

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { templateCatalogFixture } from "@shared/lib/testing/template-catalog-fixture";
import { CategoryPicker } from "./category-picker";

describe("CategoryPicker", () => {
  it("filters template cards through both controls and preserves their actions", () => {
    const [template] = templateCatalogFixture().items;
    render(
      <CategoryPicker
        categories={[
          { id: "wedding", title: "Wedding" },
          { id: "birthday", title: "Birthday" },
        ]}
        label="Event category"
        templates={[
          { ...template!, title: "Quiet Garden" },
          {
            ...template!,
            templateId: "romantic",
            templateVersionId: "romantic-v1",
            title: "Romantic",
          },
        ]}
        labels={{
          view: "View",
          order: "Order",
          empty: "No templates",
          watercolorRoses: "Watercolor Roses description",
          warmPortrait: "Warm Portrait description",
          romantic: "Romantic description",
        }}
      />,
    );

    expect(screen.getByText("Romantic description")).toBeTruthy();
    const select = screen.getByRole<HTMLSelectElement>("combobox");
    expect(select.value).toBe("wedding");
    expect(
      screen
        .getByRole("link", { name: "View: Quiet Garden" })
        .getAttribute("href"),
    ).toBe("/templates/quiet-garden");
    expect(
      screen
        .getByRole("link", { name: "Order: Quiet Garden" })
        .getAttribute("href"),
    ).toBe("/request-help");

    fireEvent.click(screen.getByRole("radio", { name: "Birthday" }));
    expect(select.value).toBe("birthday");
    expect(screen.getByRole("status").textContent).toBe("No templates");
    expect(screen.queryByRole("heading", { name: "Quiet Garden" })).toBeNull();
    expect(screen.queryByText("Romantic description")).toBeNull();

    fireEvent.change(select, { target: { value: "wedding" } });
    expect(
      screen.getByRole<HTMLInputElement>("radio", { name: "Wedding" }).checked,
    ).toBe(true);
    expect(screen.getByRole("heading", { name: "Quiet Garden" })).toBeTruthy();
  });
});
