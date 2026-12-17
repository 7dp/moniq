import { useUnistyles } from "react-native-unistyles";
import {
  ExpenseDayDetailSheet,
  type ExpenseDayDetailModel,
} from "./expense-day-detail-sheet";
import {
  ExpenseEditorSheet,
  type ExpenseEditorModel,
} from "./expense-editor-sheet";

type Model = ExpenseEditorModel & ExpenseDayDetailModel;

export function ExpenseListModals({ vm }: { vm: Model }) {
  const { theme } = useUnistyles();
  const scrimColor = `${theme.colors.activeTint}99`;

  return (
    <>
      <ExpenseDayDetailSheet vm={vm} scrimColor={scrimColor} />
      <ExpenseEditorSheet
        vm={vm}
        scrimColor={theme.colors.activeTint}
        scrimOpacity={vm.dayDetailSheetIndex > 0 ? 0.4 : 0.6}
      />
    </>
  );
}
