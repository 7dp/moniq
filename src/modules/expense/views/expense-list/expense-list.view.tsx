import { useAppDependencies } from "@/app/dependencies-provider";
import { useNavigation } from "@/app/navigator";
import { List } from "@/core/components";
import { commonStyles, typography, windowHeight } from "@/core/theme";
import { Feather, Octicons } from "@expo/vector-icons";
import type { LegendListRef } from "@legendapp/list/react-native";
import { useHeaderHeight } from "@react-navigation/elements";
import dayjs from "dayjs";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useRef } from "react";
import { Alert, Text, TouchableOpacity, View } from "react-native";
import { useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import { useUnistyles } from "react-native-unistyles";
import type {
  Expense,
  ExpenseListDataRow,
  ExpenseListGroupHeader,
} from "../../domain";
import { getFriendlyDay, getFormattedAmount } from "../../utils";
import { useExpenseErrorToast } from "../hooks";
import { AddButton, Item } from "./components";
import { ExpenseDashboard } from "./components/expense-dashboard";
import { ExpenseListModals } from "./components/expense-list-modals";
import { ExpenseSearchSheet } from "./components/expense-search-sheet";
import { useExpenseSearchSheet } from "./components/useExpenseSearchSheet";
import { styles } from "./expense-list.styles";
import { useExpenseListViewModel } from "./expense-list.view-model";

const RADIAL_GLOW_ID = "expense-list-radial-glow";
const RADIAL_EMITTER_ID = "expense-list-radial-emitter";

function ListHeader({
  data,
  onPress,
}: {
  data: ExpenseListGroupHeader;
  onPress: (item: ExpenseListGroupHeader) => void;
}) {
  const { theme } = useUnistyles();

  return (
    <View style={styles.headerContainer}>
      <Text style={styles.headerDateText}>
        {getFriendlyDay(dayjs(data.date))}
      </Text>

      <TouchableOpacity
        onPress={() => onPress(data)}
        style={styles.headerTotalSpendContainer}
        hitSlop={15}
      >
        <Text style={styles.headerTotalSpendText}>
          {getFormattedAmount(data.totalAmount)} total
        </Text>
        <Feather name="chevron-right" size={20} color={theme.colors.tint} />
      </TouchableOpacity>
    </View>
  );
}

export function ExpenseListView() {
  const { expense, feedback } = useAppDependencies();
  const vm = useExpenseListViewModel(expense.repository, feedback);
  const searchSheet = useExpenseSearchSheet();
  const listRef = useRef<LegendListRef>(null);

  useExpenseErrorToast(vm.actionError, feedback);

  const navigation = useNavigation();
  const headerHeight = useHeaderHeight();
  const { bottom: bottomInset } = useSafeAreaInsets();
  const animatedSearchSheetIndex = useSharedValue<number>(0);
  const animatedSearchSheetPos = useSharedValue<number>(
    windowHeight - bottomInset - 40,
  );

  const { theme, rt } = useUnistyles();
  const isDarkTheme = rt.themeName === "dark";
  const statusBarStyle = isDarkTheme ? "light" : "dark";

  useEffect(() => {
    navigation.setOptions({
      headerTransparent: true,
      headerStyle: { backgroundColor: "transparent" },
      headerTitleStyle: {
        ...typography.bold,
        color: theme.colors.typography,
      },
      headerRight: () => (
        <View style={{ flexDirection: "row", gap: 20 }}>
          <TouchableOpacity
            onPress={() => navigation.navigate("ExpenseImportExport")}
            hitSlop={12}
            accessibilityLabel="Data expense"
          >
            <Feather
              name="database"
              size={20}
              color={theme.colors.typography}
            />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => navigation.navigate("ExpenseChat")}
            hitSlop={12}
          >
            <Octicons
              name="comment-discussion"
              size={20}
              color={theme.colors.typography}
            />
          </TouchableOpacity>
        </View>
      ),
    });
  }, [navigation, theme.colors.typography]);

  async function handleItemLongPress(item: Expense) {
    Alert.alert(
      "hapus item ini?",
      "item tidak bisa dikembalikan setelah dihapus",
      [
        {
          text: "batal",
          style: "cancel",
        },
        {
          text: "hapus",
          style: "destructive",
          onPress: async () => {
            void feedback.haptic();
            await vm.removeItem(item);
          },
        },
      ],
      {
        cancelable: true,
      },
    );

    void feedback.haptic();
  }

  function renderItem({ item }: { item: ExpenseListDataRow }) {
    if (item.type === "header") {
      return (
        <ListHeader
          data={item}
          onPress={vm.dayDetail.handleSectionHeaderListPress}
        />
      );
    }

    return (
      <Item
        item={item.data}
        onPress={vm.editor.editItem}
        onLongPress={handleItemLongPress}
        isFirst={item.isFirst}
        isLast={item.isLast}
      />
    );
  }

  function getItemType(item: ExpenseListDataRow) {
    return item.type;
  }

  function renderListItemSeparator({
    leadingItem,
  }: {
    leadingItem: ExpenseListDataRow;
  }) {
    if (leadingItem.type === "header") {
      return null;
    }
    if (leadingItem.type === "item" && leadingItem.isLast) {
      return null;
    }
    return <View style={styles.listItemSeparator} />;
  }

  function renderListFooter() {
    return (
      <View style={styles.listFooter}>
        <Text style={[typography.heading5, typography.description]}>
          sudah di akhir mutasi
        </Text>
      </View>
    );
  }

  function keyExtractor(item: ExpenseListDataRow) {
    return item.id;
  }

  const expenseListProps = {
    renderItem,
    data: vm.list.groupedExpenses,
    keyExtractor,
    getItemType,
    stickyHeaderIndices: vm.list.stickyIndices,
    keyboardShouldPersistTaps: "handled" as const,
    ItemSeparatorComponent: renderListItemSeparator,
    ListFooterComponent:
      vm.list.groupedExpenses.length > 0 ? renderListFooter : null,
    contentContainerStyle: styles.listContentContainer,
    ListHeaderComponent: <ExpenseDashboard dashboard={vm.dashboard} />,
    ListHeaderComponentStyle: styles.listHeaderComponent,
    style: styles.list,
  };

  const listViewportStyle = [styles.listViewport, { paddingTop: headerHeight }];

  if (vm.list.loadError) {
    return (
      <View style={[styles.screen, commonStyles.colCenter]}>
        <StatusBar animated style={statusBarStyle} />
        <Text style={[typography.heading3, typography.description]}>
          data expense gagal dimuat.
        </Text>
        <TouchableOpacity onPress={vm.list.refetch}>
          <Text style={[typography.description, typography.semibold]}>
            coba lagi
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <StatusBar animated style={statusBarStyle} />
      <View pointerEvents="none" style={styles.ambientBackground}>
        <Svg
          height="100%"
          preserveAspectRatio="none"
          style={styles.ambientSvg}
          width="100%"
        >
          <Defs>
            <RadialGradient
              id={RADIAL_GLOW_ID}
              cx="42%"
              cy="-2%"
              rx="118%"
              ry="58%"
              fx="34%"
              fy="-8%"
            >
              <Stop
                offset="0%"
                stopColor={theme.colors.activeTint}
                stopOpacity={isDarkTheme ? 0.32 : 0.18}
              />
              <Stop
                offset="52%"
                stopColor={theme.colors.accents.storm}
                stopOpacity={isDarkTheme ? 0.16 : 0.1}
              />
              <Stop
                offset="100%"
                stopColor={theme.colors.background}
                stopOpacity={0}
              />
            </RadialGradient>
            <RadialGradient
              id={RADIAL_EMITTER_ID}
              cx="34%"
              cy="-8%"
              rx="34%"
              ry="20%"
              fx="34%"
              fy="-8%"
            >
              <Stop
                offset="0%"
                stopColor={theme.colors.activeTint}
                stopOpacity={isDarkTheme ? 0.82 : 0.46}
              />
              <Stop
                offset="46%"
                stopColor={theme.colors.accents.storm}
                stopOpacity={isDarkTheme ? 0.18 : 0.1}
              />
              <Stop
                offset="100%"
                stopColor={theme.colors.background}
                stopOpacity={0}
              />
            </RadialGradient>
          </Defs>
          <Rect height="100%" width="100%" fill={`url(#${RADIAL_GLOW_ID})`} />
          <Rect
            height="100%"
            width="100%"
            fill={`url(#${RADIAL_EMITTER_ID})`}
          />
        </Svg>
      </View>
      <View style={listViewportStyle}>
        <List
          ref={listRef}
          isLoading={vm.list.isLoading}
          isRefreshing={vm.list.isLoading}
          listProps={expenseListProps}
          refreshFn={vm.list.refetch}
        />
      </View>

      <AddButton
        animatedPosition={animatedSearchSheetPos}
        onPress={() => {
          searchSheet.closeSearchSheet();
          vm.editor.openNewSheet();
        }}
      />

      <ExpenseSearchSheet
        controller={searchSheet}
        query={vm.search.query}
        setQuery={vm.search.setQuery}
        animatedIndex={animatedSearchSheetIndex}
        animatedPosition={animatedSearchSheetPos}
      />

      <ExpenseListModals
        editor={vm.editor}
        dayDetail={vm.dayDetail}
        onItemPress={vm.editor.editItem}
        onItemLongPress={handleItemLongPress}
      />
    </View>
  );
}
