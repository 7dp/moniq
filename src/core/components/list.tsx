import React, { Dispatch, Ref, SetStateAction } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LegendList, LegendListProps, LegendListRef } from "@legendapp/list/react-native";
import { RefreshControl, Text, View, ViewStyle } from "react-native";
import { useUnistyles } from "react-native-unistyles";
import { commonStyles, spacing, typography } from "../theme";

type Props<T> = {
  isLoading: boolean;
  isRefreshing: boolean;
  listProps: LegendListProps<T>;
  refreshFn: () => void;
  setPage?: Dispatch<SetStateAction<number>>;
  lastPageCondition?: boolean;
  ref?: Ref<LegendListRef>;
};

function List<T>(props: Props<T>) {
  const {
    isLoading,
    isRefreshing,
    listProps,
    refreshFn,
    setPage,
    lastPageCondition = false,
    ref,
  } = props;
  const { bottom } = useSafeAreaInsets();
  const { theme } = useUnistyles();

  function onRefresh() {
    if (isLoading) {
      return;
    }
    refreshFn();
  }

  function loadMore() {
    if (!setPage) {
      return;
    }
    if (isLoading || lastPageCondition) {
      return;
    }
    setPage((current) => current + 1);
  }

  const contentContainerStyle: ViewStyle = {
    ...commonStyles.flexGrow,
    paddingBottom: bottom || spacing.l,
  };

  return (
    <LegendList
      ref={ref}
      ListEmptyComponent={
        <View style={[commonStyles.colCenter, commonStyles.flex]}>
          <Text style={[typography.heading3, typography.description]}>
            data kamu masih kosong
          </Text>
        </View>
      }
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={onRefresh}
          colors={[theme.colors.tint]}
          tintColor={theme.colors.tint}
        />
      }
      onEndReached={setPage ? loadMore : undefined}
      recycleItems
      maintainVisibleContentPosition
      {...listProps}
      contentContainerStyle={[
        contentContainerStyle,
        listProps.contentContainerStyle,
      ]}
    />
  );
}

export { List };
