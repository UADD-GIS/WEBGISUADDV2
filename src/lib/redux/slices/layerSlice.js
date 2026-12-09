import { createSlice } from "@reduxjs/toolkit";
import { GIS_LAYERS } from "../../../constants/gisServices";

const initialChecked = {};
GIS_LAYERS.forEach((group) => {
  (group.layers || []).forEach((layer) => {
    if (layer.visible) {
      const key = `${String(group.url || "").replace(/\/$/, "")}|${layer.id}`;
      initialChecked[key] = true;
    }
  });
});

const initialState = {
  checkedLayers: initialChecked,
  searchQuery: "",
  layerCounts: {}, // key -> { title, group, url, id, count, loading }
  activeTableLayerKey: null
};

const layerSlice = createSlice({
  name: "layers",
  initialState,
  reducers: {
    toggleLayer(state, action) {
      const { key, checked } = action.payload;
      if (checked) {
        state.checkedLayers[key] = true;
      } else {
        delete state.checkedLayers[key];
        delete state.layerCounts[key];
      }
    },
    setLayerChecked(state, action) {
      const { key, checked } = action.payload;
      if (checked) {
        state.checkedLayers[key] = true;
      } else {
        delete state.checkedLayers[key];
        delete state.layerCounts[key];
      }
    },
    clearAllLayers(state) {
      state.checkedLayers = {};
      state.layerCounts = {};
      state.activeTableLayerKey = null;
    },
    setLayerSearchQuery(state, action) {
      state.searchQuery = action.payload || "";
    },
    setLayerCountEntry(state, action) {
      const { key, entry } = action.payload;
      state.layerCounts[key] = entry;
    },
    setActiveTableLayerKey(state, action) {
      state.activeTableLayerKey = action.payload || null;
    }
  }
});

export const {
  toggleLayer,
  setLayerChecked,
  clearAllLayers,
  setLayerSearchQuery,
  setLayerCountEntry,
  setActiveTableLayerKey
} = layerSlice.actions;
export default layerSlice.reducer;
