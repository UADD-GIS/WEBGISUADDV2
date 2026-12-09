import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./slices/authSlice";
import filterReducer from "./slices/filterSlice";
import layerReducer from "./slices/layerSlice";
import uiReducer from "./slices/uiSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    filters: filterReducer,
    layers: layerReducer,
    ui: uiReducer
  }
});
