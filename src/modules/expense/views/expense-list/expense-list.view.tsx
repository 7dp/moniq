import { Expense } from "@/app/db";
import { List } from "@/core/components";
import { colors, commonStyles, spacing, typography } from "@/core/theme";
import { Feather } from "@expo/vector-icons";
import {
  BottomSheetBackdrop,
  BottomSheetBackdropProps,
  BottomSheetModal,
  BottomSheetModalProvider,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import { LegendListRenderItemProps } from "@legendapp/list";
import React, { useCallback } from "react";
import { Controller } from "react-hook-form";
import {
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ViewStyle,
} from "react-native";
import SquircleView from "react-native-fast-squircle";
import { SafeAreaView } from "react-native-safe-area-context";
import { Item } from "./components";
import { styles } from "./expense-list.styles";
import { useExpenseListViewModel } from "./expense-list.view-model";

export function ExpenseListView() {
  const vm = useExpenseListViewModel();

  const fabStyle: ViewStyle = {
    ...styles.createExpenseFab,
    marginBottom: vm.inset.bottom,
  };

  const renderItem = useCallback(
    ({ item }: LegendListRenderItemProps<Expense>) => {
      return <Item item={item} onPress={vm.handleItemPress} />;
    },
    []
  );

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        opacity={0.5}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        style={{ backgroundColor: "#1e2542ff" }}
      />
    ),
    []
  );

  return (
    <SafeAreaView edges={["bottom"]} style={commonStyles.flex}>
      <List
        ref={vm.listRef}
        isLoading={false}
        isRefreshing={false}
        listProps={{
          renderItem,
          data: vm.expense,
          keyExtractor: (item) => item.id.toString(),
        }}
        refreshFn={vm.handleRefresh}
        setPage={vm.setPage}
      />
      <SquircleView style={fabStyle}>
        <TouchableOpacity
          style={[commonStyles.colCenter, commonStyles.flex]}
          onPress={vm.openSheet}
        >
          <Feather name="plus" size={28} color={colors.black85} />
        </TouchableOpacity>
      </SquircleView>

      <BottomSheetModalProvider>
        <BottomSheetModal
          ref={vm.bottomSheetRef}
          backdropComponent={renderBackdrop}
          onChange={vm.handleSheetChanges}
          handleStyle={{ paddingVertical: spacing.m }}
          handleIndicatorStyle={{ backgroundColor: "gainsboro", width: 40 }}
        >
          <BottomSheetView style={styles.sheetView}>
            <Controller
              control={vm.form.control}
              name="name"
              render={({
                field: { onBlur, onChange, value },
                formState: { defaultValues },
              }) => (
                <TextInput
                  ref={vm.inputExpenseNameRef}
                  placeholder="Beli apa?"
                  style={styles.expenseAmountInput}
                  defaultValue={defaultValues?.name}
                  returnKeyType="next"
                  onChangeText={onChange}
                  onBlur={onBlur}
                  value={value}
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
                  <TextInput
                    ref={vm.inputExpenseAmountRef}
                    placeholder="Harga"
                    style={styles.expenseAmountInput}
                    defaultValue={defaultValues?.amount}
                    returnKeyType="done"
                    onChangeText={onChange}
                    onBlur={onBlur}
                    keyboardType="number-pad"
                    value={value}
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
            <View />
            <SquircleView
              cornerSmoothing={1}
              style={styles.confirmExpenseButton}
            >
              <TouchableOpacity
                style={[commonStyles.colCenter, commonStyles.flex]}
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
          </BottomSheetView>
        </BottomSheetModal>
      </BottomSheetModalProvider>
    </SafeAreaView>
  );
}
