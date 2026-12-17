import { commonStyles, spacing, typography } from "@/core/theme";
import { Octicons } from "@expo/vector-icons";
import { ModalBottomSheet } from "@swmansion/react-native-bottom-sheet";
import { useEffect, useState } from "react";
import {
  ScrollView,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
} from "react-native";
import SquircleView from "react-native-fast-squircle";
import { useUnistyles } from "react-native-unistyles";
import { styles } from "../expense-list.styles";
import type { useExpenseListViewModel } from "../expense-list.view-model";
import { Item } from "./item.view";

export type ExpenseDayDetailModel = Pick<
  ReturnType<typeof useExpenseListViewModel>,
  | "dayDetailLoadError"
  | "dayDetailSheetIndex"
  | "setDayDetailSheetIndex"
  | "expensesByASingleDay"
  | "handleAddButtonPressOnDayDetailSheet"
  | "handleItemLongPress"
  | "handleItemPress"
  | "inset"
  | "isDayDetailLoading"
  | "openedDayDetail"
  | "totalExpensesByDate"
>;

type Props = {
  vm: ExpenseDayDetailModel;
  scrimColor: string;
};

export function ExpenseDayDetailSheet({ vm, scrimColor }: Props) {
  const { theme } = useUnistyles();
  const { height: screenHeight } = useWindowDimensions();
  const { dayDetailSheetIndex, setDayDetailSheetIndex } = vm;
  const [contentSize, setContentSize] = useState({ date: "", height: 0 });
  const [handleHeight, setHandleHeight] = useState(0);
  const [footerHeight, setFooterHeight] = useState(0);
  const openedDate = vm.openedDayDetail?.date ?? "";
  const contentReady =
    !vm.isDayDetailLoading &&
    contentSize.date === openedDate &&
    contentSize.height > 0 &&
    handleHeight > 0 &&
    footerHeight > 0;
  const hasOverflow =
    contentReady &&
    contentSize.height + handleHeight + footerHeight >
      screenHeight - vm.inset.top;
  // Measure the closed sheet before presenting it at the correct detent.
  const sheetIndex = !contentReady
    ? 0
    : hasOverflow
    ? dayDetailSheetIndex
    : Math.min(dayDetailSheetIndex, 1);

  useEffect(() => {
    if (contentReady && !hasOverflow && dayDetailSheetIndex > 1) {
      setDayDetailSheetIndex(1);
    }
  }, [contentReady, dayDetailSheetIndex, hasOverflow, setDayDetailSheetIndex]);

  function measureHandle(event: LayoutChangeEvent) {
    const height = event.nativeEvent.layout.height;
    setHandleHeight((current) => (current === height ? current : height));
  }

  function measureFooter(event: LayoutChangeEvent) {
    const height = event.nativeEvent.layout.height;
    setFooterHeight((current) => (current === height ? current : height));
  }

  function measureContent(_width: number, height: number) {
    if (!openedDate) return;
    setContentSize((current) =>
      current.date === openedDate && current.height === height
        ? current
        : { date: openedDate, height }
    );
  }

  return (
    <ModalBottomSheet
      settleDuration={350}
      detents={
        hasOverflow
          ? [0, { value: "60%", scrimOpacity: 0.6 }, "100%"]
          : [0, "content"]
      }
      index={sheetIndex}
      onIndexChange={setDayDetailSheetIndex}
      onCloseRequest={() => setDayDetailSheetIndex(0)}
      scrimColor={scrimColor}
      surface={<View style={styles.sheetSurface} />}
      surfaceStyle={{ borderTopLeftRadius: 24, borderTopRightRadius: 24 }}
      topInset={88}
    >
      <View onLayout={measureHandle} style={styles.sheetHandle}>
        <View
          style={[
            styles.sheetHandleIndicator,
            { backgroundColor: theme.colors.dimmed },
          ]}
        />
      </View>
      <ScrollView
        contentContainerStyle={styles.dayDetailSheetView}
        onContentSizeChange={measureContent}
        style={
          hasOverflow
            ? styles.dayDetailScrollFill
            : styles.dayDetailScrollContent
        }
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
      </ScrollView>

      <View
        onLayout={measureFooter}
        style={[
          styles.footerContainer,
          { paddingBottom: vm.inset.bottom + spacing.s },
        ]}
      >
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
              <Octicons name="plus" size={20} color={theme.colors.background} />
            </View>
          </TouchableOpacity>
        </SquircleView>
      </View>
    </ModalBottomSheet>
  );
}
