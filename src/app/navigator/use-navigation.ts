import { useNavigation as useReactNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { StackParams } from "./stack-params";

type PartialStackParamList = Partial<StackParams>;
type ScreenParamProps = NativeStackNavigationProp<PartialStackParamList>;

export function useNavigation() {
  const navigation = useReactNavigation<ScreenParamProps>();
  return navigation;
}
