import { commonStyles, spacing, typography } from "@/core/theme";
import { Octicons } from "@expo/vector-icons";
import {
  BottomSheetBackdropProps,
  BottomSheetFooter,
  BottomSheetFooterProps,
  BottomSheetModal,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import { Text, TouchableOpacity, View } from "react-native";
import SquircleView from "react-native-fast-squircle";
import { useUnistyles } from "react-native-unistyles";
import { Item } from "./item.view";
import { styles } from "../expense-list.styles";
import type { useExpenseListViewModel } from "../expense-list.view-model";
import type { ComponentProps } from "react";

export type ExpenseDayDetailModel = Pick<
  ReturnType<typeof useExpenseListViewModel>,
  | "dayDetailLoadError"
  | "dayDetailSheetRef"
  | "expensesByASingleDay"
  | "handleAddButtonPressOnDayDetailSheet"
  | "handleDayDetailSheetChanges"
  | "handleItemLongPress"
  | "handleItemPress"
  | "inset"
  | "isDayDetailLoading"
  | "openedDayDetail"
  | "totalExpensesByDate"
>;

type Props = {
  vm: ExpenseDayDetailModel;
  animationConfigs: ComponentProps<typeof BottomSheetModal>["animationConfigs"];
  renderBackdrop: (props: BottomSheetBackdropProps) => React.ReactElement;
};

export function ExpenseDayDetailSheet({
  vm,
  animationConfigs,
  renderBackdrop,
}: Props) {
  const { theme } = useUnistyles();
  function renderDayDetailSheetFooter(props: BottomSheetFooterProps) {
    return (
      <BottomSheetFooter {...props} bottomInset={vm.inset.bottom + spacing.s}>
        <View style={styles.footerContainer}>
          <SquircleView
            cornerSmoothing={1}
            style={styles.confirmExpenseButtonRounded}
          >
            <TouchableOpacity
              style={styles.confirmExpenseButton}
              onPress={vm.handleAddButtonPressOnDayDetailSheet}
            >
              <View style={styles.confirmExpenseButtonContent}>
                <Text style={[typography.heading3, typography.light]}>
                  tambah
                </Text>
                <Octicons
                  name="plus"
                  size={20}
                  color={theme.colors.background}
                />
              </View>
            </TouchableOpacity>
          </SquircleView>
        </View>
      </BottomSheetFooter>
    );
  }

  return (
    <BottomSheetModal
      ref={vm.dayDetailSheetRef}
      animationConfigs={animationConfigs}
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: theme.colors.background }}
      onChange={vm.handleDayDetailSheetChanges}
      handleStyle={{ paddingVertical: spacing.m }}
      handleIndicatorStyle={{
        backgroundColor: theme.colors.dimmed,
        width: 40,
      }}
      footerComponent={renderDayDetailSheetFooter}
      topInset={spacing.l}
    >
      <BottomSheetScrollView
        enableFooterMarginAdjustment
        contentContainerStyle={styles.dayDetailSheetView}
      >
        <View style={[commonStyles.row, commonStyles.gap]}>
          <View style={styles.containerDayTotal}>
            <Text style={[typography.heading5, typography.bold]}>
              {vm.openedDayDetail?.displayDate.toLocaleUpperCase()}
            </Text>
            <Text style={styles.headerTotalSpendText}>
              {vm.totalExpensesByDate} TOTAL
            </Text>
          </View>
        </View>

        <View style={styles.expenseListByDateContainer}>
          {vm.isDayDetailLoading ? (
            <Text style={typography.description}>Memuat expense...</Text>
          ) : vm.dayDetailLoadError ? (
            <Text style={typography.description}>
              Data expense hari ini gagal dimuat.
            </Text>
          ) : (
            vm.expensesByASingleDay.map((item, index, arr) => {
              const isFirst = index === 0;
              const isLast = index === arr.length - 1;

              return (
                <Item
                  key={item.id}
                  item={item}
                  onPress={vm.handleItemPress}
                  onLongPress={vm.handleItemLongPress}
                  isFirst={isFirst}
                  isLast={isLast}
                />
              );
            })
          )}
        </View>

        <View />
      </BottomSheetScrollView>
    </BottomSheetModal>
  );
}
