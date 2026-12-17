import { useState } from "react";

export function useExpenseSheets() {
  const [mainSheetIndex, setMainSheetIndex] = useState(0);
  const [dayDetailSheetIndex, setDayDetailSheetIndex] = useState(0);

  function openSheet() {
    // ModalBottomSheet places the newly opened editor above day detail.
    // Keep day detail mounted so dismissing the editor restores its list.
    setMainSheetIndex(1);
  }

  function openDayDetailSheet() {
    setDayDetailSheetIndex(1);
  }

  return {
    mainSheetIndex,
    dayDetailSheetIndex,
    setMainSheetIndex,
    setDayDetailSheetIndex,
    openSheet,
    openDayDetailSheet,
  };
}
