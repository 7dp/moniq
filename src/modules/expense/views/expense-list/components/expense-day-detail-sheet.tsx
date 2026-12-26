import { commonStyles, spacing, typography } from "@/core/theme";
import { Octicons } from "@expo/vector-icons";
import { ModalBottomSheet } from "@swmansion/react-native-bottom-sheet";
import dayjs from "dayjs";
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
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useUnistyles } from "react-native-unistyles";
import type { Expense, ExpenseListGroupHeader } from "../../../domain";
import type { ExpenseRepositoryError } from "../../../errors";
import { getFormattedAmount, getFriendlyDay } from "../../../utils";
import { styles } from "../expense-list.styles";
import { Item } from "./item.view";

export type ExpenseDayDetailModel = {
  dayDetailSheetIndex: number;
  setDayDetailSheetIndex: (index: number) => void;
  openedDayDetail: ExpenseListGroupHeader | null;
  expenses: Expense[];
  totalAmount: number;
  isLoading: boolean;
  loadError: ExpenseRepositoryError | null;
  handleAddButtonPressOnDayDetailSheet: () => void;
};

type Props = {
  model: ExpenseDayDetailModel;
  onItemPress: (item: Expense) => void;
  onItemLongPress: (item: Expense) => void;
  scrimColor: string;
};

export function ExpenseDayDetailSheet({
  model,
  onItemPress,
  onItemLongPress,
  scrimColor,
}: Props) {
  const { theme } = useUnistyles();
  const inset = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const {
    dayDetailSheetIndex,
    setDayDetailSheetIndex,
    openedDayDetail,
    expenses,
    totalAmount,
    isLoading,
    loadError,
    handleAddButtonPressOnDayDetailSheet,
  } = model;
  const [contentSize, setContentSize] = useState({ date: "", height: 0 });
  const [handleHeight, setHandleHeight] = useState(0);
  const [footerHeight, setFooterHeight] = useState(0);
  const openedDate = openedDayDetail?.date ?? "";
  const contentReady =
    !isLoading &&
    contentSize.date === openedDate &&
    contentSize.height > 0 &&
    handleHeight > 0 &&
    footerHeight > 0;
  const hasOverflow =
    contentReady &&
    contentSize.height + handleHeight + footerHeight > screenHeight - inset.top;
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
  }, [contentReady, hasOverflow, dayDetailSheetIndex, setDayDetailSheetIndex]);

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
        : { date: openedDate, height },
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
              {openedDayDetail
                ? getFriendlyDay(dayjs(openedDayDetail.date))
                : ""}
            </Text>
            <Text style={styles.headerTotalSpendText}>
              {getFormattedAmount(totalAmount)} total
            </Text>
          </View>
        </View>

        <View style={styles.expenseListByDateContainer}>
          {isLoading ? (
            <Text style={typography.description}>memuat expense...</Text>
          ) : loadError ? (
            <Text style={typography.description}>
              data expense hari ini gagal dimuat.
            </Text>
          ) : (
            expenses.map((item, index, arr) => {
              const isFirst = index === 0;
              const isLast = index === arr.length - 1;

              return (
                <Item
                  key={item.id}
                  item={item}
                  onPress={onItemPress}
                  onLongPress={onItemLongPress}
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
          { paddingBottom: inset.bottom + spacing.s },
        ]}
      >
        <SquircleView
          cornerSmoothing={1}
          style={styles.confirmExpenseButtonRounded}
        >
          <TouchableOpacity
            style={styles.confirmExpenseButton}
            onPress={handleAddButtonPressOnDayDetailSheet}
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
