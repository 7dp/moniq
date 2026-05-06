import { colors } from "@/core/theme";
import { ExpenseChatView, ExpenseListView } from "@/modules/expense";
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
    ExpenseChat: {
      screen: ExpenseChatView,
      options: { headerTitle: "chat" },
    },
  },
});

export const Navigation = createStaticNavigation(StackNavigator);
