import BottomSheet, { BottomSheetTextInput } from "@gorhom/bottom-sheet";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ElementRef,
} from "react";
import { BackHandler, Keyboard } from "react-native";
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
  const focusTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [searchSheetIndex, setSearchSheetIndex] = useState(0);
  const { searchQuery, setSearchQuery } = useExpenseSearch(params);
  const searchSheetSnapPoints = useMemo(() => [bottom + 40], [bottom]);

  const cancelPendingFocus = useCallback(() => {
    if (focusTimer.current !== null) {
      clearTimeout(focusTimer.current);
      focusTimer.current = null;
    }
  }, []);

  useEffect(() => cancelPendingFocus, [cancelPendingFocus]);

  const dismissSearchKeyboard = useCallback(() => {
    cancelPendingFocus();
    searchInputRef.current?.blur();
    Keyboard.dismiss();
  }, [cancelPendingFocus]);

  const closeSearchSheet = useCallback(() => {
    dismissSearchKeyboard();
    searchSheetRef.current?.collapse();
    setSearchSheetIndex(0);
  }, [dismissSearchKeyboard]);

  function handleSearchButtonPress() {
    if (searchSheetIndex === 0) {
      searchSheetRef.current?.expand();
      cancelPendingFocus();
      focusTimer.current = setTimeout(() => {
        focusTimer.current = null;
        searchInputRef.current?.focus();
      }, 200);
    } else {
      closeSearchSheet();
    }
  }

  function handleSearchSheetOnChange(index: number) {
    setSearchSheetIndex(index);
    if (index === 0) {
      dismissSearchKeyboard();
    }
  }

  useEffect(() => {
    if (searchSheetIndex === 0) return;
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        closeSearchSheet();
        return true;
      }
    );
    return () => subscription.remove();
  }, [closeSearchSheet, searchSheetIndex]);

  return {
    searchSheetRef,
    searchInputRef,
    searchSheetSnapPoints,
    closeSearchSheet,
    handleSearchSheetOnChange,
    handleSearchButtonPress,
    searchQuery,
    setSearchQuery,
  };
}
