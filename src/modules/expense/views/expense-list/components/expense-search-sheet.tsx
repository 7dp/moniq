import BottomSheet, {
  BottomSheetTextInput,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import type { SharedValue } from "react-native-reanimated";
import { useUnistyles } from "react-native-unistyles";
import { styles } from "../expense-list.styles";
import type { useExpenseListViewModel } from "../expense-list.view-model";
import { SearchButton } from "./search-button";

type Model = Pick<
  ReturnType<typeof useExpenseListViewModel>,
  | "handleSearchButtonPress"
  | "handleSearchSheetOnChange"
  | "searchInputRef"
  | "searchQuery"
  | "searchSheetRef"
  | "searchSheetSnapPoints"
  | "setSearchQuery"
>;

export function ExpenseSearchSheet({
  vm,
  animatedIndex,
  animatedPosition,
}: {
  vm: Model;
  animatedIndex: SharedValue<number>;
  animatedPosition: SharedValue<number>;
}) {
  const { theme } = useUnistyles();

  function renderSearchHandle() {
    return <SearchButton onPress={vm.handleSearchButtonPress} />;
  }

  return (
    <BottomSheet
      ref={vm.searchSheetRef}
      index={0}
      animatedIndex={animatedIndex}
      animatedPosition={animatedPosition}
      backgroundComponent={null}
      enableBlurKeyboardOnGesture
      enableDynamicSizing
      handleComponent={renderSearchHandle}
      keyboardBlurBehavior="restore"
      onChange={vm.handleSearchSheetOnChange}
      snapPoints={vm.searchSheetSnapPoints}
    >
      <BottomSheetView style={styles.searchSheet}>
        <BottomSheetTextInput
          ref={vm.searchInputRef}
          cursorColor={theme.colors.accents.storm}
          onChangeText={vm.setSearchQuery}
          placeholder="cari expense"
          placeholderTextColor={theme.colors.tint}
          returnKeyType="search"
          selectionColor={theme.colors.accents.storm}
          selectTextOnFocus
          style={styles.searchInput}
          value={vm.searchQuery}
        />
      </BottomSheetView>
    </BottomSheet>
  );
}
