import { List } from "@/core/components";
import { colors, commonStyles, spacing, typography } from "@/core/theme";
import { Feather, Octicons } from "@expo/vector-icons";
import {
  BottomSheetBackdrop,
  BottomSheetBackdropProps,
  BottomSheetFooter,
  BottomSheetFooterProps,
  BottomSheetModal,
  BottomSheetModalProvider,
  BottomSheetScrollView,
  BottomSheetTextInput,
  BottomSheetView,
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
import { SafeAreaView } from "react-native-safe-area-context";
import { getFormattedAmount } from "../../utils";
import { Item } from "./components";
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
                  Simpan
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
                  Tambah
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
          Sudah sampai di akhir mutasi
        </Text>
      </View>
    ),
    []
  );

  const renderListHeader = () => (
    <View style={styles.containerInfo}>
      <View>
        <Feather name="bar-chart-2" size={28} color={colors.purple} />
      </View>
      <View>
        <Text style={typography.heading2}>
          {getFormattedAmount(vm.totalAmountByDateRange)}
        </Text>
        <Text style={typography.heading5}>sudah terpakai di minggu ini</Text>
      </View>
    </View>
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
          ListFooterComponent: renderListFooter,
          contentContainerStyle: styles.listContentContainer,
          ListHeaderComponent: renderListHeader,
        }}
        refreshFn={vm.handlePullRefresh}
        setPage={vm.setPage}
      />
      <SquircleView cornerSmoothing={0.8} style={fabStyle}>
        <TouchableOpacity
          style={[commonStyles.colCenter, commonStyles.flex]}
          onPress={vm.openSheet}
        >
          <Feather name="plus" size={30} color={colors.white} />
        </TouchableOpacity>
      </SquircleView>

      <BottomSheetModalProvider>
        <BottomSheetModal
          ref={vm.bottomSheetRef}
          backdropComponent={renderBackdrop}
          onChange={vm.handleSheetChanges}
          handleStyle={{ paddingVertical: spacing.m }}
          handleIndicatorStyle={{ backgroundColor: "gainsboro", width: 40 }}
          footerComponent={renderFooter}
          stackBehavior="push"
        >
          <BottomSheetView style={styles.sheetView}>
            <Text style={[typography.heading2]}>
              {vm.editedItem ? "Edit Pengeluaran" : "Pengeluaran Baru"}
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
          backdropComponent={renderBackdrop}
          onChange={vm.handleDayDetailSheetChanges}
          handleStyle={{ paddingVertical: spacing.m }}
          handleIndicatorStyle={{ backgroundColor: "gainsboro", width: 40 }}
          footerComponent={renderDayDetailSheetFooter}
          stackBehavior="push"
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
              {vm.expensesByDate.map((item, index, arr) => {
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
        title="Kapan?"
        dividerColor="gray"
        confirmText="Simpan"
        cancelText="Batal"
        theme="light"
      />
    </SafeAreaView>
  );
}
