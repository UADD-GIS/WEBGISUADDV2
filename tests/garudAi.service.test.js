import { describe, expect, it } from "vitest";
import { createGarudEngine, formatGarudResponseHtml } from "../src/services/garudAi.service";

describe("garudAi.service", () => {
  it("formats engine responses to clean HTML instead of [object Object]", () => {
    const html = formatGarudResponseHtml({
      type: "result",
      op: "count",
      layer: { title: "Total MIS Properties", group: "Property MIS Info" },
      area: "Bhopal (ULB)",
      areaFrom: "sawal se",
      count: 125430,
      filters: [],
      notes: []
    });

    expect(html).not.toContain("[object Object]");
    expect(html).toContain("Total MIS Properties");
    expect(html).toContain("1,25,430");
    expect(html).toContain("Bhopal (ULB)");
  });

  it("handles mocked ArcGIS queries end-to-end", async () => {
    const mockFetch = async (url, init) => {
      const body = String(init?.body || "");
      // District metadata
      if (url.endsWith("/3")) {
        return {
          ok: true,
          json: async () => ({
            fields: [
              { name: "districtname", type: "esriFieldTypeString" },
              { name: "dist_cd", type: "esriFieldTypeString" }
            ]
          })
        };
      }
      // District features
      if (url.endsWith("/3/query")) {
        return {
          ok: true,
          json: async () => ({
            features: [{ attributes: { districtname: "Bhopal", dist_cd: "32" } }]
          })
        };
      }
      // ULB metadata
      if (url.endsWith("/94")) {
        return {
          ok: true,
          json: async () => ({
            fields: [
              { name: "ulbname", type: "esriFieldTypeString" },
              { name: "ulb_cd", type: "esriFieldTypeString" },
              { name: "dist_cd", type: "esriFieldTypeString" }
            ]
          })
        };
      }
      // ULB features
      if (url.endsWith("/94/query")) {
        return {
          ok: true,
          json: async () => ({
            features: [{ attributes: { ulbname: "Bhopal Municipal Corporation", ulb_cd: "802312", dist_cd: "32" } }]
          })
        };
      }
      // Property info layer metadata
      if (url.includes("property_info/MapServer/1") && !url.endsWith("/query")) {
        return {
          ok: true,
          json: async () => ({
            fields: [
              { name: "dist_cd", type: "esriFieldTypeString" },
              { name: "ulb_cd", type: "esriFieldTypeString" }
            ]
          })
        };
      }
      // Property count query
      if (url.includes("property_info/MapServer/1/query") && body.includes("returnCountOnly=true")) {
        return { ok: true, json: async () => ({ count: 4200 }) };
      }
      return { ok: true, json: async () => ({ features: [] }) };
    };

    const engine = createGarudEngine({ fetch: mockFetch });
    const res = await engine.ask("Bhopal district total properties");
    expect(res.type).toBe("result");
    expect(res.count).toBe(4200);

    const html = formatGarudResponseHtml(res);
    expect(html).toContain("4,200");
    expect(html).toContain("Bhopal District");
  });
});
