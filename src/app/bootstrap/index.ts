import { db } from "@/app/db";
import { initExpenses } from "@/modules/expense/db";

export async function initializeApp() {
  await initExpenses(db);
}
