export type ExpenseRow = {
  id: number;
  name: string;
  amount: number;
  date: string;
  type: "expense" | "income";
  category: string;
  payment_method: string;
};
