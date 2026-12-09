import { createSlice } from "@reduxjs/toolkit";
import { readStoredSession } from "../../../services/auth.service";

const existing = typeof window !== "undefined" ? readStoredSession() : null;

const initialState = {
  authenticated: Boolean(existing?.authenticated),
  user: existing?.user || null,
  role: existing?.role || "admin",
  roleLabel: existing?.roleLabel || "Administrator / Nodal Officer",
  token: existing?.token || null
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setAuthSession(state, action) {
      const s = action.payload;
      state.authenticated = Boolean(s?.authenticated);
      state.user = s?.user || null;
      state.role = s?.role || "admin";
      state.roleLabel = s?.roleLabel || "Administrator / Nodal Officer";
      state.token = s?.token || null;
    },
    clearAuthSession(state) {
      state.authenticated = false;
      state.user = null;
      state.role = "admin";
      state.roleLabel = "Administrator / Nodal Officer";
      state.token = null;
    }
  }
});

export const { setAuthSession, clearAuthSession } = authSlice.actions;
export default authSlice.reducer;
