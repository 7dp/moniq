import { initializeApp } from "@/app/bootstrap";
import { db } from "@/app/db";
import { appDependencies } from "@/app/dependencies";
import { AppDependenciesProvider } from "@/app/dependencies-provider";
import { Navigation } from "@/app/navigator";
import { BottomSheetProvider } from "@swmansion/react-native-bottom-sheet";
import dayjs from "dayjs";
import "dayjs/locale/id";
import isoWeek from "dayjs/plugin/isoWeek";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { useDrizzleStudio } from "expo-opsqlite-drizzle-studio-plugin";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";

import { initNotification } from "@/app/notification";
import relativeTime from "dayjs/plugin/relativeTime";
import * as SplashScreen from "expo-splash-screen";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

dayjs.locale("id");
dayjs.extend(isoWeek);
dayjs.extend(relativeTime);

SplashScreen.preventAutoHideAsync();

export default function App() {
  useDrizzleStudio(db);

  const [bootstrapStatus, setBootstrapStatus] = useState<
    "loading" | "ready" | "error"
  >("loading");
  const [bootstrapAttempt, setBootstrapAttempt] = useState(0);

  async function handleOnNavigationReady() {
    await SplashScreen.hideAsync();
  }

  useEffect(() => {
    let active = true;

    setBootstrapStatus("loading");

    initializeApp()
      .then(() => {
        if (active) {
          setBootstrapStatus("ready");
        }
      })
      .catch((error: unknown) => {
        if (!active) return;

        console.error("App bootstrap failed:", error);
        setBootstrapStatus("error");
        void SplashScreen.hideAsync().catch(console.error);
      });

    return () => {
      active = false;
    };
  }, [bootstrapAttempt]);

  useEffect(() => {
    if (bootstrapStatus !== "ready") {
      return;
    }

    const task = requestIdleCallback(() => {
      initNotification().catch(console.error);
    });

    return () => cancelIdleCallback(task);
  }, [bootstrapStatus]);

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

  if (bootstrapStatus === "loading") {
    return (
      <View
        style={{
          alignItems: "center",
          flex: 1,
          justifyContent: "center",
          padding: 24,
        }}
      >
        <ActivityIndicator />
        <Text style={{ marginTop: 12 }}>Menyiapkan aplikasi...</Text>
      </View>
    );
  }

  if (bootstrapStatus === "error") {
    return (
      <View
        style={{
          alignItems: "center",
          flex: 1,
          justifyContent: "center",
          padding: 24,
        }}
      >
        <Text>Moniq gagal menyiapkan database.</Text>
        <TouchableOpacity
          onPress={() => setBootstrapAttempt((attempt) => attempt + 1)}
          style={{ marginTop: 16, padding: 12 }}
        >
          <Text>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <AppDependenciesProvider dependencies={appDependencies}>
      <SafeAreaProvider>
        <KeyboardProvider>
          <StatusBar style="auto" />
          <GestureHandlerRootView style={{ flex: 1 }}>
            <BottomSheetProvider>
              <Navigation onReady={handleOnNavigationReady} />
            </BottomSheetProvider>
          </GestureHandlerRootView>
        </KeyboardProvider>
      </SafeAreaProvider>
    </AppDependenciesProvider>
  );
}
