import { colors } from "@/core/theme";
import { ChatExpenseView } from "@/modules/chat-expense";
import { ExpenseListView } from "@/modules/expense";
import { createStaticNavigation } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

const StackNavigator = createNativeStackNavigator({
  screenOptions: {
    headerTitleStyle: { fontFamily: "WorkSans-Bold", color: colors.black },
    headerShadowVisible: false,
  },
  screens: {
    ExpenseList: {
      screen: ExpenseListView,
      options: { headerTitle: "moniq" },
    },
    ChatExpense: {
      screen: ChatExpenseView,
      options: { headerTitle: "chat" },
    },
  },
});

export const Navigation = createStaticNavigation(StackNavigator);
