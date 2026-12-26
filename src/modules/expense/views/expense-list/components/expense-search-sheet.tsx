import BottomSheet, {
  BottomSheetTextInput,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import type { SharedValue } from "react-native-reanimated";
import { useUnistyles } from "react-native-unistyles";
import { styles } from "../expense-list.styles";
import { SearchButton } from "./search-button";
import type { ExpenseSearchSheetController } from "./useExpenseSearchSheet";

type Props = {
  controller: ExpenseSearchSheetController;
  query: string;
  setQuery: (query: string) => void;
  animatedIndex: SharedValue<number>;
  animatedPosition: SharedValue<number>;
};

export function ExpenseSearchSheet({
  controller,
  query,
  setQuery,
  animatedIndex,
  animatedPosition,
}: Props) {
  const { theme } = useUnistyles();

  function renderSearchHandle() {
    return <SearchButton onPress={controller.handleSearchButtonPress} />;
  }

  return (
    <BottomSheet
      ref={controller.searchSheetRef}
      index={0}
      animatedIndex={animatedIndex}
      animatedPosition={animatedPosition}
      backgroundComponent={null}
      enableBlurKeyboardOnGesture
      enableDynamicSizing
      handleComponent={renderSearchHandle}
      keyboardBlurBehavior="restore"
      onChange={controller.handleSearchSheetOnChange}
      snapPoints={controller.searchSheetSnapPoints}
    >
      <BottomSheetView style={styles.searchSheet}>
        <BottomSheetTextInput
          ref={controller.searchInputRef}
          cursorColor={theme.colors.accents.storm}
          onChangeText={setQuery}
          placeholder="cari expense"
          placeholderTextColor={theme.colors.tint}
          returnKeyType="search"
          selectionColor={theme.colors.accents.storm}
          selectTextOnFocus
          style={styles.searchInput}
          value={query}
        />
      </BottomSheetView>
    </BottomSheet>
  );
}
