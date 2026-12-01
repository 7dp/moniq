import { commonStyles, spacing } from "@/core/theme";
import { Feather } from "@expo/vector-icons";
import React, { useCallback, useMemo, useState } from "react";
import {
  LayoutChangeEvent,
  TouchableOpacity,
  useWindowDimensions,
} from "react-native";
import SquircleView from "react-native-fast-squircle";
import Animated, {
  SharedValue,
  useAnimatedStyle,
} from "react-native-reanimated";
import { StyleSheet, useUnistyles } from "react-native-unistyles";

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
  const { theme } = useUnistyles();

  //#region state
  const [height, setHeight] = useState(0);
  //#endregion

  //#region hooks
  const { height: screenHeight } = useWindowDimensions();
  //#endregion

  //#region callbacks
  const handleOnLayout = useCallback(
    ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
      setHeight(layout.height);
    },
    [],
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
  }, [height, screenHeight]);

  const containerStyle = useMemo(
    () => [styles.container, containerAnimatedStyle],
    [containerAnimatedStyle],
  );
  //#endregion

  return (
    <Animated.View onLayout={handleOnLayout} style={containerStyle}>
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
