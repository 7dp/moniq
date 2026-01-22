import { List } from "@/core/components";
import {
  colors,
  commonStyles,
  spacing,
  typography,
  windowWidth,
} from "@/core/theme";
import { Feather, Octicons } from "@expo/vector-icons";
import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetBackdropProps,
  BottomSheetFooter,
  BottomSheetFooterProps,
  BottomSheetModal,
  BottomSheetModalProvider,
  BottomSheetScrollView,
  BottomSheetTextInput,
  BottomSheetView,
  SCREEN_HEIGHT,
  useBottomSheetSpringConfigs,
} from "@gorhom/bottom-sheet";
import dayjs from "dayjs";
import { StatusBar } from "expo-status-bar";
import React, { useCallback, useEffect } from "react";
import { Controller } from "react-hook-form";
import {
  BackHandler,
  Keyboard,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from "react-native";
import DatePicker from "react-native-date-picker";
import SquircleView from "react-native-fast-squircle";
import { BarChart, yAxisSides } from "react-native-gifted-charts";
import { useSharedValue } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { getFormatShortID, getFormattedAmount } from "../../utils";
import { AddButton, Item } from "./components";
import { SearchButton } from "./components/search-button";
import { styles } from "./expense-list.styles";
import {
  Header,
  ListItem,
  useExpenseListViewModel,
} from "./expense-list.view-model";

function ListHeader({ data, onPress }: { data: Header; onPress: () => void }) {
  return (
    <View style={styles.headerContainer}>
      <Text style={styles.headerDateText}>{data.displayDate}</Text>

      <TouchableOpacity
        onPress={onPress}
        style={styles.headerTotalSpendContainer}
        hitSlop={15}
      >
        <Text style={styles.headerTotalSpendText}>
          {getFormattedAmount(data.totalAmount)} total
        </Text>
        <Feather name="chevron-right" size={20} color={colors.black50} />
      </TouchableOpacity>
    </View>
  );
}

export function ExpenseListView() {
  const vm = useExpenseListViewModel();

  const animationConfigs = useBottomSheetSpringConfigs({
    damping: 115,
    stiffness: 1200,
  });

  const fabStyle: ViewStyle = {
    ...styles.createExpenseFab,
    marginBottom: vm.inset.bottom,
  };

  const renderItem = useCallback(
    ({ item }: { item: ListItem }) => {
      if (item.type === "header") {
        return (
          <ListHeader
            data={item}
            onPress={() => vm.handleSectionHeaderListPress(item)}
          />
        );
      }

      return (
        <Item
          item={item.data}
          onPress={vm.handleItemPress}
          onLongPress={vm.handleItemLongPress}
          isFirst={item.isFirst}
          isLast={item.isLast}
        />
      );
    },
    [
      vm.handleItemPress,
      vm.handleItemLongPress,
      vm.handleSectionHeaderListPress,
    ]
  );

  const getItemType = useCallback((item: ListItem) => item.type, []);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        opacity={0.6}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        style={{ backgroundColor: "#1e2542ff" }}
      />
    ),
    []
  );

  const renderFooter = useCallback(
    (props: BottomSheetFooterProps) => (
      <BottomSheetFooter {...props} bottomInset={vm.inset.bottom + spacing.s}>
        <View style={styles.footerContainer}>
          <SquircleView
            cornerSmoothing={1}
            style={styles.confirmExpenseButtonRounded}
          >
            <TouchableOpacity
              style={styles.confirmExpenseButton}
              onPress={vm.handleSaveExpense}
            >
              <View style={styles.confirmExpenseButtonContent}>
                <Text style={[typography.heading3, typography.light]}>
                  simpan
                </Text>
                <Feather name="check" size={22} color={colors.cultured} />
              </View>
            </TouchableOpacity>
          </SquircleView>
        </View>
      </BottomSheetFooter>
    ),
    [vm.inset.bottom, vm.handleSaveExpense]
  );

  const renderDayDetailSheetFooter = useCallback(
    (props: BottomSheetFooterProps) => (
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
                <Octicons name="plus" size={20} color={colors.cultured} />
              </View>
            </TouchableOpacity>
          </SquircleView>
        </View>
      </BottomSheetFooter>
    ),
    [vm.inset.bottom, vm.openSheet]
  );

  const renderListItemSeparator = useCallback(
    ({ leadingItem }: { leadingItem: ListItem }) => {
      if (leadingItem.type === "header") {
        return null;
      }
      if (leadingItem.type === "item" && leadingItem.isLast) {
        return null;
      }
      return <View style={styles.listItemSeparator} />;
    },
    []
  );

  const renderListFooter = useCallback(
    () => (
      <View style={styles.listFooter}>
        <Text style={[typography.heading5, typography.description]}>
          sudah di akhir mutasi
        </Text>
      </View>
    ),
    []
  );

  const renderChartTooltip = useCallback(
    (item: { label: string; value: number }, index: number) => {
      const startDate = parseInt(item.label.split("-")[0]);
      const endDate = parseInt(
        item.label.split("-").at(-1) ?? startDate.toString()
      );
      const avgSpendPerDay = item.value / (endDate - startDate + 1);

      return (
        <SquircleView cornerSmoothing={1} style={styles.chartTooltip}>
          <Text style={[typography.heading5, typography.light]}>
            {getFormattedAmount(item.value)} total
          </Text>
          <Text style={[typography.heading5, { color: colors.lightGray }]}>
            Avg. {getFormatShortID(avgSpendPerDay)}/hari
          </Text>
        </SquircleView>
      );
    },
    []
  );

  const renderListHeader = useCallback(
    () => (
      <SquircleView style={styles.containerInfo}>
        <View>
          <Text style={typography.heading3}>
            expense bulan
            {dayjs(vm.dateRange.start).isSame(dayjs(), "month") ? " ini" : "an"}
          </Text>
          <Text style={[typography.heading4, typography.description]}>
            {vm.shouldShowWeekNumber()
              ? `minggu ke-${vm.getWeekOfMonth()}, hari ke-${vm.getDayOfMonth()}`
              : dayjs(vm.dateRange.start).fromNow()}
          </Text>
        </View>

        <View>
          <SquircleView style={styles.chartContainer}>
            <BarChart
              data={vm.chartData}
              adjustToWidth
              animationDuration={300}
              barStyle={styles.bar}
              endSpacing={spacing.s}
              formatYLabel={(label) => getFormatShortID(parseInt(label))}
              frontColor={"#6878b8ff"}
              gradientColor={colors.purple}
              height={170}
              isAnimated
              leftShiftForLastIndexTooltip={75}
              leftShiftForTooltip={20}
              noOfSections={5}
              parentWidth={windowWidth - 70}
              renderTooltip={renderChartTooltip}
              rulesColor={colors.black05}
              rulesType="solid"
              showGradient
              trimYAxisAtTop
              xAxisColor={colors.black05}
              xAxisLabelTextStyle={styles.xAxisText}
              xAxisTextNumberOfLines={1}
              yAxisColor={"transparent"}
              yAxisExtraHeight={56}
              yAxisLabelSuffix={vm.totalSpending > 0 ? undefined : "k"}
              yAxisSide={yAxisSides.RIGHT}
              yAxisTextNumberOfLines={1}
              yAxisTextStyle={styles.yAxisText}
            />
          </SquircleView>

          <View style={styles.totalSpendMonthContainer}>
            <Text style={[typography.heading5, typography.semibold]}>
              total expense
            </Text>
            <Text style={[typography.heading5, typography.semibold]}>
              {getFormattedAmount(vm.totalSpending)}
            </Text>
          </View>
        </View>

        <View style={[commonStyles.gap, commonStyles.rowCenterV]}>
          <TouchableOpacity
            onPress={() => vm.handleChangeMonth("prev")}
            style={styles.buttonPrevNextMonth}
          >
            <Feather name="chevron-left" size={20} color={colors.black} />
            <Text
              style={[
                typography.heading5,
                typography.semibold,
                { includeFontPadding: false },
              ]}
            >
              {dayjs(vm.dateRange.start)
                .subtract(1, "month")
                .format("MMM")
                .toLowerCase()}
            </Text>
          </TouchableOpacity>
          <View style={[commonStyles.colCenter, commonStyles.flex]}>
            <Text numberOfLines={1} style={typography.heading4}>
              {vm.getMonthTitle().toLowerCase()}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => vm.handleChangeMonth("next")}
            style={styles.buttonPrevNextMonth}
          >
            <Text
              style={[
                typography.heading5,
                typography.semibold,
                { includeFontPadding: false },
              ]}
            >
              {dayjs(vm.dateRange.start)
                .add(1, "month")
                .format("MMM")
                .toLowerCase()}
            </Text>
            <Feather name="chevron-right" size={20} color={colors.black} />
          </TouchableOpacity>
        </View>
      </SquircleView>
    ),
    [vm.chartData, vm.totalSpending, renderChartTooltip]
  );

  const keyExtractor = useCallback((item: ListItem) => item.id, []);

  useEffect(() => {
    const unsubBackHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      vm.handleBackPress
    );

    const unsubKeyboard = Keyboard.addListener(
      "keyboardDidHide",
      vm.handleKeyboardDidHide
    );

    return () => {
      unsubBackHandler.remove();
      unsubKeyboard.remove();
    };
  }, [vm.handleBackPress, vm.handleKeyboardDidHide]);

  const animatedSearchSheetIndex = useSharedValue<number>(0);
  const animatedSearchSheetPos = useSharedValue<number>(SCREEN_HEIGHT);

  return (
    <SafeAreaView edges={["bottom"]} style={commonStyles.flex}>
      <StatusBar animated style="dark" />
      <List
        ref={vm.listRef}
        isLoading={false}
        isRefreshing={false}
        listProps={{
          renderItem,
          data: vm.groupedExpenses,
          keyExtractor,
          getItemType,
          stickyIndices: vm.stickyIndices,
          ItemSeparatorComponent: renderListItemSeparator,
          ListFooterComponent:
            vm.groupedExpenses.length > 0 ? renderListFooter : null,
          contentContainerStyle: styles.listContentContainer,
          ListHeaderComponent: renderListHeader,
        }}
        refreshFn={vm.handlePullRefresh}
        setPage={vm.setPage}
      />

      <AddButton
        animatedIndex={animatedSearchSheetIndex}
        animatedPosition={animatedSearchSheetPos}
        onPress={vm.openSheet}
      />

      <BottomSheet
        ref={vm.searchSheetRef}
        animatedIndex={animatedSearchSheetIndex}
        animatedPosition={animatedSearchSheetPos}
        backgroundComponent={null}
        enableBlurKeyboardOnGesture
        handleComponent={() => (
          <SearchButton onPress={vm.handleSearchButtonPress} />
        )}
        keyboardBlurBehavior="restore"
        onChange={vm.handleSearchSheetOnChange}
        snapPoints={vm.searchSheetSnapPoints}
      >
        <BottomSheetView style={styles.searchSheet}>
          <SafeAreaView edges={["bottom"]}>
            <BottomSheetTextInput
              ref={vm.searchInputRef}
              cursorColor={colors.purple}
              onChangeText={vm.setSearchQuery}
              placeholder="Search item"
              placeholderTextColor={colors.black30}
              returnKeyType="search"
              selectionColor={colors.purple}
              selectTextOnFocus
              style={styles.searchInput}
              value={vm.searchQuery}
            />
          </SafeAreaView>
        </BottomSheetView>
      </BottomSheet>

      <BottomSheetModalProvider>
        <BottomSheetModal
          ref={vm.bottomSheetRef}
          animationConfigs={animationConfigs}
          backdropComponent={renderBackdrop}
          onChange={vm.handleSheetChanges}
          handleStyle={{ paddingVertical: spacing.m }}
          handleIndicatorStyle={{ backgroundColor: "gainsboro", width: 40 }}
          footerComponent={renderFooter}
          stackBehavior="switch"
          topInset={spacing.l}
        >
          <BottomSheetView style={styles.sheetView}>
            <Text style={[typography.heading2]}>
              {vm.editedItem ? "edit expense" : "expense baru"}
            </Text>
            <View />

            <Controller
              control={vm.form.control}
              name="name"
              render={({
                field: { onBlur, onChange, value },
                formState: { defaultValues },
              }) => (
                <BottomSheetTextInput
                  autoFocus
                  ref={vm.inputExpenseNameRef}
                  placeholder="Beli apa?"
                  placeholderTextColor={colors.black30}
                  style={styles.expenseAmountInput}
                  defaultValue={defaultValues?.name}
                  returnKeyType="next"
                  submitBehavior="submit"
                  onChangeText={onChange}
                  onBlur={onBlur}
                  value={value}
                  selectionHandleColor={"#a8b5eb"}
                  selectionColor={"#a8b5eb"}
                  cursorColor={"#a8b5eb"}
                  underlineColorAndroid={colors.transparent}
                  onSubmitEditing={vm.focusToAmountInput}
                />
              )}
              rules={{ required: true }}
            />

            <View style={styles.expenseAmountInputContainer}>
              <Controller
                control={vm.form.control}
                name="amount"
                render={({
                  field: { onBlur, onChange, value },
                  formState: { defaultValues },
                }) => (
                  <BottomSheetTextInput
                    ref={vm.inputExpenseAmountRef}
                    placeholder="Bayar berapa?"
                    placeholderTextColor={colors.black30}
                    style={styles.expenseAmountInput}
                    defaultValue={defaultValues?.amount}
                    returnKeyType="done"
                    onChangeText={onChange}
                    onBlur={onBlur}
                    keyboardType="number-pad"
                    value={value}
                    selectionHandleColor={"#a8b5eb"}
                    selectionColor={"#a8b5eb"}
                    cursorColor={"#a8b5eb"}
                    underlineColorAndroid={colors.transparent}
                    onSubmitEditing={vm.handleAmountInputOnSubmitEditing}
                    onKeyPress={
                      vm.handleOnBackspacePressWhenExpenseInputAmountEmpty
                    }
                  />
                )}
                rules={{ required: true }}
              />
              <TouchableOpacity onPress={vm.toggleIsKUom}>
                <Text style={[typography.heading2, { color: colors.black50 }]}>
                  {vm.isKUom ? "K" : "Rp"}
                </Text>
              </TouchableOpacity>
            </View>

            <Controller
              control={vm.form.control}
              name="date"
              render={({ field: { value } }) => (
                <TouchableOpacity onPress={vm.openDatePicker}>
                  <View
                    pointerEvents="none"
                    style={styles.datePickerInputContainer}
                  >
                    <BottomSheetTextInput
                      editable={false}
                      readOnly
                      placeholder="Kapan?"
                      placeholderTextColor={colors.black30}
                      style={styles.datePickerInput}
                      value={vm.getFriendlyDateFormat(value)}
                      selectionHandleColor={"#a8b5eb"}
                      selectionColor={"#a8b5eb"}
                      cursorColor={"#a8b5eb"}
                      underlineColorAndroid={colors.transparent}
                    />
                    <Feather name="calendar" size={20} color={colors.black65} />
                  </View>
                </TouchableOpacity>
              )}
            />

            <View />
            <View />
            <View />
          </BottomSheetView>
        </BottomSheetModal>

        <BottomSheetModal
          ref={vm.dayDetailSheetRef}
          animationConfigs={animationConfigs}
          backdropComponent={renderBackdrop}
          onChange={vm.handleDayDetailSheetChanges}
          handleStyle={{ paddingVertical: spacing.m }}
          handleIndicatorStyle={{ backgroundColor: "gainsboro", width: 40 }}
          footerComponent={renderDayDetailSheetFooter}
          topInset={spacing.l}
        >
          <BottomSheetScrollView
            enableFooterMarginAdjustment
            contentContainerStyle={styles.dayDetailSheetView}
          >
            <View style={[commonStyles.row, commonStyles.gap]}>
              <View style={commonStyles.flex}>
                <Text style={[typography.heading2]}>
                  {vm.openedDayDetail?.displayDate}
                </Text>
                <Text style={styles.headerTotalSpendText}>
                  {vm.getTotalExpensesByDate()} total
                </Text>
              </View>

              <TouchableOpacity
                onPress={vm.handleFilterExpenseByDatePress}
                style={styles.filterExpensesContainer}
                hitSlop={15}
              >
                <Text style={styles.filterExpensesText}>Filter</Text>
                <Octicons name="filter" size={16} color={colors.black} />
              </TouchableOpacity>
            </View>

            <View style={styles.expenseListByDateContainer}>
              {vm.expensesByASingleDay.map((item, index, arr) => {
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
              })}
            </View>
          </BottomSheetScrollView>
        </BottomSheetModal>
      </BottomSheetModalProvider>

      <DatePicker
        modal
        open={vm.isDatePickerOpen}
        date={dayjs(vm.form.getValues("date")).toDate()}
        onConfirm={vm.confirmDateSelection}
        onCancel={vm.closeDatePicker}
        is24hourSource="locale"
        locale="id"
        title="kapan?"
        dividerColor="gray"
        confirmText="simpan"
        cancelText="batal"
        theme="light"
      />
    </SafeAreaView>
  );
}
