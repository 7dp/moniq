import * as Haptics from "expo-haptics";
import { Alert, Platform, ToastAndroid } from "react-native";

export interface Feedback {
  haptic(): Promise<void>;
  showError(message: string): void;
}

export const nativeFeedback: Feedback = {
  async haptic() {
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch (error) {
      // Feedback is optional. A native haptics failure must not fail a save.
      console.warn("Haptic feedback failed:", error);
    }
  },
  showError(message) {
    if (Platform.OS === "android") {
      ToastAndroid.show(message, ToastAndroid.LONG);
    } else {
      Alert.alert("Terjadi kesalahan", message);
    }
  },
};
