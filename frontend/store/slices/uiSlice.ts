import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import { GEMINI_MODELS } from "@/lib/models";

export type UiState = {
  selectedModel: string;
  threadId: string | null;
};

const initialState: UiState = {
  selectedModel: GEMINI_MODELS[0].id,
  threadId: null,
};

export const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    setSelectedModel(state, action: PayloadAction<string>) {
      state.selectedModel = action.payload;
    },
    setThreadId(state, action: PayloadAction<string | null>) {
      state.threadId = action.payload;
    },
  },
});

export const { setSelectedModel, setThreadId } = uiSlice.actions;
