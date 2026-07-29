import React from "react";
import { useSelector, useDispatch } from "react-redux";
import { RootState } from "../app/store";
import { hideToast } from "../app/Slices/toastSlice";
import { SuccessToast } from "./SuccessToast";
import { ErrorToast } from "./ErrorToast";

export const GlobalToast: React.FC = () => {
  const dispatch = useDispatch();
  const { show, type, message } = useSelector((state: RootState) => state.toast);

  if (!show || !message) return null;

  const handleClose = () => {
    dispatch(hideToast());
  };

  return type === "success" ? (
    <SuccessToast message={message} onClose={handleClose} />
  ) : (
    <ErrorToast message={message} onClose={handleClose} />
  );
};