import type { Feedback } from "@/core/feedback";
import { useEffect } from "react";
import { getExpenseErrorMessage } from "../../errors";

export function useExpenseErrorToast(error: unknown, feedback: Feedback) {
  useEffect(() => {
    if (error) feedback.showError(getExpenseErrorMessage(error));
  }, [error, feedback]);
}
