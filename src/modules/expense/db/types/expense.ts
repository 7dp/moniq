export type ExpenseCategory =
  | "Makan/minum"
  | "Transport"
  | "Tagihan"
  | "Belanja"
  | "Lifestyle"
  | "Lainnya";

export type PaymentMethod = "Cash" | "GoPay" | "ShopeePay" | "Livin";

export type Expense = {
  id: number;
  name: string;
  amount: number;
  date: string;
  type: "expense" | "income";
  category: ExpenseCategory;
  paymentMethod: PaymentMethod;
};
