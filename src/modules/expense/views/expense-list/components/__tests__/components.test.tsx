import React from "react";
import { Text, TextInput, TouchableOpacity } from "react-native";
import { fireEvent, render } from "@testing-library/react-native";
import { Expense } from "@/modules/expense/db";
import { AddButton } from "../add-button";
import { ExpenseDraftFields } from "../expense-draft-fields";
import { ExpenseDraftInput } from "../expense-draft-input";
import { Item } from "../item.view";
import { useItemViewModel } from "../item.view-model";
import { SearchButton } from "../search-button";

describe("expense-list components", () => {
  const mockExpense: Expense = {
    id: 1,
    name: "Kopi",
    amount: 12500,
    date: "2026-07-06T10:15:00.000",
    type: "expense",
    category: "Lainnya",
    paymentMethod: "Cash",
  };

  it("formats item dates through the item view model", () => {
    const vm = useItemViewModel();

    expect(vm.getFormattedDate("2026-07-06T10:15:00.000")).toBe(
      "monday 6 jul, 10:15"
    );
  });

  it("renders an expense item and forwards press events", () => {
    const onPress = jest.fn();
    const onLongPress = jest.fn();
    const { UNSAFE_getByType, getByText } = render(
      <Item
        item={mockExpense}
        isFirst
        isLast
        onLongPress={onLongPress}
        onPress={onPress}
      />
    );

    expect(getByText("Kopi")).toBeTruthy();
    expect(getByText(/^Rp\s12\.500$/)).toBeTruthy();
    expect(getByText("monday 6 jul, 10:15")).toBeTruthy();

    const touchable = UNSAFE_getByType(TouchableOpacity);
    fireEvent.press(touchable);
    fireEvent(touchable, "longPress");

    expect(onPress).toHaveBeenCalledWith(mockExpense);
    expect(onLongPress).toHaveBeenCalledWith(mockExpense);
  });

  it("passes text input props through ExpenseDraftInput", () => {
    const onChangeText = jest.fn();
    const { getByPlaceholderText } = render(
      <ExpenseDraftInput
        inputComponent={TextInput}
        onChangeText={onChangeText}
        placeholder="Beli apa?"
        value=""
      />
    );

    const input = getByPlaceholderText("Beli apa?");
    fireEvent.changeText(input, "kopi");

    expect(onChangeText).toHaveBeenCalledWith("kopi");
    expect(input.props.underlineColorAndroid).toBe("transparent");
  });

  it("renders draft fields and handles unit/date actions", () => {
    const onAmountUnitPress = jest.fn();
    const onDatePress = jest.fn();
    const { UNSAFE_getAllByType, getByText } = render(
      <ExpenseDraftFields
        amountInput={<Text>amount input</Text>}
        amountUnitLabel="K"
        dateInput={<Text>date input</Text>}
        nameInput={<Text>name input</Text>}
        onAmountUnitPress={onAmountUnitPress}
        onDatePress={onDatePress}
      />
    );

    expect(getByText("name input")).toBeTruthy();
    expect(getByText("amount input")).toBeTruthy();
    expect(getByText("date input")).toBeTruthy();
    expect(getByText("K")).toBeTruthy();

    const touchables = UNSAFE_getAllByType(TouchableOpacity);
    fireEvent.press(touchables[0]);
    fireEvent.press(touchables[1]);

    expect(onAmountUnitPress).toHaveBeenCalledTimes(1);
    expect(onDatePress).toHaveBeenCalledTimes(1);
  });

  it("renders a static amount unit label when no handler is provided", () => {
    const { UNSAFE_getAllByType, getByText } = render(
      <ExpenseDraftFields
        amountInput={<Text>amount input</Text>}
        amountUnitLabel="Rp"
        dateInput={<Text>date input</Text>}
        nameInput={<Text>name input</Text>}
        onDatePress={jest.fn()}
      />
    );

    expect(getByText("Rp")).toBeTruthy();
    expect(UNSAFE_getAllByType(TouchableOpacity)).toHaveLength(1);
  });

  it("forwards search button presses", () => {
    const onPress = jest.fn();
    const { UNSAFE_getByType, getAllByText } = render(
      <SearchButton onPress={onPress} />
    );

    expect(getAllByText("search").length).toBeGreaterThan(0);
    fireEvent.press(UNSAFE_getByType(TouchableOpacity));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("forwards add button presses", () => {
    const onPress = jest.fn();
    const { UNSAFE_getByType } = render(
      <AddButton
        animatedIndex={{ value: 0 } as any}
        animatedPosition={{ value: 700 } as any}
        onPress={onPress}
      />
    );

    fireEvent.press(UNSAFE_getByType(TouchableOpacity));

    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
