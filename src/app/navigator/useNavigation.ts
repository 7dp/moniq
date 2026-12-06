import { useNavigation as useReactNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { StackParams } from "./stack-navigator";

type ScreenParamProps = NativeStackNavigationProp<StackParams>;

export function useNavigation() {
  const navigation = useReactNavigation<ScreenParamProps>();
  return navigation;
}
