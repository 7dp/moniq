import { db, initExpenses } from "@/app/db";
import { Navigation } from "@/app/navigator";
import dayjs from "dayjs";
import { useDrizzleStudio } from "expo-opsqlite-drizzle-studio-plugin";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";

import "dayjs/locale/id";
import { GestureHandlerRootView } from "react-native-gesture-handler";
dayjs.locale("id");

export default function App() {
  useDrizzleStudio(db);

  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        await initExpenses();
        setReady(true);
      } catch (e) {
        console.log(e);
      }
    })();
  }, []);

  if (!ready) return null;

  return (
    <>
      <StatusBar style="auto" />
      <GestureHandlerRootView>
        <Navigation />
      </GestureHandlerRootView>
    </>
  );
}
