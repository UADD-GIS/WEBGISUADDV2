// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import SearchableSelect from "../src/components/common/SearchableSelect";

describe("SearchableSelect", () => {
  it("renders skeleton loader while loading", () => {
    const html = renderToStaticMarkup(
      <SearchableSelect
        id="districtFilter"
        loading={true}
        allOptionLabel="All Districts"
        onChange={vi.fn()}
      />
    );
    expect(html).toContain("garud-skeleton");
  });

  it("renders selected option label when value matches", () => {
    const html = renderToStaticMarkup(
      <SearchableSelect
        id="districtFilter"
        value="444"
        options={[
          { value: "444", label: "Bhopal" },
          { value: "439", label: "Indore" }
        ]}
        allOptionLabel="All Districts"
        onChange={vi.fn()}
      />
    );
    expect(html).toContain("Bhopal");
    expect(html).toContain("garud-ss-clear");
  });
});
