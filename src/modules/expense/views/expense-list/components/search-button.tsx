import { colors, commonStyles, spacing, typography } from "@/core/theme";
import { Feather } from "@expo/vector-icons";
import { StyleSheet, Text, TouchableOpacity } from "react-native";
import SquircleView from "react-native-fast-squircle";

type Props = {
  onPress: () => void;
};

export function SearchButton({ onPress }: Props) {
  return (
    <SquircleView style={styles.squircleContainer}>
      <TouchableOpacity
        activeOpacity={0.5}
        onPress={onPress}
        style={styles.root}
      >
        <Feather name="search" size={17} color={colors.black40} />
        <Text style={styles.title}>search</Text>
      </TouchableOpacity>
    </SquircleView>
  );
}

const styles = StyleSheet.create({
  squircleContainer: {
    ...commonStyles.selfCenter,
    borderColor: colors.lightGray,
    borderRadius: 50,
    borderWidth: StyleSheet.hairlineWidth,
    elevation: 1,
    marginBottom: spacing.m,
    overflow: "hidden",
  },

  title: {
    ...typography.heading5,
    fontSize: 15,
    ...typography.description,
  },
  root: {
    ...commonStyles.rowCenterV,
    backgroundColor: colors.cultured,
    gap: spacing.xs,
    paddingLeft: 13,
    paddingRight: 14,
    paddingVertical: 5,
  },
});
