import {
  colors,
  commonStyles,
  radius,
  spacing,
  typography,
} from "@/core/theme";
import { Feather } from "@expo/vector-icons";
import { StyleSheet, Text, TouchableOpacity } from "react-native";

type Props = {
  onPress: () => void;
};

export function SearchButton({ onPress }: Props) {
  return (
    <TouchableOpacity activeOpacity={0.5} onPress={onPress} style={styles.root}>
      <Feather name="search" size={15} color={colors.black30} />
      <Text style={[typography.heading5, typography.description]}>Search</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  root: {
    ...commonStyles.selfCenter,
    ...commonStyles.rowCenterV,
    backgroundColor: colors.cultured,
    borderColor: colors.brightGray,
    borderRadius: radius.l,
    borderWidth: StyleSheet.hairlineWidth,
    elevation: 1,
    gap: 5,
    marginBottom: spacing.m,
    paddingHorizontal: 11,
    paddingVertical: spacing.xs,
  },
});
