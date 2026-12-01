import { useEffect } from "react";
import { ToastAndroid } from "react-native";
import { getExpenseErrorMessage } from "../../errors";

export function useExpenseErrorToast(error: unknown) {
  useEffect(() => {
    if (!error) return;

    ToastAndroid.show(getExpenseErrorMessage(error), ToastAndroid.LONG);
  }, [error]);
}
