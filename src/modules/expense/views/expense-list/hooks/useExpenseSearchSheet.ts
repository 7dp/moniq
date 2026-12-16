import BottomSheet, {
  BottomSheetTextInput,
  type SNAP_POINT_TYPE,
} from "@gorhom/bottom-sheet";
import { useMemo, useRef, useState, type ElementRef } from "react";
import { Keyboard } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useExpenseSearch } from "./useExpenseSearch";

type Params = {
  search: (query: string) => Promise<void>;
  dateRangeStart: string;
  dateRangeEnd: string;
};

export function useExpenseSearchSheet(params: Params) {
  const { bottom } = useSafeAreaInsets();
  const searchSheetRef = useRef<BottomSheet>(null);
  const searchInputRef = useRef<ElementRef<typeof BottomSheetTextInput>>(null);
  const [searchSheetIndex, setSearchSheetIndex] = useState(0);
  const { searchQuery, setSearchQuery } = useExpenseSearch(params);
  const searchSheetSnapPoints = useMemo(() => [bottom + 40], [bottom]);

  function openSearchSheet() {
    searchSheetRef.current?.expand();
    setTimeout(() => searchInputRef.current?.focus(), 200);
  }

  function closeSearchSheet() {
    if (Keyboard.isVisible()) Keyboard.dismiss();
    searchInputRef.current?.blur();
    searchSheetRef.current?.collapse();
  }

  function handleSearchButtonPress() {
    if (searchSheetIndex === 0) openSearchSheet();
    else closeSearchSheet();
  }

  function handleSearchSheetOnChange(
    index: number,
    _pos: number,
    _type: SNAP_POINT_TYPE,
  ) {
    setSearchSheetIndex(index);
    if (index === 0) {
      if (Keyboard.isVisible()) Keyboard.dismiss();
      searchInputRef.current?.blur();
    }
  }

  return {
    searchSheetRef,
    searchInputRef,
    searchSheetSnapPoints,
    handleSearchSheetOnChange,
    handleSearchButtonPress,
    searchQuery,
    setSearchQuery,
  };
}
