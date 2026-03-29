import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";

const TOKEN_KEY = "auth_token";

export type AuthState = {
  token: string | null;
};

const initialState: AuthState = {
  token: null,
};

export const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setToken(state, action: PayloadAction<string | null>) {
      state.token = action.payload;
      if (typeof window !== "undefined") {
        if (action.payload) localStorage.setItem(TOKEN_KEY, action.payload);
        else localStorage.removeItem(TOKEN_KEY);
      }
    },
    hydrateAuth(state) {
      if (typeof window === "undefined") return;
      const t = localStorage.getItem(TOKEN_KEY);
      if (t) state.token = t;
    },
  },
});

export const { setToken, hydrateAuth } = authSlice.actions;
