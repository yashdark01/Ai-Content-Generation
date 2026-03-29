import { configureStore } from "@reduxjs/toolkit";
import { api } from "@/store/api";
import { authSlice } from "@/store/slices/authSlice";
import { uiSlice } from "@/store/slices/uiSlice";

export const store = configureStore({
  reducer: {
    [api.reducerPath]: api.reducer,
    auth: authSlice.reducer,
    ui: uiSlice.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(api.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
