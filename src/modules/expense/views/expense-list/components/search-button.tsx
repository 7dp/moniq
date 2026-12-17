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
    <SquircleView
      style={[
        commonStyles.selfCenter,
        commonStyles.bg,
        styles.squircleContainer,
      ]}
    >
      <TouchableOpacity
        activeOpacity={0.5}
        onPress={onPress}
        style={[commonStyles.rowCenterV, styles.touchable]}
      >
        <Feather name="search" size={16} color={theme.colors.tint} />
        <Text
          style={[typography.heading5, typography.lowEmphasize, styles.title]}
        >
          search
        </Text>
      </TouchableOpacity>
    </SquircleView>
  );
}

const styles = StyleSheet.create((theme) => ({
  squircleContainer: {
    borderRadius: 50,
    marginBottom: spacing.xl,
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
    fontSize: 15,
    includeFontPadding: false,
  },
  touchable: {
    backgroundColor: theme.colors.foreground,
    gap: 5,
    paddingHorizontal: spacing.l,
    paddingVertical: 7,
  },
}));
