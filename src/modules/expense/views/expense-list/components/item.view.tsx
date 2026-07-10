import { commonStyles, radius, spacing, typography } from "@/core/theme";
import { Expense } from "@/modules/expense/db";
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
        style.root,
        isFirst && style.firstItemStyle,
        isLast && style.lastItemStyle,
      ]}
      delayLongPress={350}
    >
      <View style={commonStyles.flex}>
        <Text style={style.nameText}>{item.name}</Text>
        <Text style={style.dateText}>{vm.getFormattedDate(item.date)}</Text>
      </View>
      <Text style={style.amountText}>{getFormattedAmount(item.amount)}</Text>
    </TouchableOpacity>
  );
});

const style = StyleSheet.create((theme) => ({
  root: {
    ...commonStyles.gap,
    ...commonStyles.rowCenterV,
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
  },
  dateText: {
    ...typography.heading5,
    ...typography.description,
  },
  nameText: {
    ...typography.heading4,
    ...typography.semibold,
  },
  amountText: {
    ...typography.heading5,
    ...typography.semibold,
  },
}));
