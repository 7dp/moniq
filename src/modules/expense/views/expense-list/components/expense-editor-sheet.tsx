import { spacing, typography } from "@/core/theme";
import { Feather } from "@expo/vector-icons";
import { ModalBottomSheet } from "@swmansion/react-native-bottom-sheet";
import dayjs from "dayjs";
import { useRef } from "react";
import { Controller, type UseFormReturn } from "react-hook-form";
import {
  Alert,
  Keyboard,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  type TextInputKeyPressEvent,
} from "react-native";
import DatePicker from "react-native-date-picker";
import SquircleView from "react-native-fast-squircle";
import { useReanimatedKeyboardAnimation } from "react-native-keyboard-controller";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useUnistyles } from "react-native-unistyles";
import { ExpenseDraftFields, ExpenseDraftInput } from "../../../components";
import {
  InvalidExpenseAmountError,
  MAX_EXPENSE_NAME_LENGTH,
  parseExpenseFormAmount,
  type Expense,
  type ExpenseFormValues,
} from "../../../domain";
import { getFriendlyDateLabel } from "../../../utils";
import { styles } from "../expense-list.styles";

export type ExpenseEditorModel = {
  form: UseFormReturn<ExpenseFormValues>;
  isKUom: boolean;
  toggleIsKUom: () => void;
  editedItem: Expense | null;
  isDatePickerOpen: boolean;
  mainSheetIndex: number;
  setMainSheetIndex: (index: number) => void;
  openDatePicker: () => void;
  closeDatePicker: () => void;
  confirmDateSelection: (date: Date) => void;
  resetEditor: () => void;
  saveExpense: () => Promise<void>;
};

type Props = {
  editor: ExpenseEditorModel;
  scrimColor: string;
  scrimOpacity: number;
};

export function ExpenseEditorSheet({ editor, scrimColor, scrimOpacity }: Props) {
  const { theme, rt } = useUnistyles();
  const datePickerTheme = rt.themeName === "dark" ? "dark" : "light";
  const { height: keyboardHeight } = useReanimatedKeyboardAnimation();
  const { bottom: bottomInset } = useSafeAreaInsets();
  const nameInputRef = useRef<TextInput>(null);
  const amountInputRef = useRef<TextInput>(null);
  const keyboardPaddingStyle = useAnimatedStyle(() => ({
    paddingBottom: Math.max(bottomInset, -keyboardHeight.value) + spacing.s,
  }));
  const { form, isKUom } = editor;

  function handleEditorSheetIndexChange(index: number) {
    if (index === 0) {
      nameInputRef.current?.blur();
      amountInputRef.current?.blur();
      Keyboard.dismiss();
    }
    editor.setMainSheetIndex(index);
  }

  function handleSheetChanges(index: number) {
    if (index === 0) {
      editor.resetEditor();
      if (Keyboard.isVisible()) Keyboard.dismiss();
    }
  }

  function focusToAmountInput() {
    amountInputRef.current?.focus();
  }

  function handleAmountInputOnSubmitEditing() {
    amountInputRef.current?.blur();
    Keyboard.dismiss();
  }

  function handleOnBackspacePressWhenExpenseInputAmountEmpty(
    event: TextInputKeyPressEvent,
  ) {
    if (form.getValues("amount").length === 0 && event.nativeEvent.key === "Backspace") {
      nameInputRef.current?.focus();
    }
  }

  function confirmDateSelection(date: Date) {
    editor.confirmDateSelection(date);
    Keyboard.dismiss();
  }

  async function handleSaveExpense() {
    await form.handleSubmit(
      async () => {
        try {
          await editor.saveExpense();
          handleEditorSheetIndexChange(0);
        } catch (error) {
          if (error instanceof InvalidExpenseAmountError) {
            Alert.alert("nominal tidak valid", error.message);
          }
          // Repository errors are shown by useExpenseErrorToast.
        }
      },
      () => {
        Alert.alert("periksa expense", "nama dan nominal harus valid.");
      },
    )();
  }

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
        index={editor.mainSheetIndex}
        onIndexChange={handleEditorSheetIndexChange}
        onCloseRequest={() => handleEditorSheetIndexChange(0)}
        onSettle={handleSheetChanges}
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
            {editor.editedItem ? "edit expense" : "expense baru"}
          </Text>

          <View style={styles.containerFields}>
            <ExpenseDraftFields
              amountUnitLabel={isKUom ? "K" : "Rp"}
              onAmountUnitPress={editor.toggleIsKUom}
              onDatePress={editor.openDatePicker}
              nameInput={
                <Controller
                  control={form.control}
                  name="name"
                  render={({
                    field: { onBlur, onChange, value },
                    formState: { defaultValues },
                  }) => (
                    <ExpenseDraftInput
                      ref={nameInputRef}
                      inputComponent={TextInput}
                      autoFocus
                      defaultValue={defaultValues?.name}
                      onBlur={onBlur}
                      onChangeText={onChange}
                      onSubmitEditing={focusToAmountInput}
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
                  control={form.control}
                  name="amount"
                  render={({
                    field: { onBlur, onChange, value },
                    formState: { defaultValues },
                  }) => (
                    <ExpenseDraftInput
                      ref={amountInputRef}
                      inputComponent={TextInput}
                      defaultValue={defaultValues?.amount}
                      keyboardType="decimal-pad"
                      onBlur={onBlur}
                      onChangeText={onChange}
                      onKeyPress={
                        handleOnBackspacePressWhenExpenseInputAmountEmpty
                      }
                      onSubmitEditing={handleAmountInputOnSubmitEditing}
                      placeholder="bayar berapa?"
                      returnKeyType="done"
                      value={value}
                    />
                  )}
                  rules={{
                    required: true,
                    validate: (value) =>
                      parseExpenseFormAmount(value, isKUom) !== null,
                  }}
                />
              }
              dateInput={
                <Controller
                  control={form.control}
                  name="date"
                  render={({ field: { value } }) => (
                    <ExpenseDraftInput
                      editable={false}
                      inputComponent={TextInput}
                      readOnly
                      placeholder="kapan?"
                      value={getFriendlyDateLabel(value)}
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
              onPress={handleSaveExpense}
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
        open={editor.isDatePickerOpen}
        date={dayjs(form.getValues("date")).toDate()}
        onConfirm={confirmDateSelection}
        onCancel={editor.closeDatePicker}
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
