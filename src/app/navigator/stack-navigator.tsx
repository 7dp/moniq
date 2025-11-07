import { ExpenseListView } from "@/modules/expense";
import { createStaticNavigation } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

const StackNavigator = createNativeStackNavigator({
  screens: {
    ExpenseList: {
      screen: ExpenseListView,
      options: { headerTitle: "Pengeluaran" },
    },
  },
});

export const Navigation = createStaticNavigation(StackNavigator);
