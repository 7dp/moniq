import { colors, commonStyles, spacing } from "@/core/theme";
import { Feather } from "@expo/vector-icons";
import React, { useCallback, useMemo, useState } from "react";
import { LayoutChangeEvent, StyleSheet, TouchableOpacity } from "react-native";
import SquircleView from "react-native-fast-squircle";
import Animated, {
  SharedValue,
  useAnimatedStyle,
} from "react-native-reanimated";
import { useSafeAreaFrame } from "react-native-safe-area-context";

interface WeatherProps {
  animatedPosition: SharedValue<number>;
  animatedIndex: SharedValue<number>;
  onPress: () => void;
}

const MIDDLE_SNAP_POINT = 300;
const SPACE = spacing.xs;

export function AddButton({
  animatedIndex,
  animatedPosition,
  onPress,
}: WeatherProps) {
  //#region state
  const [height, setHeight] = useState(0);
  //#endregion

  //#region hooks
  const { height: screenHeight } = useSafeAreaFrame();
  //#endregion

  //#region callbacks
  const handleOnLayout = useCallback(
    ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
      setHeight(layout.height);
    },
    []
  );
  //#endregion

  //#region styles
  const containerAnimatedStyle = useAnimatedStyle(() => {
    const belowMiddlePosition =
      screenHeight - animatedPosition.value < MIDDLE_SNAP_POINT;
    return {
      transform: [
        {
          translateY: belowMiddlePosition
            ? animatedPosition.value - height - SPACE
            : screenHeight - MIDDLE_SNAP_POINT - height - SPACE,
        },
      ],
    };
  }, [animatedIndex.value, animatedPosition.value, height, screenHeight]);

  const containerStyle = useMemo(
    () => [styles.container, containerAnimatedStyle],
    [containerAnimatedStyle]
  );
  //#endregion

  return (
    <Animated.View onLayout={handleOnLayout} style={containerStyle}>
      <SquircleView cornerSmoothing={0.8} style={styles.fab}>
        <TouchableOpacity
          style={[commonStyles.colCenter, commonStyles.flex]}
          onPress={onPress}
        >
          <Feather name="plus" size={28} color={colors.white} />
        </TouchableOpacity>
      </SquircleView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    right: spacing.l,
  },
  fab: {
    ...commonStyles.overflowHidden,
    borderRadius: 10,
    backgroundColor: "#8896cdff",
    height: 56,
    width: 56,
    shadowColor: colors.black50,
    shadowOffset: {
      height: 2,
      width: 0,
    },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 5,
  },
});
