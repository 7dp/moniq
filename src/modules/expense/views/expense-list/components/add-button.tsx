import { commonStyles, spacing } from "@/core/theme";
import { Feather } from "@expo/vector-icons";
import { TouchableOpacity, useWindowDimensions } from "react-native";
import SquircleView from "react-native-fast-squircle";
import Animated, {
  useAnimatedStyle,
  type SharedValue,
} from "react-native-reanimated";
import { StyleSheet, useUnistyles } from "react-native-unistyles";

interface Props {
  animatedPosition: SharedValue<number>;
  onPress: () => void;
}

const SPACE = spacing.xs;

export function AddButton({ animatedPosition, onPress }: Props) {
  const { theme } = useUnistyles();

  const { height: screenHeight } = useWindowDimensions();
  const containerAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: animatedPosition.value - screenHeight }],
  }));

  return (
    <Animated.View style={[styles.container, containerAnimatedStyle]}>
      <SquircleView
        cornerSmoothing={0.8}
        style={[commonStyles.overflowHidden, styles.fab]}
      >
        <TouchableOpacity
          style={[commonStyles.colCenter, commonStyles.flex]}
          onPress={onPress}
        >
          <Feather name="plus" size={28} color={theme.colors.background} />
        </TouchableOpacity>
      </SquircleView>
    </Animated.View>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    position: "absolute",
    bottom: SPACE,
    zIndex: 2,
    right: spacing.l,
    borderRadius: 10,
    boxShadow: [
      {
        color: theme.colors.activeTint,
        blurRadius: 10,
        offsetY: 3,
        offsetX: 0,
        spreadDistance: 0,
      },
    ],
  },
  fab: {
    borderRadius: 10,
    backgroundColor: theme.colors.accents.storm,
    height: 56,
    width: 56,
    shadowColor: theme.colors.typography,
    shadowOffset: {
      height: 2,
      width: 0,
    },
    shadowOpacity: 0.2,
    shadowRadius: 5,
  },
}));
