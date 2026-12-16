import type { Feedback } from "@/app/feedback";
import { useEffect } from "react";
import { getExpenseErrorMessage } from "../../errors";

export function useExpenseErrorToast(error: unknown, feedback: Feedback) {
  useEffect(() => {
    if (error) feedback.showError(getExpenseErrorMessage(error));
  }, [error, feedback]);
}
