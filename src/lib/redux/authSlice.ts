import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

type AuthState = {
  accessToken: string | null;
  refreshToken: string | null;
  email: string | null;
};

function readLs(key: string): string | null {
  try {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeLs(key: string, value: string) {
  try {
    if (typeof window === "undefined") return;
    localStorage.setItem(key, value);
  } catch {
    /* navigateur privé, worker, quota… */
  }
}

function clearLs(keys: string[]) {
  try {
    if (typeof window === "undefined") return;
    keys.forEach((k) => localStorage.removeItem(k));
  } catch {
    /* idem */
  }
}

const initialState: AuthState = {
  accessToken: readLs("access_token"),
  refreshToken: readLs("refresh_token"),
  email: readLs("email"),
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setCredentials(
      state,
      action: PayloadAction<{ access: string; refresh: string; email: string }>,
    ) {
      state.accessToken = action.payload.access;
      state.refreshToken = action.payload.refresh;
      state.email = action.payload.email;
      writeLs("access_token", action.payload.access);
      writeLs("refresh_token", action.payload.refresh);
      writeLs("email", action.payload.email);
    },
    logout(state) {
      state.accessToken = null;
      state.refreshToken = null;
      state.email = null;
      clearLs(["access_token", "refresh_token", "email"]);
    },
  },
});

export const { setCredentials, logout } = authSlice.actions;
export default authSlice.reducer;
