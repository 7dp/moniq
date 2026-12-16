import { useAppDependencies } from "@/app/dependencies-provider";
import { useNavigation } from "@/app/navigator";
import { List } from "@/core/components";
import {
  commonStyles,
  spacing,
  typography,
  windowHeight,
  windowWidth,
} from "@/core/theme";
import {
  ExpenseDraftFields,
  ExpenseDraftInput,
} from "../../components";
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
import { useHeaderHeight } from "@react-navigation/elements";
import dayjs from "dayjs";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import React, { useEffect } from "react";
import { Controller } from "react-hook-form";
import { Text, TouchableOpacity, View } from "react-native";
import DatePicker from "react-native-date-picker";
import SquircleView from "react-native-fast-squircle";
import { BarChart, yAxisSides } from "react-native-gifted-charts";
import { useSharedValue } from "react-native-reanimated";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import { useUnistyles } from "react-native-unistyles";
import { getFormatShortID, getFormattedAmount } from "../../utils";
import { useExpenseErrorToast } from "../hooks";
import { AddButton, Item } from "./components";
import { SearchButton } from "./components/search-button";
import { styles } from "./expense-list.styles";
import { useExpenseListViewModel } from "./expense-list.view-model";
import type { ExpenseListHeader, ExpenseListRow } from "./expense-list.types";

const GRADIENT_START = { x: 0, y: 0 };
const GRADIENT_END = { x: 1, y: 1 };
const RADIAL_GLOW_ID = "expense-list-radial-glow";
const RADIAL_EMITTER_ID = "expense-list-radial-emitter";

function ListHeader({
  data,
  onPress,
}: {
  data: ExpenseListHeader;
  onPress: (item: ExpenseListHeader) => void;
}) {
  const { theme } = useUnistyles();

  return (
    <View style={styles.headerContainer}>
      <Text style={styles.headerDateText}>
        {data.displayDate.toLocaleUpperCase()}
      </Text>

      <TouchableOpacity
        onPress={() => onPress(data)}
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
  const { expense, feedback } = useAppDependencies();
  const vm = useExpenseListViewModel(expense.repository, feedback);

  useExpenseErrorToast(vm.actionError, feedback);

  const navigation = useNavigation();
  const headerHeight = useHeaderHeight();
  const { bottom: bottomInset } = useSafeAreaInsets();
  const animatedSearchSheetIndex = useSharedValue<number>(0);
  const animatedSearchSheetPos = useSharedValue<number>(windowHeight);

  const { theme, rt } = useUnistyles();
  const isDarkTheme = rt.themeName === "dark";
  const datePickerTheme = isDarkTheme ? "dark" : "light";
  const statusBarStyle = isDarkTheme ? "light" : "dark";

  const isCurrentMonth = vm.isCurrentMonth();
  const monthTitle = vm.getMonthTitle();
  const activeMonthShortLabel = dayjs(vm.dateRange.start)
    .format("MMM")
    .toLowerCase();
  const previousMonthLabel = dayjs(vm.dateRange.start)
    .subtract(1, "month")
    .format("MMM")
    .toLocaleUpperCase();
  const nextMonthLabel = dayjs(vm.dateRange.start)
    .add(1, "month")
    .format("MMM")
    .toLocaleUpperCase();
  const shouldShowWeekNumber = vm.shouldShowWeekNumber();
  const activeMonthRelativeLabel = shouldShowWeekNumber
    ? ""
    : dayjs(vm.dateRange.start).fromNow();
  const currentMonthButtonLabel = dayjs().format("MMM").toLocaleLowerCase();
  const weekOfMonth = vm.getWeekOfMonth();
  const dayOfMonth = vm.getDayOfMonth();
  // Gifted Charts animates bar heights only on mount, so remount only when chart values change.
  const chartKey = `${vm.dateRange.start}:${vm.dateRange.end}:${vm.chartData
    .map((item) => `${item.label}:${item.value}`)
    .join("|")}`;
  const isFebruary = dayjs(vm.dateRange.start).isSame(
    dayjs().set("month", 1),
    "month",
  );

  const animationConfigs = useBottomSheetSpringConfigs({
    damping: 115,
    stiffness: 1200,
  });

  useEffect(() => {
    navigation.setOptions({
      headerTransparent: true,
      headerStyle: { backgroundColor: "transparent" },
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
  }, [navigation, theme.colors.typography]);

  function renderItem({ item }: { item: ExpenseListRow }) {
    if (item.type === "header") {
      return (
        <ListHeader data={item} onPress={vm.handleSectionHeaderListPress} />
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
  }

  function getItemType(item: ExpenseListRow) {
    return item.type;
  }

  function renderBackdrop(props: BottomSheetBackdropProps) {
    return (
      <BottomSheetBackdrop
        {...props}
        opacity={0.6}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        style={{ backgroundColor: theme.colors.activeTint }}
      />
    );
  }

  function renderFooter(props: BottomSheetFooterProps) {
    return (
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
    );
  }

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

  function renderListItemSeparator({
    leadingItem,
  }: {
    leadingItem: ExpenseListRow;
  }) {
    if (leadingItem.type === "header") {
      return null;
    }
    if (leadingItem.type === "item" && leadingItem.isLast) {
      return null;
    }
    return <View style={styles.listItemSeparator} />;
  }

  function renderListFooter() {
    return (
      <View style={styles.listFooter}>
        <Text style={[typography.heading5, typography.description]}>
          sudah di akhir mutasi
        </Text>
      </View>
    );
  }

  function renderSearchHandle() {
    return <SearchButton onPress={vm.handleSearchButtonPress} />;
  }

  function renderChartTooltip(item: { label: string; value: number }) {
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
  }

  function renderListHeader() {
    return (
      <View style={commonStyles.gap}>
        <View style={styles.containerStats}>
          {/* Today spent */}
          {isCurrentMonth && (
            <LinearGradient
              colors={theme.gradients.statCard}
              start={GRADIENT_START}
              end={GRADIENT_END}
              style={styles.cardMonthStats}
            >
              <Text style={[typography.heading5, typography.lowEmphasize]}>
                EXP HARI INI
              </Text>
              <Text style={typography.heading3}>
                {getFormatShortID(vm.dashboardStats.todayAmount)}
              </Text>
            </LinearGradient>
          )}

          {/* Month spent */}
          <LinearGradient
            colors={theme.gradients.statCard}
            start={GRADIENT_START}
            end={GRADIENT_END}
            style={styles.cardMonthStats}
          >
            <Text
              style={[
                typography.heading5,
                typography.lowEmphasize,
                typography.uppercase,
              ]}
            >
              EXP {activeMonthShortLabel}
            </Text>
            <Text style={typography.heading3}>
              {getFormatShortID(vm.dashboardStats.monthAmount)}
            </Text>
          </LinearGradient>

          {/* Avg month spent */}
          <LinearGradient
            colors={theme.gradients.statCard}
            start={GRADIENT_START}
            end={GRADIENT_END}
            style={styles.cardMonthStats}
          >
            <Text style={[typography.heading5, typography.lowEmphasize]}>
              AVG/HARI
            </Text>
            <Text style={typography.heading3}>
              {getFormatShortID(vm.dashboardStats.avgDailyAmount)}
            </Text>
          </LinearGradient>
        </View>

        <SquircleView style={styles.containerInfo}>
          <LinearGradient
            colors={theme.gradients.chartPanel}
            start={GRADIENT_START}
            end={GRADIENT_END}
            style={styles.containerInfoGradient}
          >
            <View style={styles.containerMonthHeader}>
              <View style={styles.containerMonthTitle}>
                <Text
                  style={[
                    typography.heading4,
                    typography.bold,
                    typography.uppercase,
                  ]}
                >
                  {monthTitle}
                </Text>
                <Text style={[typography.heading5, typography.description]}>
                  {shouldShowWeekNumber ? (
                    <Text style={[typography.heading5, typography.description]}>
                      {"minggu ke "}
                      <Text
                        style={[
                          typography.heading5,
                          typography.description,
                          typography.semibold,
                        ]}
                      >
                        {weekOfMonth}
                      </Text>
                      {", hari ke "}
                      <Text
                        style={[
                          typography.heading5,
                          typography.description,
                          typography.semibold,
                        ]}
                      >
                        {dayOfMonth}
                      </Text>
                    </Text>
                  ) : (
                    activeMonthRelativeLabel
                  )}
                </Text>
              </View>

              {!isCurrentMonth && (
                <TouchableOpacity
                  onPress={vm.backToCurrentMonth}
                  style={styles.buttonCurrentMonth}
                  hitSlop={15}
                >
                  <Text style={styles.buttonCurrentMonthText}>
                    back to {currentMonthButtonLabel}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.chartRootContainer}>
              <SquircleView style={styles.chartContainer}>
                <BarChart
                  key={chartKey}
                  data={vm.chartData}
                  adjustToWidth={isFebruary}
                  animationDuration={300}
                  barStyle={styles.bar}
                  endSpacing={isFebruary ? 22.6 : 10}
                  initialSpacing={spacing.m}
                  formatYLabel={(label) => getFormatShortID(parseInt(label))}
                  frontColor={theme.colors.activeTint}
                  gradientColor={theme.colors.accents.storm}
                  height={130}
                  barWidth={isFebruary ? undefined : 38}
                  spacing={isFebruary ? undefined : 15}
                  barBorderTopLeftRadius={10}
                  barBorderTopRightRadius={10}
                  isAnimated
                  leftShiftForLastIndexTooltip={75}
                  noOfSections={4}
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
                  hitSlop={15}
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
                      {previousMonthLabel}
                    </Text>
                  </View>
                </TouchableOpacity>

                <View style={[commonStyles.colCenter, commonStyles.flex]}>
                  <Text
                    numberOfLines={1}
                    style={[typography.heading5, typography.lowEmphasize]}
                  >
                    {monthTitle.toLocaleUpperCase()}
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={() => vm.handleChangeMonth("next")}
                  style={styles.buttonPrevNextMonth}
                  hitSlop={15}
                >
                  <View style={[commonStyles.flex, commonStyles.itemsEnd]}>
                    <Text
                      style={[
                        typography.heading5,
                        typography.semibold,
                        { includeFontPadding: false },
                      ]}
                    >
                      {nextMonthLabel}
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
          </LinearGradient>
        </SquircleView>
      </View>
    );
  }

  function keyExtractor(item: ExpenseListRow) {
    return item.id;
  }

  const expenseListProps = {
    renderItem,
    data: vm.groupedExpenses,
    keyExtractor,
    getItemType,
    stickyHeaderIndices: vm.stickyIndices,
    ItemSeparatorComponent: renderListItemSeparator,
    ListFooterComponent:
      vm.groupedExpenses.length > 0 ? renderListFooter : null,
    contentContainerStyle: styles.listContentContainer,
    ListHeaderComponent: renderListHeader(),
    ListHeaderComponentStyle: styles.listHeaderComponent,
    style: styles.list,
  };

  const listViewportStyle = [styles.listViewport, { paddingTop: headerHeight }];

  if (vm.loadError) {
    return (
      <View style={[styles.screen, commonStyles.colCenter]}>
        <StatusBar animated style={statusBarStyle} />
        <Text style={[typography.heading3, typography.description]}>
          Data expense gagal dimuat.
        </Text>
        <TouchableOpacity onPress={vm.retryLoad}>
          <Text style={[typography.description, typography.semibold]}>
            Retry
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <StatusBar animated style={statusBarStyle} />
      <View pointerEvents="none" style={styles.ambientBackground}>
        <Svg
          height="100%"
          preserveAspectRatio="none"
          style={styles.ambientSvg}
          width="100%"
        >
          <Defs>
            <RadialGradient
              id={RADIAL_GLOW_ID}
              cx="42%"
              cy="-2%"
              rx="118%"
              ry="58%"
              fx="34%"
              fy="-8%"
            >
              <Stop
                offset="0%"
                stopColor={theme.colors.activeTint}
                stopOpacity={isDarkTheme ? 0.32 : 0.18}
              />
              <Stop
                offset="52%"
                stopColor={theme.colors.accents.storm}
                stopOpacity={isDarkTheme ? 0.16 : 0.1}
              />
              <Stop
                offset="100%"
                stopColor={theme.colors.background}
                stopOpacity={0}
              />
            </RadialGradient>
            <RadialGradient
              id={RADIAL_EMITTER_ID}
              cx="34%"
              cy="-8%"
              rx="34%"
              ry="20%"
              fx="34%"
              fy="-8%"
            >
              <Stop
                offset="0%"
                stopColor={theme.colors.activeTint}
                stopOpacity={isDarkTheme ? 0.82 : 0.46}
              />
              <Stop
                offset="46%"
                stopColor={theme.colors.accents.storm}
                stopOpacity={isDarkTheme ? 0.18 : 0.1}
              />
              <Stop
                offset="100%"
                stopColor={theme.colors.background}
                stopOpacity={0}
              />
            </RadialGradient>
          </Defs>
          <Rect height="100%" width="100%" fill={`url(#${RADIAL_GLOW_ID})`} />
          <Rect
            height="100%"
            width="100%"
            fill={`url(#${RADIAL_EMITTER_ID})`}
          />
        </Svg>
      </View>
      <View style={listViewportStyle}>
        <List
          ref={vm.listRef}
          isLoading={vm.isLoading}
          isRefreshing={vm.isLoading}
          listProps={expenseListProps}
          refreshFn={vm.handlePullRefresh}
        />
      </View>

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
        handleComponent={renderSearchHandle}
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
                <Text style={[typography.heading5, typography.bold]}>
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
