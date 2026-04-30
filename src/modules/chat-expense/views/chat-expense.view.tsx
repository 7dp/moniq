import { colors, typography } from "@/core/theme";
import { useExpenses } from "@/modules/expense/hooks";
import { getFormattedAmount, getFriendlyDay } from "@/modules/expense/utils";
import {
  ExpenseDraftFields,
  ExpenseDraftInput,
} from "@/modules/expense/views/expense-list/components";
import { Ionicons } from "@expo/vector-icons";
import dayjs from "dayjs";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  Alert,
  LayoutChangeEvent,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import DatePicker from "react-native-date-picker";
import SquircleView from "react-native-fast-squircle";
import {
  KeyboardChatScrollView,
  KeyboardStickyView,
} from "react-native-keyboard-controller";
import { useSharedValue, withTiming } from "react-native-reanimated";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import {
  DEFAULT_DATE_NOTE,
  parseExpenseMessage,
  validateDraft,
} from "../parser";
import type { ChatExpenseDraft, ChatExpenseValidation } from "../types";
import { styles } from "./chat-expense.styles";

const EXAMPLE_PROMPTS = [
  "kopi susu 25rb tadi pagi",
  "makan siang 45 ribu kemarin",
  "grab 18k tadi malam",
];

const THOUSAND = 1000;
const COMPOSER_PLACEHOLDER = "contoh: kopi 25rb tadi pagi";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
};

type ChatExpenseFormValues = {
  name: string;
  amount: string;
  date: string;
};

type ChatScrollRef = {
  scrollToEnd: (options?: { animated?: boolean }) => void;
};

function buildAssistantMessage(draft: ChatExpenseDraft) {
  if (draft.missingFields.length > 0) {
    return "Aku sudah isi sebagian draft-nya. Lengkapi dulu sebelum disimpan ya.";
  }

  if (draft.parseNotes.length > 0) {
    return "Draft expense sudah siap. Cek sekali lagi sebelum simpan ya.";
  }

  return "Siap, draft expense-nya sudah kebaca. Tinggal cek lalu simpan.";
}

function getDefaultDateString() {
  return dayjs().toISOString();
}

function getFriendlyDateLabel(dateStr: string) {
  const date = dayjs(dateStr);
  return `${getFriendlyDay(date).split(",").at(0)?.trim()}, ${date.format(
    "HH:mm",
  )}`;
}

function formatThousandsInput(value: number) {
  const amountInThousands = value / THOUSAND;

  if (Number.isInteger(amountInThousands)) {
    return amountInThousands.toString();
  }

  return amountInThousands.toString().replace(/(\.\d*?)0+$/, "$1");
}

function normalizeRpInput(rawValue: string) {
  const digitsOnly = rawValue.trim().replace(/[.,]/g, "");
  if (!digitsOnly) return null;

  const parsed = parseInt(digitsOnly, 10);
  return Number.isNaN(parsed) ? null : parsed;
}

function normalizeKInput(rawValue: string) {
  const normalized = rawValue.trim().replace(",", ".");
  if (!normalized) return null;

  const parsed = parseFloat(normalized);
  return Number.isNaN(parsed) ? null : Math.round(parsed * THOUSAND);
}

function normalizeFormAmount(rawValue: string, isKUom: boolean) {
  return isKUom ? normalizeKInput(rawValue) : normalizeRpInput(rawValue);
}

function formatAmountForInput(amount: number, isKUom: boolean) {
  return isKUom ? formatThousandsInput(amount) : amount.toString();
}

function buildFormValuesFromDraft(
  draft: ChatExpenseDraft,
  isKUom: boolean,
): ChatExpenseFormValues {
  return {
    name: draft.name,
    amount: draft.amount
      ? formatAmountForInput(Number(draft.amount), isKUom)
      : "",
    date: draft.date,
  };
}

export function ChatExpenseView() {
  const scrollViewRef = useRef<ChatScrollRef | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [composerValue, setComposerValue] = useState("");
  const [parsedDraft, setParsedDraft] = useState<ChatExpenseDraft | null>(null);
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isKUom, setIsKUom] = useState(true);
  const expenses = useExpenses();
  const { bottom: bottomInset } = useSafeAreaInsets();
  const [inputFocusTo, setInputFocusTo] = useState<
    "name" | "amount" | "chat" | null
  >(null);

  const form = useForm<ChatExpenseFormValues>({
    defaultValues: {
      name: "",
      amount: "",
      date: getDefaultDateString(),
    },
    mode: "onTouched",
  });

  const { control, getValues, reset, setValue, watch } = form;
  const watchedName = watch("name");
  const watchedAmount = watch("amount");
  const watchedDate = watch("date");
  const normalizedAmount = normalizeFormAmount(watchedAmount, isKUom);

  const validation: ChatExpenseValidation | null = parsedDraft
    ? validateDraft({
        ...parsedDraft,
        name: watchedName,
        amount: normalizedAmount?.toString() ?? watchedAmount,
        date: watchedDate,
      })
    : null;
  const isSaveDisabled = !validation?.isValid || isSaving;
  const previewNotes = validation
    ? [
        ...(parsedDraft?.parseNotes.includes(DEFAULT_DATE_NOTE) &&
        watchedDate === parsedDraft.date
          ? [DEFAULT_DATE_NOTE]
          : []),
        ...validation.parseNotes,
      ]
    : [];
  const pickerDate = dayjs(watchedDate).isValid()
    ? dayjs(watchedDate).toDate()
    : new Date();

  const extraContentPadding = useSharedValue(0);

  const onInputLayout = useCallback(
    (e: LayoutChangeEvent) => {
      const height = e.nativeEvent.layout.height;

      extraContentPadding.value = withTiming(Math.max(height - 50, 0), {
        duration: 250,
      });
    },
    [extraContentPadding],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 50);

    return () => clearTimeout(timer);
  }, [messages, parsedDraft, watchedAmount, watchedDate, watchedName]);

  function clearDraft() {
    setParsedDraft(null);
    setIsDatePickerOpen(false);
    setIsKUom(true);
    reset({ name: "", amount: "", date: getDefaultDateString() });
  }

  function handleSend(message = composerValue) {
    const value = message.trim();
    if (!value) return;

    const nextDraft = parseExpenseMessage(value);
    const createdAt = Date.now();

    setMessages((prev) => [
      ...prev,
      {
        id: `${createdAt}-user`,
        role: "user",
        text: value,
      },
      {
        id: `${createdAt}-assistant`,
        role: "assistant",
        text: buildAssistantMessage(nextDraft),
      },
    ]);
    setParsedDraft(nextDraft);
    reset(buildFormValuesFromDraft(nextDraft, isKUom));
    setComposerValue("");
  }

  function handleToggleAmountUnit() {
    const nextIsKUom = !isKUom;
    const currentAmount = getValues("amount");
    const currentAmountValue = normalizeFormAmount(currentAmount, isKUom);

    setIsKUom(nextIsKUom);

    if (currentAmountValue !== null) {
      setValue("amount", formatAmountForInput(currentAmountValue, nextIsKUom));
    }
  }

  async function handleSave() {
    if (!parsedDraft || !validation) return;

    if (!validation.isValid) {
      Alert.alert("Draft belum siap", validation.parseNotes.join("\n"));
      return;
    }

    if (isSaving) return;

    setIsSaving(true);

    try {
      await expenses.create({
        name: validation.normalizedDraft.name,
        amount: Number(validation.normalizedDraft.amount),
        date: validation.normalizedDraft.date,
        type: "expense",
        category: "Lainnya",
        paymentMethod: "Cash",
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-assistant-saved`,
          role: "assistant",
          text: `Tersimpan: ${validation.normalizedDraft.name} ${getFormattedAmount(
            Number(validation.normalizedDraft.amount),
          )}.`,
        },
      ]);
      clearDraft();
    } finally {
      setIsSaving(false);
    }
  }

  function renderEmptyState() {
    if (messages.length > 0) return null;

    return (
      <View style={styles.emptyState}>
        <Text style={typography.heading2}>
          Tulis expense seperti kamu chat biasa
        </Text>
        <Text style={[typography.heading5, typography.description]}>
          Aku akan bantu ubah jadi draft expense yang bisa kamu cek dulu sebelum
          disimpan.
        </Text>
        <View style={styles.examplesContainer}>
          {EXAMPLE_PROMPTS.map((example) => (
            <TouchableOpacity
              key={example}
              onPress={() => setComposerValue(example)}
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
    if (!parsedDraft || !validation) return null;

    return (
      <View style={styles.previewCard}>
        <ExpenseDraftFields
          amountUnitLabel={isKUom ? "K" : "Rp"}
          onAmountUnitPress={handleToggleAmountUnit}
          onDatePress={() => setIsDatePickerOpen(true)}
          nameInput={
            <Controller
              control={control}
              name="name"
              render={({ field: { onBlur, onChange, value } }) => (
                <ExpenseDraftInput
                  inputComponent={TextInput}
                  onBlur={onBlur}
                  onFocus={(e) => setInputFocusTo("name")}
                  onChangeText={onChange}
                  placeholder="Beli apa?"
                  value={value}
                />
              )}
              rules={{ required: true }}
            />
          }
          amountInput={
            <Controller
              control={control}
              name="amount"
              render={({ field: { onBlur, onChange, value } }) => (
                <ExpenseDraftInput
                  inputComponent={TextInput}
                  keyboardType="decimal-pad"
                  onBlur={onBlur}
                  onFocus={(e) => setInputFocusTo("amount")}
                  onChangeText={onChange}
                  placeholder="Bayar berapa?"
                  value={value}
                />
              )}
              rules={{ required: true }}
            />
          }
          dateInput={
            <Controller
              control={control}
              name="date"
              render={({ field: { value } }) => (
                <ExpenseDraftInput
                  editable={false}
                  inputComponent={TextInput}
                  placeholder="Kapan?"
                  value={getFriendlyDateLabel(value)}
                  variant="date"
                />
              )}
              rules={{ required: true }}
            />
          }
        />

        {validation.missingFields.length ? (
          <View style={styles.statusRow}>
            {validation.missingFields.map((field) => (
              <View key={field} style={[styles.badge, styles.badgeDanger]}>
                <Text style={typography.heading5}>butuh {field}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {previewNotes.length ? (
          <View style={styles.notesList}>
            {previewNotes.map((note) => (
              <Text
                key={note}
                style={[typography.heading5, typography.description]}
              >
                {`\u2022 ${note}`}
              </Text>
            ))}
          </View>
        ) : null}

        <TouchableOpacity
          accessibilityState={{ disabled: isSaveDisabled }}
          disabled={isSaveDisabled}
          onPress={handleSave}
          style={[
            styles.saveButton,
            isSaveDisabled && styles.saveButtonDisabled,
          ]}
          testID="chat-expense-save-button"
        >
          <Text style={[typography.heading3, { color: colors.white }]}>
            {isSaving ? "menyimpan..." : "simpan"}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <SafeAreaView edges={["bottom"]} style={styles.screen}>
      <View style={styles.keyboardContainer}>
        <KeyboardChatScrollView
          // @ts-ignore
          ref={scrollViewRef}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: bottomInset < 40 ? 80 : bottomInset * 1.5 },
          ]}
          extraContentPadding={extraContentPadding}
          keyboardLiftBehavior="never"
          keyboardShouldPersistTaps="handled"
          offset={bottomInset}
        >
          {renderEmptyState()}

          {messages.map((message) => {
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
                      isUser ? { color: colors.white } : null,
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
          offset={{ opened: bottomInset }}
          enabled={inputFocusTo !== "name" && inputFocusTo !== "amount"}
          style={styles.stickyView}
        >
          <SquircleView cornerSmoothing={1} style={styles.composerActions}>
            <TextInput
              autoFocus
              cursorColor={colors.purple}
              multiline
              onChangeText={setComposerValue}
              onFocus={(e) => setInputFocusTo("chat")}
              onLayout={onInputLayout}
              placeholder={COMPOSER_PLACEHOLDER}
              placeholderTextColor={colors.black30}
              selectionColor={colors.purple}
              selectionHandleColor={colors.purple}
              style={styles.composerInput}
              testID="chat-expense-composer-input"
              underlineColorAndroid={colors.transparent}
              value={composerValue}
            />
            <SquircleView cornerSmoothing={1} style={styles.squircleContainer}>
              <TouchableOpacity
                disabled={!composerValue.trim()}
                onPress={() => handleSend()}
                style={styles.sendButton}
                testID="chat-expense-send-button"
              >
                <Ionicons
                  color={!composerValue.trim() ? colors.black20 : colors.white}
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
        date={pickerDate}
        dividerColor="gray"
        is24hourSource="locale"
        locale="id"
        modal
        onCancel={() => setIsDatePickerOpen(false)}
        onConfirm={(value) => {
          setIsDatePickerOpen(false);
          setValue("date", dayjs(value).format());
        }}
        open={isDatePickerOpen}
        theme="light"
        title="kapan?"
      />
    </SafeAreaView>
  );
}
