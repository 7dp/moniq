import { useNavigation } from "@/app/navigator";
import { List } from "@/core/components";
import {
  commonStyles,
  spacing,
  typography,
  windowHeight,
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
  useBottomSheetSpringConfigs,
} from "@gorhom/bottom-sheet";
import dayjs from "dayjs";
import { StatusBar } from "expo-status-bar";
import React, { useCallback, useEffect } from "react";
import { Controller } from "react-hook-form";
import { Text, TouchableOpacity, View, ViewStyle } from "react-native";
import DatePicker from "react-native-date-picker";
import SquircleView from "react-native-fast-squircle";
import { BarChart, yAxisSides } from "react-native-gifted-charts";
import { useSharedValue } from "react-native-reanimated";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { useUnistyles } from "react-native-unistyles";
import { getFormatShortID, getFormattedAmount } from "../../utils";
import {
  AddButton,
  ExpenseDraftFields,
  ExpenseDraftInput,
  Item,
} from "./components";
import { SearchButton } from "./components/search-button";
import { styles } from "./expense-list.styles";
import {
  Header,
  ListItem,
  useExpenseListViewModel,
} from "./expense-list.view-model";

function ListHeader({ data, onPress }: { data: Header; onPress: () => void }) {
  const { theme } = useUnistyles();

  return (
    <View style={styles.headerContainer}>
      <Text style={styles.headerDateText}>
        {data.displayDate.toLocaleUpperCase()}
      </Text>

      <TouchableOpacity
        onPress={onPress}
        style={styles.headerTotalSpendContainer}
        hitSlop={15}
      >
        <Text style={styles.headerTotalSpendText}>
          {getFormattedAmount(data.totalAmount).toLocaleUpperCase()} TOTAL
        </Text>
        <Feather name="chevron-right" size={20} color={theme.colors.tint} />
      </TouchableOpacity>
    </View>
  );
}

export function ExpenseListView() {
  const { theme, rt } = useUnistyles();
  const vm = useExpenseListViewModel();
  const navigation = useNavigation();
  const { bottom: bottomInset } = useSafeAreaInsets();
  const isDarkTheme = rt.themeName === "dark";
  const datePickerTheme = isDarkTheme ? "dark" : "light";
  const statusBarStyle = isDarkTheme ? "light" : "dark";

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
    ],
  );

  const getItemType = useCallback((item: ListItem) => item.type, []);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        opacity={0.6}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        style={{ backgroundColor: theme.colors.activeTint }}
      />
    ),
    [theme.colors.activeTint],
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
                <Feather
                  name="check"
                  size={22}
                  color={theme.colors.background}
                />
              </View>
            </TouchableOpacity>
          </SquircleView>
        </View>
      </BottomSheetFooter>
    ),
    [theme.colors.background, vm.inset.bottom, vm.handleSaveExpense],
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
    ),
    [
      theme.colors.background,
      vm.inset.bottom,
      vm.handleAddButtonPressOnDayDetailSheet,
    ],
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
    [],
  );

  const renderListFooter = useCallback(
    () => (
      <View style={styles.listFooter}>
        <Text style={[typography.heading5, typography.description]}>
          sudah di akhir mutasi
        </Text>
      </View>
    ),
    [],
  );

  const renderChartTooltip = useCallback(
    (item: { label: string; value: number }, index: number) => {
      const startDate = parseInt(item.label.split("-")[0]);
      const endDate = parseInt(
        item.label.split("-").at(-1) ?? startDate.toString(),
      );
      const avgSpendPerDay = item.value / (endDate - startDate + 1);

      return (
        <SquircleView cornerSmoothing={1} style={styles.chartTooltip}>
          <Text style={[typography.heading5, typography.light]}>
            {getFormattedAmount(item.value)} total
          </Text>
          <Text style={[typography.heading5, { color: theme.colors.dimmed }]}>
            Avg. {getFormatShortID(avgSpendPerDay)}/hari
          </Text>
        </SquircleView>
      );
    },
    [theme.colors.dimmed],
  );

  const renderListHeader = useCallback(
    () => (
      <View style={commonStyles.gap}>
        <View style={styles.containerStats}>
          {/* Today spent */}
          {vm.isCurrentMonth() && (
            <View style={styles.cardMonthStats}>
              <Text style={[typography.heading5, typography.lowEmphasize]}>
                EXP HARI INI
              </Text>
              <Text style={typography.heading3}>
                {getFormatShortID(vm.dashboardStats.todayAmount)}
              </Text>
            </View>
          )}

          {/* Month spent */}
          <View style={styles.cardMonthStats}>
            <Text
              style={[
                typography.heading5,
                typography.lowEmphasize,
                typography.uppercase,
              ]}
            >
              EXP {dayjs(vm.dateRange.start).format("MMM").toLowerCase()}
            </Text>
            <Text style={typography.heading3}>
              {getFormatShortID(vm.dashboardStats.monthAmount)}
            </Text>
          </View>

          {/* Avg month spent */}
          <View style={styles.cardMonthStats}>
            <Text style={[typography.heading5, typography.lowEmphasize]}>
              AVG/HARI
            </Text>
            <Text style={typography.heading3}>
              {getFormatShortID(vm.dashboardStats.averageDailyAmount)}
            </Text>
          </View>
        </View>

        <SquircleView style={styles.containerInfo}>
          <View style={styles.containerMonthHeader}>
            <View style={styles.containerMonthTitle}>
              <Text
                style={[
                  typography.heading4,
                  typography.bold,
                  typography.uppercase,
                ]}
              >
                {vm.getMonthTitle()}
              </Text>
              <Text style={[typography.heading5, typography.description]}>
                {vm.shouldShowWeekNumber() ? (
                  <Text style={[typography.heading5, typography.description]}>
                    {"minggu ke "}
                    <Text
                      style={[
                        typography.heading5,
                        typography.description,
                        typography.semibold,
                      ]}
                    >
                      {vm.getWeekOfMonth()}
                    </Text>
                    {", hari ke "}
                    <Text
                      style={[
                        typography.heading5,
                        typography.description,
                        typography.semibold,
                      ]}
                    >
                      {vm.getDayOfMonth()}
                    </Text>
                  </Text>
                ) : (
                  dayjs(vm.dateRange.start).fromNow()
                )}
              </Text>
            </View>

            {!vm.isCurrentMonth() && (
              <TouchableOpacity
                onPress={vm.backToCurrentMonth}
                style={styles.buttonCurrentMonth}
                hitSlop={13}
              >
                <Feather
                  name="calendar"
                  size={14}
                  color={theme.colors.activeTint}
                />
                <Text style={styles.buttonCurrentMonthText}>
                  back to {dayjs().format("MMM").toLocaleLowerCase()}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.chartRootContainer}>
            <SquircleView style={styles.chartContainer}>
              <BarChart
                data={vm.chartData}
                adjustToWidth
                animationDuration={300}
                barStyle={styles.bar}
                endSpacing={spacing.s}
                formatYLabel={(label) => getFormatShortID(parseInt(label))}
                frontColor={theme.colors.accents.storm}
                gradientColor={theme.colors.accents.storm}
                height={170}
                isAnimated
                leftShiftForLastIndexTooltip={75}
                leftShiftForTooltip={20}
                noOfSections={5}
                parentWidth={windowWidth - 70}
                renderTooltip={renderChartTooltip}
                rulesColor={theme.colors.dimmed}
                rulesType="solid"
                showGradient
                trimYAxisAtTop
                xAxisColor={theme.colors.dimmed}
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

            <View style={[commonStyles.gap, commonStyles.rowCenterV]}>
              <TouchableOpacity
                onPress={() => vm.handleChangeMonth("prev")}
                style={styles.buttonPrevNextMonth}
              >
                <Feather
                  name="chevron-left"
                  size={20}
                  color={theme.colors.typography}
                  style={styles.buttonPrevMonth}
                />
                <View style={[commonStyles.flex, commonStyles.itemsStart]}>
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
                      .toLocaleUpperCase()}
                  </Text>
                </View>
              </TouchableOpacity>

              <View style={[commonStyles.colCenter, commonStyles.flex]}>
                <Text
                  numberOfLines={1}
                  style={[typography.heading4, typography.lowEmphasize]}
                >
                  {vm.getMonthTitle().toLocaleUpperCase()}
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => vm.handleChangeMonth("next")}
                style={styles.buttonPrevNextMonth}
              >
                <View style={[commonStyles.flex, commonStyles.itemsEnd]}>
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
                      .toLocaleUpperCase()}
                  </Text>
                </View>
                <Feather
                  name="chevron-right"
                  size={20}
                  color={theme.colors.typography}
                  style={styles.buttonNextMonth}
                />
              </TouchableOpacity>
            </View>
          </View>
        </SquircleView>
      </View>
    ),
    [
      renderChartTooltip,
      theme.colors.accents.storm,
      theme.colors.dimmed,
      theme.colors.tint,
      theme.colors.typography,
      vm.chartData,
      vm.totalSpending,
    ],
  );

  useEffect(() => {
    navigation.setOptions({
      headerStyle: { backgroundColor: theme.colors.background },
      headerTitleStyle: {
        ...typography.bold,
        color: theme.colors.typography,
      },
      headerRight: () => (
        <TouchableOpacity
          onPress={() => navigation.navigate("ExpenseChat")}
          hitSlop={12}
        >
          <Octicons
            name="comment-discussion"
            size={20}
            color={theme.colors.typography}
          />
        </TouchableOpacity>
      ),
    });
  }, [navigation, theme.colors.background, theme.colors.typography]);

  const animatedSearchSheetIndex = useSharedValue<number>(0);
  const animatedSearchSheetPos = useSharedValue<number>(windowHeight);

  const keyExtractor = useCallback((item: ListItem) => item.id, []);

  return (
    <View style={commonStyles.flex}>
      <StatusBar animated style={statusBarStyle} />
      <List
        ref={vm.listRef}
        isLoading={false}
        isRefreshing={false}
        listProps={{
          renderItem,
          data: vm.groupedExpenses,
          keyExtractor,
          getItemType,
          stickyHeaderIndices: vm.stickyIndices,
          ItemSeparatorComponent: renderListItemSeparator,
          ListFooterComponent:
            vm.groupedExpenses.length > 0 ? renderListFooter : null,
          contentContainerStyle: styles.listContentContainer,
          ListHeaderComponent: renderListHeader,
          style: styles.list,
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
              cursorColor={theme.colors.accents.storm}
              onChangeText={vm.setSearchQuery}
              placeholder="Search item"
              placeholderTextColor={theme.colors.tint}
              returnKeyType="search"
              selectionColor={theme.colors.accents.storm}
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
          backgroundStyle={{ backgroundColor: theme.colors.background }}
          onChange={vm.handleSheetChanges}
          handleStyle={{ paddingVertical: spacing.m }}
          handleIndicatorStyle={{
            backgroundColor: theme.colors.dimmed,
            width: 40,
          }}
          footerComponent={renderFooter}
          stackBehavior="switch"
          topInset={spacing.l}
        >
          <BottomSheetView style={styles.sheetView}>
            <Text style={[typography.heading2]}>
              {vm.editedItem ? "edit expense" : "expense baru"}
            </Text>

            <View style={styles.containerFields}>
              <ExpenseDraftFields
                amountUnitLabel={vm.isKUom ? "K" : "Rp"}
                onAmountUnitPress={vm.toggleIsKUom}
                onDatePress={vm.openDatePicker}
                nameInput={
                  <Controller
                    control={vm.form.control}
                    name="name"
                    render={({
                      field: { onBlur, onChange, value },
                      formState: { defaultValues },
                    }) => (
                      <ExpenseDraftInput
                        ref={vm.inputExpenseNameRef}
                        inputComponent={BottomSheetTextInput}
                        autoFocus
                        defaultValue={defaultValues?.name}
                        onBlur={onBlur}
                        onChangeText={onChange}
                        onSubmitEditing={vm.focusToAmountInput}
                        placeholder="Beli apa?"
                        returnKeyType="next"
                        submitBehavior="submit"
                        value={value}
                      />
                    )}
                    rules={{ required: true }}
                  />
                }
                amountInput={
                  <Controller
                    control={vm.form.control}
                    name="amount"
                    render={({
                      field: { onBlur, onChange, value },
                      formState: { defaultValues },
                    }) => (
                      <ExpenseDraftInput
                        ref={vm.inputExpenseAmountRef}
                        inputComponent={BottomSheetTextInput}
                        defaultValue={defaultValues?.amount}
                        keyboardType="decimal-pad"
                        onBlur={onBlur}
                        onChangeText={onChange}
                        onKeyPress={
                          vm.handleOnBackspacePressWhenExpenseInputAmountEmpty
                        }
                        onSubmitEditing={vm.handleAmountInputOnSubmitEditing}
                        placeholder="Bayar berapa?"
                        returnKeyType="done"
                        value={value}
                      />
                    )}
                    rules={{ required: true }}
                  />
                }
                dateInput={
                  <Controller
                    control={vm.form.control}
                    name="date"
                    render={({ field: { value } }) => (
                      <ExpenseDraftInput
                        editable={false}
                        inputComponent={BottomSheetTextInput}
                        readOnly
                        placeholder="Kapan?"
                        value={vm.getFriendlyDateFormat(value)}
                        variant="date"
                      />
                    )}
                    rules={{ required: true }}
                  />
                }
              />
            </View>

            <View />
            <View />
            <View />
          </BottomSheetView>
        </BottomSheetModal>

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
                <Text style={[typography.heading4, typography.bold]}>
                  {vm.openedDayDetail?.displayDate.toLocaleUpperCase()}
                </Text>
                <Text style={styles.headerTotalSpendText}>
                  {vm.getTotalExpensesByDate()} TOTAL
                </Text>
              </View>

              <TouchableOpacity
                onPress={vm.handleFilterExpenseByDatePress}
                style={styles.filterExpensesContainer}
                hitSlop={15}
              >
                <Text style={styles.filterExpensesText}>Filter</Text>
                <Octicons
                  name="filter"
                  size={16}
                  color={theme.colors.typography}
                />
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

            <View />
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
        dividerColor={theme.colors.dimmed}
        confirmText="simpan"
        cancelText="batal"
        theme={datePickerTheme}
      />

      {/* Manually add bottom safe-area */}
      <View style={[commonStyles.bg, { height: bottomInset }]} />
    </View>
  );
}
