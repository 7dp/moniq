import { useAppDependencies } from "@/app/dependencies-provider";
import { useNavigation } from "@/app/navigator";
import { commonStyles, typography } from "@/core/theme";
import { ExpenseDraftFields, ExpenseDraftInput } from "../../components";
import { MAX_EXPENSE_NAME_LENGTH } from "../../domain";
import { Ionicons } from "@expo/vector-icons";
import dayjs from "dayjs";
import React, { useEffect } from "react";
import { Controller } from "react-hook-form";
import { Text, TextInput, TouchableOpacity, View } from "react-native";
import DatePicker from "react-native-date-picker";
import SquircleView from "react-native-fast-squircle";
import {
  KeyboardChatScrollView,
  KeyboardStickyView,
} from "react-native-keyboard-controller";
import { SafeAreaView } from "react-native-safe-area-context";
import { useUnistyles } from "react-native-unistyles";
import { useExpenseErrorToast } from "../hooks";
import { styles } from "./expense-chat.styles";
import { useExpenseChatViewModel } from "./expense-chat.view-model";

export function ExpenseChatView() {
  const { theme, rt } = useUnistyles();
  const datePickerTheme = rt.themeName === "dark" ? "dark" : "light";
  const navigation = useNavigation();

  const { expense, feedback } = useAppDependencies();
  const vm = useExpenseChatViewModel(expense.repository);

  useExpenseErrorToast(vm.actionError, feedback);

  useEffect(() => {
    navigation.setOptions({
      headerTintColor: theme.colors.typography,
      headerStyle: { backgroundColor: theme.colors.background },
    });
  }, [navigation, theme.colors.background, theme.colors.typography]);

  function renderEmptyState() {
    if (vm.messages.length > 0) return null;

    return (
      <View style={styles.emptyState}>
        <Text style={typography.heading2}>
          tulis expense seperti kamu chat biasa
        </Text>
        <Text style={[typography.heading5, typography.description]}>
          aku akan bantu ubah jadi draft expense yang bisa kamu cek dulu sebelum
          disimpan.
        </Text>
        <View style={styles.examplesContainer}>
          {vm.EXAMPLE_PROMPTS.map((example) => (
            <TouchableOpacity
              key={example}
              onPress={() => vm.setComposerValue(example)}
              style={styles.exampleChip}
            >
              <Text style={typography.heading5}>{example}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  }

  function renderDraftCard() {
    if (!vm.parsedDraft || !vm.validation) return null;

    return (
      <View style={styles.previewCard}>
        <Text style={[typography.heading3]}>{"expense baru"}</Text>

        <View style={styles.containerFields}>
          <ExpenseDraftFields
            amountUnitLabel={vm.isKUom ? "K" : "Rp"}
            onAmountUnitPress={vm.handleToggleAmountUnit}
            onDatePress={() => vm.setIsDatePickerOpen(true)}
            nameInput={
              <Controller
                control={vm.form.control}
                name="name"
                render={({ field: { onBlur, onChange, value } }) => (
                  <ExpenseDraftInput
                    inputComponent={TextInput}
                    onBlur={onBlur}
                    onFocus={(e) => vm.setInputFocusTo("name")}
                    onChangeText={onChange}
                    placeholder="beli apa?"
                    maxLength={MAX_EXPENSE_NAME_LENGTH}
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
                render={({ field: { onBlur, onChange, value } }) => (
                  <ExpenseDraftInput
                    inputComponent={TextInput}
                    keyboardType="decimal-pad"
                    onBlur={onBlur}
                    onFocus={(e) => vm.setInputFocusTo("amount")}
                    onChangeText={onChange}
                    placeholder="bayar berapa?"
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
                    inputComponent={TextInput}
                    placeholder="kapan?"
                    value={vm.getFriendlyDateLabel(value)}
                    variant="date"
                  />
                )}
                rules={{ required: true }}
              />
            }
          />
        </View>

        {vm.validation.missingFields.length ? (
          <View style={styles.statusRow}>
            {vm.validation.missingFields.map((field) => (
              <View key={field} style={[styles.badge, styles.badgeDanger]}>
                <Text style={typography.heading5}>butuh {field}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {vm.previewNotes.length ? (
          <View style={styles.notesList}>
            {vm.previewNotes.map((note) => (
              <Text
                key={note}
                style={[typography.heading5, typography.description]}
              >
                {`\u2022 ${note}`}
              </Text>
            ))}
          </View>
        ) : null}

        <View />
        <TouchableOpacity
          accessibilityState={{ disabled: vm.isSaveDisabled }}
          disabled={vm.isSaveDisabled}
          onPress={vm.handleSave}
          style={[
            styles.saveButton,
            vm.isSaveDisabled && styles.saveButtonDisabled,
          ]}
          testID="expense-chat-save-button"
        >
          <Text
            style={[
              typography.heading3,
              {
                color: vm.isSaveDisabled
                  ? theme.colors.tint
                  : theme.colors.background,
              },
            ]}
          >
            {vm.isSaving ? "menyimpan..." : "simpan"}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <SafeAreaView edges={["bottom"]} style={styles.screen}>
      <View style={commonStyles.flex}>
        <KeyboardChatScrollView
          ref={vm.scrollViewRef}
          contentContainerStyle={[
            styles.content,
            {
              paddingBottom:
                vm.insets.bottom < 40 ? 80 : vm.insets.bottom * 1.5,
            },
          ]}
          extraContentPadding={vm.extraContentPadding}
          keyboardLiftBehavior="never"
          keyboardShouldPersistTaps="handled"
          offset={vm.insets.bottom}
        >
          {renderEmptyState()}

          {vm.messages.map((message) => {
            const isUser = message.role === "user";

            return (
              <View
                key={message.id}
                style={
                  isUser ? styles.messageRowUser : styles.messageRowAssistant
                }
              >
                <View
                  style={isUser ? styles.bubbleUser : styles.bubbleAssistant}
                >
                  <Text
                    style={[
                      typography.heading4,
                      isUser ? { color: theme.colors.background } : null,
                    ]}
                  >
                    {message.text}
                  </Text>
                </View>
              </View>
            );
          })}

          {renderDraftCard()}
        </KeyboardChatScrollView>

        <KeyboardStickyView
          offset={{ opened: vm.insets.bottom }}
          enabled={vm.inputFocusTo !== "name" && vm.inputFocusTo !== "amount"}
          style={styles.stickyView}
        >
          <SquircleView cornerSmoothing={1} style={styles.composerActions}>
            <TextInput
              autoFocus
              cursorColor={theme.colors.accents.storm}
              multiline
              onChangeText={vm.setComposerValue}
              onFocus={(e) => vm.setInputFocusTo("chat")}
              onLayout={vm.onInputLayout}
              placeholder={vm.COMPOSER_PLACEHOLDER}
              placeholderTextColor={theme.colors.tint}
              selectionColor={theme.colors.accents.storm}
              selectionHandleColor={theme.colors.accents.storm}
              style={styles.composerInput}
              testID="expense-chat-composer-input"
              underlineColorAndroid="transparent"
              value={vm.composerValue}
            />
            <SquircleView cornerSmoothing={1} style={styles.squircleContainer}>
              <TouchableOpacity
                disabled={!vm.composerValue.trim()}
                onPress={() => vm.handleSend()}
                style={styles.sendButton}
                testID="expense-chat-send-button"
              >
                <Ionicons
                  color={
                    !vm.composerValue.trim()
                      ? theme.colors.dimmed
                      : theme.colors.background
                  }
                  name="send"
                  size={22}
                />
              </TouchableOpacity>
            </SquircleView>
          </SquircleView>
        </KeyboardStickyView>
      </View>

      <DatePicker
        cancelText="batal"
        confirmText="simpan"
        date={vm.pickerDate}
        dividerColor={theme.colors.dimmed}
        is24hourSource="locale"
        locale="id"
        modal
        onCancel={() => vm.setIsDatePickerOpen(false)}
        onConfirm={(value) => {
          vm.setIsDatePickerOpen(false);
          vm.form.setValue("date", dayjs(value).format());
        }}
        open={vm.isDatePickerOpen}
        theme={datePickerTheme}
        title="kapan?"
      />
    </SafeAreaView>
  );
}
