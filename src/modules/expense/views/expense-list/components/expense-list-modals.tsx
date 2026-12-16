import {
  BottomSheetBackdrop,
  BottomSheetBackdropProps,
  BottomSheetModalProvider,
  useBottomSheetSpringConfigs,
} from "@gorhom/bottom-sheet";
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
  const animationConfigs = useBottomSheetSpringConfigs({
    damping: 115,
    stiffness: 1200,
  });
  function renderBackdrop(props: BottomSheetBackdropProps) {
    return (
      <BottomSheetBackdrop
        {...props}
        opacity={0.6}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        style={{ backgroundColor: theme.colors.activeTint }}
      />
    );
  }

  return (
    <BottomSheetModalProvider>
      <ExpenseEditorSheet
        vm={vm}
        animationConfigs={animationConfigs}
        renderBackdrop={renderBackdrop}
      />
      <ExpenseDayDetailSheet
        vm={vm}
        animationConfigs={animationConfigs}
        renderBackdrop={renderBackdrop}
      />
    </BottomSheetModalProvider>
  );
}
