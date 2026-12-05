// @vitest-environment jsdom

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CategoryPicker } from "./category-picker";

describe("CategoryPicker", () => {
  it("shares the selected category between controls and the catalog link", () => {
    render(
      <CategoryPicker
        categories={[
          { id: "wedding", title: "Wedding" },
          { id: "birthday", title: "Birthday" },
        ]}
        label="Event category"
        action="Browse templates"
      />,
    );

    const select = screen.getByRole<HTMLSelectElement>("combobox");
    const link = screen.getByRole("link", { name: "Browse templates" });
    expect(select.value).toBe("wedding");

    fireEvent.click(screen.getByRole("radio", { name: "Birthday" }));
    expect(select.value).toBe("birthday");
    expect(link.getAttribute("href")).toBe("/templates?category=birthday");

    fireEvent.change(select, { target: { value: "wedding" } });
    expect(
      screen.getByRole<HTMLInputElement>("radio", { name: "Wedding" }).checked,
    ).toBe(true);
    expect(link.getAttribute("href")).toBe("/templates?category=wedding");
  });
});
