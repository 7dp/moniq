import { commonStyles, radius, spacing, typography } from "@/core/theme";
import type { Expense } from "@/modules/expense/domain";
import { getFormattedAmount } from "@/modules/expense/utils";
import React, { memo } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { useItemViewModel } from "./item.view-model";

type Props = {
  item: Expense;
  onPress: (item: Expense) => void;
  onLongPress: (item: Expense) => void;
  isFirst: boolean;
  isLast: boolean;
};

export const Item = memo(function Item(props: Props) {
  const { item, onLongPress, onPress, isFirst, isLast } = props;
  const vm = useItemViewModel();

  function handleOnPress() {
    onPress(item);
  }

  function handleLongPress() {
    onLongPress(item);
  }

  return (
    <TouchableOpacity
      onPress={handleOnPress}
      onLongPress={handleLongPress}
      style={[
        commonStyles.gap,
        commonStyles.rowCenterV,
        style.root,
        isFirst && style.firstItemStyle,
        isLast && style.lastItemStyle,
      ]}
      delayLongPress={350}
    >
      <View style={commonStyles.flex}>
        <Text style={typography.heading4}>{item.name}</Text>
        <Text style={[typography.heading5, typography.description]}>
          {vm.getFormattedDate(item.date)}
        </Text>
      </View>
      <Text style={typography.heading5}>{getFormattedAmount(item.amount)}</Text>
    </TouchableOpacity>
  );
});

const style = StyleSheet.create((theme) => ({
  root: {
    backgroundColor: theme.colors.foreground,
    paddingHorizontal: spacing.l,
    paddingVertical: spacing.m,
  },
  firstItemStyle: {
    borderTopLeftRadius: radius.md,
    borderTopRightRadius: radius.md,
  },
  lastItemStyle: {
    borderBottomLeftRadius: radius.md,
    borderBottomRightRadius: radius.md,
    marginBottom: spacing.m,
  },
}));
