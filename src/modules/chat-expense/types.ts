export type ChatExpenseMissingField = "name" | "amount";

export type ChatExpenseDraft = {
  rawMessage: string;
  name: string;
  amount: string;
  date: string;
  missingFields: ChatExpenseMissingField[];
  parseNotes: string[];
};

export type ChatExpenseValidation = {
  isValid: boolean;
  missingFields: ChatExpenseMissingField[];
  parseNotes: string[];
  normalizedDraft: ChatExpenseDraft;
};
