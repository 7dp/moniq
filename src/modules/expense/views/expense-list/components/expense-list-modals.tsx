import { useUnistyles } from "react-native-unistyles";
import type { Expense } from "../../../domain";
import {
  ExpenseDayDetailSheet,
  type ExpenseDayDetailModel,
} from "./expense-day-detail-sheet";
import {
  ExpenseEditorSheet,
  type ExpenseEditorModel,
} from "./expense-editor-sheet";

type Props = {
  editor: ExpenseEditorModel;
  dayDetail: ExpenseDayDetailModel;
  onItemPress: (item: Expense) => void;
  onItemLongPress: (item: Expense) => void;
};

export function ExpenseListModals({
  editor,
  dayDetail,
  onItemPress,
  onItemLongPress,
}: Props) {
  const { theme } = useUnistyles();
  const scrimColor = `${theme.colors.activeTint}99`;

  return (
    <>
      <ExpenseDayDetailSheet
        model={dayDetail}
        onItemPress={onItemPress}
        onItemLongPress={onItemLongPress}
        scrimColor={scrimColor}
      />
      <ExpenseEditorSheet
        editor={editor}
        scrimColor={theme.colors.activeTint}
        scrimOpacity={dayDetail.dayDetailSheetIndex > 0 ? 0.4 : 0.6}
      />
    </>
  );
}
