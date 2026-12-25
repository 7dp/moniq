import { spacing, typography } from "@/core/theme";
import { Feather } from "@expo/vector-icons";
import { ModalBottomSheet } from "@swmansion/react-native-bottom-sheet";
import dayjs from "dayjs";
import { Controller } from "react-hook-form";
import {
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import DatePicker from "react-native-date-picker";
import SquircleView from "react-native-fast-squircle";
import { useReanimatedKeyboardAnimation } from "react-native-keyboard-controller";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { useUnistyles } from "react-native-unistyles";
import { ExpenseDraftFields, ExpenseDraftInput } from "../../../components";
import {
  MAX_EXPENSE_NAME_LENGTH,
  parseExpenseFormAmount,
} from "../../../domain";
import { styles } from "../expense-list.styles";
import type { useExpenseListViewModel } from "../expense-list.view-model";

export type ExpenseEditorModel = Pick<
  ReturnType<typeof useExpenseListViewModel>,
  | "mainSheetIndex"
  | "handleEditorSheetIndexChange"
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
  scrimColor: string;
  scrimOpacity: number;
};

export function ExpenseEditorSheet({ vm, scrimColor, scrimOpacity }: Props) {
  const { theme, rt } = useUnistyles();
  const datePickerTheme = rt.themeName === "dark" ? "dark" : "light";
  const { height: keyboardHeight } = useReanimatedKeyboardAnimation();
  const bottomInset = vm.inset.bottom;
  const keyboardPaddingStyle = useAnimatedStyle(() => ({
    paddingBottom: Math.max(bottomInset, -keyboardHeight.value) + spacing.s,
  }));

  return (
    <>
      <ModalBottomSheet
        lazy
        settleDuration={350}
        animateContentHeight={false}
        detents={[
          0,
          {
            value: "content",
            scrimOpacity,
          },
        ]}
        index={vm.mainSheetIndex}
        onIndexChange={vm.handleEditorSheetIndexChange}
        onCloseRequest={() => vm.handleEditorSheetIndexChange(0)}
        onSettle={vm.handleSheetChanges}
        scrimColor={scrimColor}
        surface={<View style={styles.sheetSurface} />}
        surfaceStyle={{ borderTopLeftRadius: 24, borderTopRightRadius: 24 }}
      >
        <View style={styles.sheetHandle}>
          <View
            style={[
              styles.sheetHandleIndicator,
              { backgroundColor: theme.colors.dimmed },
            ]}
          />
        </View>
        <ScrollView
          contentContainerStyle={styles.sheetView}
          keyboardShouldPersistTaps="handled"
          style={{ flexGrow: 0 }}
        >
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
                      inputComponent={TextInput}
                      autoFocus
                      defaultValue={defaultValues?.name}
                      onBlur={onBlur}
                      onChangeText={onChange}
                      onSubmitEditing={vm.focusToAmountInput}
                      placeholder="beli apa?"
                      maxLength={MAX_EXPENSE_NAME_LENGTH}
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
                      inputComponent={TextInput}
                      defaultValue={defaultValues?.amount}
                      keyboardType="decimal-pad"
                      onBlur={onBlur}
                      onChangeText={onChange}
                      onKeyPress={
                        vm.handleOnBackspacePressWhenExpenseInputAmountEmpty
                      }
                      onSubmitEditing={vm.handleAmountInputOnSubmitEditing}
                      placeholder="bayar berapa?"
                      returnKeyType="done"
                      value={value}
                    />
                  )}
                  rules={{
                    required: true,
                    validate: (value) =>
                      parseExpenseFormAmount(value, vm.isKUom) !== null,
                  }}
                />
              }
              dateInput={
                <Controller
                  control={vm.form.control}
                  name="date"
                  render={({ field: { value } }) => (
                    <ExpenseDraftInput
                      editable={false}
                      inputComponent={TextInput}
                      readOnly
                      placeholder="kapan?"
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
        </ScrollView>

        <Animated.View style={[styles.footerContainer, keyboardPaddingStyle]}>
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
        </Animated.View>
      </ModalBottomSheet>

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
