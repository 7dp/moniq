import { BottomSheetModal } from "@gorhom/bottom-sheet";
import { useRef, useState } from "react";

type OpenedSheet = {
  main: boolean;
  dayDetail: boolean;
};

export function useExpenseSheets() {
  const bottomSheetRef = useRef<BottomSheetModal>(null);
  const dayDetailSheetRef = useRef<BottomSheetModal>(null);

  const [openedSheet, setOpenedSheet] = useState<OpenedSheet>({
    main: false,
    dayDetail: false,
  });

  function openSheet() {
    bottomSheetRef.current?.present();
  }

  function openDayDetailSheet() {
    dayDetailSheetRef.current?.present();
  }

  function setMainSheetOpen(isOpen: boolean) {
    setOpenedSheet((current) => ({
      ...current,
      main: isOpen,
    }));
  }

  function setDayDetailSheetOpen(isOpen: boolean) {
    setOpenedSheet((current) => ({
      ...current,
      dayDetail: isOpen,
    }));
  }

  return {
    bottomSheetRef,
    dayDetailSheetRef,
    openedSheet,
    openSheet,
    openDayDetailSheet,
    setMainSheetOpen,
    setDayDetailSheetOpen,
  };
}
