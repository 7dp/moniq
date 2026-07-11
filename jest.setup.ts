jest.mock("react-native-unistyles", () => {
  const mockTheme = {
    colors: {
      background: "#FAF6EF",
      foreground: "#EFE6DC",
      typography: "#2F261E",
      dimmed: "#DED2C4",
      tint: "#7C6A58",
      activeTint: "#5F7161",
      link: "#5B6F95",
      accents: {
        banana: "#EADFA4",
        pumpkin: "#E5AD78",
        apple: "#D9827E",
        grass: "#A8B985",
        storm: "#8E9BC7",
      },
    },
    gradients: {
      statCard: ["#FFFFFF", "#EFECFB"],
      chartPanel: ["#FFFFFF", "#EAE5FF"],
    },
    gap: (value: number) => value * 8,
  };

  return {
    StyleSheet: {
      absoluteFillObject: {
        bottom: 0,
        left: 0,
        position: "absolute",
        right: 0,
        top: 0,
      },
      configure: jest.fn(),
      create: (styles: any) =>
        typeof styles === "function" ? styles(mockTheme) : styles,
      hairlineWidth: 1,
    },
    useUnistyles: () => ({
      theme: mockTheme,
      rt: { themeName: "light" },
    }),
  };
});

jest.mock("react-native-reanimated", () => {
  const React = require("react");
  const { View } = require("react-native");

  const AnimatedView = React.forwardRef((props: any, ref: any) =>
    React.createElement(View, { ...props, ref }, props.children)
  );

  return {
    __esModule: true,
    default: {
      View: AnimatedView,
    },
    useAnimatedStyle: (factory: () => unknown) => factory(),
    useSharedValue: (value: unknown) => ({ value }),
    withTiming: (value: unknown) => value,
  };
});

jest.mock("@expo/vector-icons", () => {
  const React = require("react");
  const { Text } = require("react-native");

  const Icon = ({ name, ...props }: any) =>
    React.createElement(Text, props, name);

  return {
    Feather: Icon,
    Ionicons: Icon,
    Octicons: Icon,
  };
});

jest.mock("@react-navigation/elements", () => ({
  useHeaderHeight: () => 96,
}));

jest.mock("expo-haptics", () => ({
  ImpactFeedbackStyle: {
    Medium: "Medium",
    Soft: "Soft",
  },
  impactAsync: jest.fn(),
}));

jest.mock("expo-status-bar", () => {
  const React = require("react");
  const { View } = require("react-native");

  return {
    StatusBar: (props: any) => React.createElement(View, props),
  };
});

jest.mock("expo-linear-gradient", () => {
  const React = require("react");
  const { View } = require("react-native");

  return {
    LinearGradient: (props: any) =>
      React.createElement(View, props, props.children),
  };
});

jest.mock("react-native-svg", () => {
  const React = require("react");
  const { View } = require("react-native");

  const SvgComponent = (props: any) =>
    React.createElement(View, props, props.children);

  return {
    __esModule: true,
    default: SvgComponent,
    Defs: SvgComponent,
    RadialGradient: SvgComponent,
    Rect: SvgComponent,
    Stop: SvgComponent,
  };
});

jest.mock("react-native-fast-squircle", () => {
  const React = require("react");
  const { View } = require("react-native");

  return React.forwardRef((props: any, ref: any) =>
    React.createElement(View, { ...props, ref }, props.children)
  );
});

jest.mock("react-native-date-picker", () => {
  const React = require("react");
  const { View } = require("react-native");

  return (props: any) => React.createElement(View, props);
});

jest.mock("react-native-keyboard-controller", () => {
  const React = require("react");
  const { ScrollView, View } = require("react-native");

  return {
    KeyboardChatScrollView: React.forwardRef((props: any, ref: any) =>
      React.createElement(ScrollView, { ...props, ref }, props.children)
    ),
    KeyboardStickyView: (props: any) =>
      React.createElement(View, props, props.children),
  };
});

jest.mock("react-native-safe-area-context", () => {
  const React = require("react");
  const { View } = require("react-native");

  return {
    SafeAreaProvider: (props: any) =>
      React.createElement(View, props, props.children),
    SafeAreaView: (props: any) =>
      React.createElement(View, props, props.children),
    useSafeAreaInsets: () => ({ bottom: 0, left: 0, right: 0, top: 0 }),
  };
});

jest.mock("@gorhom/bottom-sheet", () => {
  const React = require("react");
  const { ScrollView, TextInput, View } = require("react-native");

  const Sheet = React.forwardRef((props: any, ref: any) => {
    const { children, handleComponent: HandleComponent, ...restProps } = props;

    React.useImperativeHandle(ref, () => ({
      collapse: jest.fn(),
      dismiss: jest.fn(),
      expand: jest.fn(),
      present: jest.fn(),
    }));

    return React.createElement(
      View,
      restProps,
      HandleComponent ? React.createElement(HandleComponent) : null,
      children
    );
  });

  const SheetTextInput = React.forwardRef((props: any, ref: any) =>
    React.createElement(TextInput, { ...props, ref })
  );

  const passthrough = (Component: any) => (props: any) =>
    React.createElement(Component, props, props.children);

  return {
    __esModule: true,
    default: Sheet,
    BottomSheetBackdrop: passthrough(View),
    BottomSheetFooter: passthrough(View),
    BottomSheetModal: Sheet,
    BottomSheetModalProvider: passthrough(View),
    BottomSheetScrollView: passthrough(ScrollView),
    BottomSheetTextInput: SheetTextInput,
    BottomSheetView: passthrough(View),
    SNAP_POINT_TYPE: {},
    useBottomSheetSpringConfigs: (config: unknown) => config,
  };
});

jest.mock("@legendapp/list/react-native", () => {
  const React = require("react");
  const { ScrollView, View } = require("react-native");

  const LegendList = React.forwardRef((props: any, ref: any) => {
    const {
      data = [],
      ItemSeparatorComponent,
      ListFooterComponent,
      ListHeaderComponent,
      renderItem,
      ...restProps
    } = props;

    return React.createElement(
      ScrollView,
      { ...restProps, ref },
      typeof ListHeaderComponent === "function"
        ? React.createElement(ListHeaderComponent)
        : ListHeaderComponent,
      data.map((item: any, index: number) =>
        React.createElement(
          View,
          { key: props.keyExtractor?.(item, index) ?? item.id ?? index },
          renderItem?.({ index, item }),
          ItemSeparatorComponent
            ? React.createElement(ItemSeparatorComponent, {
                leadingItem: item,
              })
            : null
        )
      ),
      typeof ListFooterComponent === "function"
        ? React.createElement(ListFooterComponent)
        : ListFooterComponent
    );
  });

  return {
    LegendList,
  };
});

jest.mock("react-native-gifted-charts", () => {
  const React = require("react");
  const { View } = require("react-native");

  return {
    BarChart: (props: any) => React.createElement(View, props),
    yAxisSides: {
      LEFT: "left",
      RIGHT: "right",
    },
  };
});

jest.mock("@op-engineering/op-sqlite", () => ({
  Storage: jest.fn().mockImplementation(() => ({})),
  open: jest.fn(() => ({
    execute: jest.fn(),
    reactiveExecute: jest.fn(() => jest.fn()),
    transaction: jest.fn(),
  })),
}));
