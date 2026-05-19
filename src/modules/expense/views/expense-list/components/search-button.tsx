import { commonStyles, spacing, typography } from "@/core/theme";
import { Feather } from "@expo/vector-icons";
import { Text, TouchableOpacity } from "react-native";
import SquircleView from "react-native-fast-squircle";
import { StyleSheet, useUnistyles } from "react-native-unistyles";

type Props = {
  onPress: () => void;
};

export function SearchButton({ onPress }: Props) {
  const { theme } = useUnistyles();

  return (
    <SquircleView style={styles.squircleContainer}>
      <TouchableOpacity
        activeOpacity={0.5}
        onPress={onPress}
        style={styles.root}
      >
        <Feather name="search" size={17} color={theme.colors.tint} />
        <Text style={styles.title}>search</Text>
      </TouchableOpacity>
    </SquircleView>
  );
}

const styles = StyleSheet.create((theme) => ({
  squircleContainer: {
    ...commonStyles.selfCenter,
    borderColor: theme.colors.dimmed,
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
    backgroundColor: theme.colors.foreground,
    gap: spacing.xs,
    paddingLeft: 13,
    paddingRight: 14,
    paddingVertical: 5,
  },
}));
