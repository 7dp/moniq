import { Expense } from "@/app/db";
import { colors, commonStyles, spacing, typography } from "@/core/theme";
import dayjs from "dayjs";
import localizedFormat from "dayjs/plugin/localizedFormat";
import React, { memo } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

dayjs.extend(localizedFormat);

type Props = {
  item: Expense;
  onPress: (item: Expense) => void;
};

export const Item = memo(function Item(props: Props) {
  const { item, onPress } = props;

  function getFormattedDate() {
    if (dayjs(item.date).isSame(new Date(), "day")) {
      return `Hari ini, ${dayjs(item.date).format("HH:mm")}`;
    }
    if (dayjs(item.date).isBefore(new Date(), "day")) {
      return `Kemarin, ${dayjs(item.date).format("HH:mm")}`;
    }
    if (dayjs(item.date).isAfter(new Date(), "day")) {
      return `Besok, ${dayjs(item.date).format("HH:mm")}`;
    }

    return dayjs(item.date).format("lll");
  }

  const formattedAmount = new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(item.amount);

  function handleOnPress() {
    onPress(item);
  }

  return (
    <TouchableOpacity onPress={handleOnPress} style={style.root}>
      <View style={commonStyles.flex}>
        <Text style={typography.heading4}>{item.name}</Text>
        <Text style={style.dateText}>{getFormattedDate()}</Text>
      </View>
      <Text style={typography.heading4}>{formattedAmount}</Text>
    </TouchableOpacity>
  );
});

const style = StyleSheet.create({
  root: {
    ...commonStyles.bg,
    ...commonStyles.rowCenterV,
    paddingHorizontal: spacing.l,
    paddingVertical: spacing.m,
  },
  dateText: {
    ...typography.heading5,
    color: colors.black50,
  },
});
