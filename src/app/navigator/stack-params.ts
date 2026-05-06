import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { FC } from "react";

export type StackParams = {
  ExpenseList: undefined;
  ExpenseChat: undefined;
  ExpenseDetail: undefined;
};

export type Screen<T extends keyof StackParams> = FC<
  NativeStackScreenProps<StackParams, T>
>;
