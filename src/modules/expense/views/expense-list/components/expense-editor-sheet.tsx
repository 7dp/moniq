import { spacing, typography } from "@/core/theme";
import { Feather } from "@expo/vector-icons";
import {
  BottomSheetBackdropProps,
  BottomSheetFooter,
  BottomSheetFooterProps,
  BottomSheetModal,
  BottomSheetTextInput,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import dayjs from "dayjs";
import { ComponentProps } from "react";
import { Controller } from "react-hook-form";
import { Text, TouchableOpacity, View } from "react-native";
import DatePicker from "react-native-date-picker";
import SquircleView from "react-native-fast-squircle";
import { useUnistyles } from "react-native-unistyles";
import { ExpenseDraftFields, ExpenseDraftInput } from "../../../components";
import { styles } from "../expense-list.styles";
import type { useExpenseListViewModel } from "../expense-list.view-model";

export type ExpenseEditorModel = Pick<
  ReturnType<typeof useExpenseListViewModel>,
  | "bottomSheetRef"
  | "closeDatePicker"
  | "confirmDateSelection"
  | "editedItem"
  | "focusToAmountInput"
  | "form"
  | "getFriendlyDateFormat"
  | "handleAmountInputOnSubmitEditing"
  | "handleOnBackspacePressWhenExpenseInputAmountEmpty"
  | "handleSaveExpense"
  | "handleSheetChanges"
  | "inputExpenseAmountRef"
  | "inputExpenseNameRef"
  | "inset"
  | "isDatePickerOpen"
  | "isKUom"
  | "openDatePicker"
  | "toggleIsKUom"
>;

type Props = {
  vm: ExpenseEditorModel;
  animationConfigs: ComponentProps<typeof BottomSheetModal>["animationConfigs"];
  renderBackdrop: (props: BottomSheetBackdropProps) => React.ReactElement;
};

export function ExpenseEditorSheet({
  vm,
  animationConfigs,
  renderBackdrop,
}: Props) {
  const { theme, rt } = useUnistyles();
  const datePickerTheme = rt.themeName === "dark" ? "dark" : "light";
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

  return (
    <>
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
    </>
  );
}
