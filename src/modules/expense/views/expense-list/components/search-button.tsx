import { commonStyles, typography } from "@/core/theme";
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
        style={styles.touchable}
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
    ...commonStyles.bg,
    borderRadius: 50,
    marginBottom: 7,
    overflow: "hidden",
    boxShadow: [
      {
        color: theme.colors.activeTint,
        blurRadius: 7,
        offsetY: 1.5,
        offsetX: 0,
        spreadDistance: -1,
      },
    ],
  },
  title: {
    ...typography.heading5,
    ...typography.lowEmphasize,
    fontSize: 15,
    includeFontPadding: false,
  },
  touchable: {
    ...commonStyles.rowCenterV,
    backgroundColor: theme.colors.foreground,
    gap: 5,
    paddingLeft: 13,
    paddingRight: 14,
    paddingVertical: 5,
  },
}));
