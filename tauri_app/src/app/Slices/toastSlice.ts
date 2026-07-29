import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface ToastState {
  show: boolean;
  type: "success" | "error";
  message: string;
}

const initialState: ToastState = {
  show: false,
  type: "success",
  message: "",
};

const toastSlice = createSlice({
  name: "toast",
  initialState,
  reducers: {
    showToast: (
      state,
      action: PayloadAction<{ type: "success" | "error"; message: string }>
    ) => {
      state.show = true;
      state.type = action.payload.type;
      state.message = action.payload.message;
    },
    hideToast: (state) => {
      state.show = false;
      state.message = "";
    },
  },
});

export const { showToast, hideToast } = toastSlice.actions;
export default toastSlice.reducer;