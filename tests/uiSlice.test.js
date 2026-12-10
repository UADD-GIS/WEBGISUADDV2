import { describe, expect, it } from "vitest";
import uiReducer, {
  openMisMapPopup,
  setActiveRightTool,
  setChatOpen,
  setMapPrintOpen,
  setMisDashboardOpen,
  setWaterScadaOpen
} from "../src/lib/redux/slices/uiSlice";

describe("uiSlice", () => {
  it("closes MIS Dashboard when opening another tool or view", () => {
    let state = uiReducer(undefined, setMisDashboardOpen(true));
    expect(state.misDashboardOpen).toBe(true);

    state = uiReducer(state, setActiveRightTool("propertyExplorer"));
    expect(state.misDashboardOpen).toBe(false);
    expect(state.activeRightTool).toBe("propertyExplorer");

    state = uiReducer(state, setMisDashboardOpen(true));
    state = uiReducer(state, setWaterScadaOpen(true));
    expect(state.misDashboardOpen).toBe(false);
    expect(state.waterScadaOpen).toBe(true);

    state = uiReducer(state, setMisDashboardOpen(true));
    expect(state.waterScadaOpen).toBe(false);
    state = uiReducer(state, setMapPrintOpen(true));
    expect(state.misDashboardOpen).toBe(false);
    expect(state.mapPrintOpen).toBe(true);

    state = uiReducer(state, setMisDashboardOpen(true));
    expect(state.mapPrintOpen).toBe(false);
    state = uiReducer(state, setChatOpen(true));
    expect(state.misDashboardOpen).toBe(false);
    expect(state.chatOpen).toBe(true);
  });

  it("keeps MIS Dashboard open when opening layer popup from within MIS Dashboard", () => {
    let state = uiReducer(undefined, setMisDashboardOpen(true));
    state = uiReducer(
      state,
      openMisMapPopup({ url: "https://example.com", layerId: 1, title: "MP State" })
    );
    expect(state.misDashboardOpen).toBe(true);
    expect(state.misMapPopup.open).toBe(true);
  });
});
