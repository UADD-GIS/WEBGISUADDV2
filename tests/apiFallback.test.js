import { afterEach, describe, expect, it, vi } from "vitest";
import {
  apiClient,
  arcgisQuery,
  buildServiceCandidates,
  getFallbackServiceUrl
} from "../src/services/api";

describe("api service fallback", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("maps primary GIS URLs to secondary fallback URLs", () => {
    const primary = "https://mpurbangis.in/server/rest/services/temp_n/urbangis_temp/MapServer";
    const fallback = getFallbackServiceUrl(primary);
    expect(fallback).toBe(
      "https://urbangis.mp.gov.in/server/rest/services/temp_n/urbangis_temp/MapServer"
    );
    expect(buildServiceCandidates(primary)).toEqual([primary, fallback]);
  });

  it("falls back to GET and then secondary host when primary POST fails", async () => {
    const postSpy = vi
      .spyOn(apiClient, "post")
      .mockRejectedValueOnce(new Error("Network Error"))
      .mockResolvedValueOnce({
        data: { features: [{ attributes: { dist_cd: "444", districtname: "Bhopal" } }] }
      });

    const getSpy = vi.spyOn(apiClient, "get").mockRejectedValueOnce(new Error("Primary down"));

    const res = await arcgisQuery(
      "https://mpurbangis.in/server/rest/services/temp_n/urbangis_temp/MapServer",
      3,
      { outFields: "districtname,dist_cd", returnGeometry: "false" }
    );

    expect(postSpy).toHaveBeenCalledTimes(2);
    expect(getSpy).toHaveBeenCalledTimes(1);
    expect(postSpy.mock.calls[1][0]).toContain("https://urbangis.mp.gov.in/");
    expect(res.features[0].attributes.districtname).toBe("Bhopal");
  });
});
