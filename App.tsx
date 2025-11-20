import { db, initExpenses } from "@/app/db";
import { Navigation } from "@/app/navigator";
import dayjs from "dayjs";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { useDrizzleStudio } from "expo-opsqlite-drizzle-studio-plugin";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";

import notifee, {
  AndroidDefaults,
  AndroidImportance,
  AuthorizationStatus,
  RepeatFrequency,
  TimestampTrigger,
  TriggerType,
} from "@notifee/react-native";
import "dayjs/locale/id";
import * as SplashScreen from "expo-splash-screen";
import { ToastAndroid } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

dayjs.locale("id");

SplashScreen.preventAutoHideAsync();

const EXPENSE_NOTIFICATION_CHANNEL = "expenses";

async function requestNotificationPermission() {
  const settings = await notifee.requestPermission();
  console.log(
    "notifee.requestPermission:",
    settings.authorizationStatus === AuthorizationStatus.AUTHORIZED
      ? "authorized"
      : "denied"
  );

  if (settings.authorizationStatus === AuthorizationStatus.DENIED) {
    ToastAndroid.show(
      "Kamu tidak akan mendapatkan reminder untuk mencatat tiap harinya",
      ToastAndroid.LONG
    );
  }
}

async function createNotificationChannel() {
  const isChannelCreated = await notifee.isChannelCreated(
    EXPENSE_NOTIFICATION_CHANNEL
  );
  if (!isChannelCreated) {
    await notifee.createChannel({
      id: EXPENSE_NOTIFICATION_CHANNEL,
      name: EXPENSE_NOTIFICATION_CHANNEL,
      description: "Notification channel for expenses",
      importance: AndroidImportance.HIGH,
      sound: "default",
    });
  }
}

async function setupNotification() {
  await requestNotificationPermission();
  await createNotificationChannel();
}

const MORNING_ID = "expense-morning-reminder";
const EVENING_ID = "expense-evening-reminder";

function getNextTimestamp(hour: number): number {
  const now = dayjs();
  let t = dayjs().hour(hour).minute(0).second(0).millisecond(0);

  if (t.isBefore(now) || t.isSame(now)) {
    t = t.add(1, "day");
  }

  return t.valueOf();
}

async function createTriggerNotification({
  id,
  hour,
  title,
  body,
}: {
  id: string;
  hour: number;
  title: string;
  body: string;
}) {
  const nextTimestamp = getNextTimestamp(hour);
  const trigger: TimestampTrigger = {
    type: TriggerType.TIMESTAMP,
    timestamp: nextTimestamp,
    repeatFrequency: RepeatFrequency.DAILY,
  };

  await notifee.createTriggerNotification(
    {
      id,
      title,
      body,
      android: {
        channelId: EXPENSE_NOTIFICATION_CHANNEL,
        defaults: [AndroidDefaults.ALL],
        pressAction: {
          id: "default",
        },
        timestamp: dayjs().valueOf(),
        showTimestamp: true,
      },
    },
    trigger
  );
}

async function setupDailyScheduledNotification() {
  // schedule morning
  await createTriggerNotification({
    id: MORNING_ID,
    hour: 9, // 09:00
    title: "Janlup mencatat pengeluaranmu hari ini ya",
    body: "Sekadar reminder pagi aja 🤙",
  });

  // schedule evening
  await createTriggerNotification({
    id: EVENING_ID,
    hour: 21, // 21:00
    title: "Janlup mencatat pengeluaranmu hari ini ya",
    body: "Sekadar reminder malam aja 🤙",
  });
}

// cancel morning reminder if user already open the app before 9 am
function userHasOpenAppBefore9Am() {
  const currentTime = dayjs();
  const morningReminderTime = dayjs()
    .hour(9)
    .minute(0)
    .second(0)
    .millisecond(0);

  return (
    currentTime.isBefore(morningReminderTime) ||
    currentTime.isSame(morningReminderTime)
  );
}

export default function App() {
  useDrizzleStudio(db);

  const [ready, setReady] = useState(false);

  async function handleOnNavigationReady() {
    SplashScreen.hide();
    await setupNotification();
    try {
      await setupDailyScheduledNotification();
      if (userHasOpenAppBefore9Am()) {
        await notifee.cancelTriggerNotification(MORNING_ID);
      }
    } catch (error) {
      console.error("handleOnNavigationReady error:", error);
      ToastAndroid.show(
        `Ada error di handleOnNavigationReady: ${error}`,
        ToastAndroid.LONG
      );
    }
  }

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
      <StatusBar style="auto" />
      <GestureHandlerRootView>
        <Navigation onReady={handleOnNavigationReady} />
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}
