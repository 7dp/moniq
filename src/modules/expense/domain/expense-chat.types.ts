export type ExpenseChatMissingField = "name" | "amount";

export type ExpenseChatDraft = {
  rawMessage: string;
  name: string;
  amount: string;
  date: string;
  missingFields: ExpenseChatMissingField[];
  parseNotes: string[];
};

export type ExpenseChatValidation = {
  isValid: boolean;
  missingFields: ExpenseChatMissingField[];
  parseNotes: string[];
  normalizedDraft: ExpenseChatDraft;
};
