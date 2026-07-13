import { db } from "@/app/db";
import { Navigation } from "@/app/navigator";
import dayjs from "dayjs";
import "dayjs/locale/id";
import isoWeek from "dayjs/plugin/isoWeek";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { useDrizzleStudio } from "expo-opsqlite-drizzle-studio-plugin";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";

import { initNotification } from "@/app/notification";
import relativeTime from "dayjs/plugin/relativeTime";
import * as SplashScreen from "expo-splash-screen";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { initExpenses } from "@/modules/expense/db";

dayjs.locale("id");
dayjs.extend(isoWeek);
dayjs.extend(relativeTime);

SplashScreen.preventAutoHideAsync();

export default function App() {
  useDrizzleStudio(db);

  const [ready, setReady] = useState(false);

  async function handleOnNavigationReady() {
    await SplashScreen.hideAsync();
  }

  useEffect(() => {
    initExpenses()
      .then(() => setReady(true))
      .catch(console.error);
  }, []);

  useEffect(() => {
    if (!ready) {
      return;
    }

    const task = requestIdleCallback(() => {
      initNotification().catch(console.error);
    });

    return () => cancelIdleCallback(task);
  }, [ready]);

  useEffect(() => {
    async function activate() {
      if (__DEV__) await activateKeepAwakeAsync();
    }

    async function deactivate() {
      if (__DEV__) await deactivateKeepAwake();
    }

    activate();

    return () => {
      deactivate();
    };
  }, []);

  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <KeyboardProvider>
        <StatusBar style="auto" />
        <GestureHandlerRootView>
          <Navigation onReady={handleOnNavigationReady} />
        </GestureHandlerRootView>
      </KeyboardProvider>
    </SafeAreaProvider>
  );
}
