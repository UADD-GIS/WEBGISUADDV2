import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  leftSidebarCollapsed: false,
  activeRightTool: "statistics", // statistics | propertyExplorer | identifyNew | landScrutiny | gisQuery | flood
  misDashboardOpen: false,
  misMapPopup: { open: false, url: "", layerId: null, title: "" },
  waterScadaOpen: false,
  mapPrintOpen: false,
  dataGridOpen: false,
  dataGridMaximized: false,
  chatOpen: false
};

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    toggleLeftSidebar(state) {
      state.leftSidebarCollapsed = !state.leftSidebarCollapsed;
    },
    setActiveRightTool(state, action) {
      state.activeRightTool = action.payload || "statistics";
    },
    setMisDashboardOpen(state, action) {
      state.misDashboardOpen = Boolean(action.payload);
    },
    openMisMapPopup(state, action) {
      state.misMapPopup = { open: true, ...action.payload };
    },
    closeMisMapPopup(state) {
      state.misMapPopup = { open: false, url: "", layerId: null, title: "" };
    },
    setWaterScadaOpen(state, action) {
      state.waterScadaOpen = Boolean(action.payload);
    },
    setMapPrintOpen(state, action) {
      state.mapPrintOpen = Boolean(action.payload);
    },
    setDataGridOpen(state, action) {
      state.dataGridOpen = Boolean(action.payload);
    },
    toggleDataGridMaximized(state) {
      state.dataGridMaximized = !state.dataGridMaximized;
    },
    setChatOpen(state, action) {
      state.chatOpen = Boolean(action.payload);
    }
  }
});

export const {
  toggleLeftSidebar,
  setActiveRightTool,
  setMisDashboardOpen,
  openMisMapPopup,
  closeMisMapPopup,
  setWaterScadaOpen,
  setMapPrintOpen,
  setDataGridOpen,
  toggleDataGridMaximized,
  setChatOpen
} = uiSlice.actions;
export default uiSlice.reducer;
