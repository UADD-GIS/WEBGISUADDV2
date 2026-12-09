import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  district: "",
  ulb: "",
  ward: "",
  districtsList: [],
  ulbsList: [],
  wardsList: []
};

const filterSlice = createSlice({
  name: "filters",
  initialState,
  reducers: {
    setDistrictsList(state, action) {
      state.districtsList = action.payload || [];
    },
    setUlbsList(state, action) {
      state.ulbsList = action.payload || [];
    },
    setWardsList(state, action) {
      state.wardsList = action.payload || [];
    },
    setDistrict(state, action) {
      state.district = action.payload || "";
      state.ulb = "";
      state.ward = "";
      state.ulbsList = [];
      state.wardsList = [];
    },
    setUlb(state, action) {
      state.ulb = action.payload || "";
      state.ward = "";
      state.wardsList = [];
    },
    setWard(state, action) {
      state.ward = action.payload || "";
    },
    resetFilters(state) {
      state.district = "";
      state.ulb = "";
      state.ward = "";
      state.ulbsList = [];
      state.wardsList = [];
    }
  }
});

export const {
  setDistrictsList,
  setUlbsList,
  setWardsList,
  setDistrict,
  setUlb,
  setWard,
  resetFilters
} = filterSlice.actions;
export default filterSlice.reducer;
