import { describe, expect, it } from "vitest";
import filterReducer, {
  resetFilters,
  setDistrict,
  setUlb,
  setWard
} from "../src/lib/redux/slices/filterSlice";

describe("filterSlice", () => {
  it("cascades resets when district or ulb changes", () => {
    let state = filterReducer(undefined, setDistrict("12"));
    expect(state.district).toBe("12");

    state = filterReducer(state, setUlb("1201"));
    expect(state.ulb).toBe("1201");

    state = filterReducer(state, setWard("5"));
    expect(state.ward).toBe("5");

    // Changing district clears ulb & ward
    state = filterReducer(state, setDistrict("15"));
    expect(state.district).toBe("15");
    expect(state.ulb).toBe("");
    expect(state.ward).toBe("");

    state = filterReducer(state, resetFilters());
    expect(state).toMatchObject({ district: "", ulb: "", ward: "" });
  });
});
