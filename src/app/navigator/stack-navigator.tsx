import { typography } from "@/core/theme";
import {
  ExpenseChatView,
  ExpenseImportExportView,
  ExpenseListView,
} from "@/modules/expense";
import {
  createStaticNavigation,
  type StaticParamList,
} from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

export const StackNavigator = createNativeStackNavigator({
  screenOptions: {
    headerTitleStyle: typography.bold,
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
    ExpenseImportExport: {
      screen: ExpenseImportExportView,
      options: { headerTitle: "impor/ekspor" },
    },
  },
});

export type StackParams = StaticParamList<typeof StackNavigator>;

export const Navigation = createStaticNavigation(StackNavigator);
