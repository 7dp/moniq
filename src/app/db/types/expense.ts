const CATEGORIES = [
  "Makan/minum",
  "Transport",
  "Tagihan",
  "Belanja",
  "Lifestyle",
  "Lainnya",
] as const;
const PAYMENT_METHODS = ["Cash", "GoPay", "ShopeePay", "Livin"] as const;

export type Expense = {
  id: number;
  name: string;
  amount: number;
  date: string;
  type: "expense" | "income";
  category: (typeof CATEGORIES)[number];
  paymentMethod: (typeof PAYMENT_METHODS)[number];
};
