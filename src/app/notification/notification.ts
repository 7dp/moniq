import notifee, {
  AndroidDefaults,
  AndroidImportance,
  AuthorizationStatus,
  RepeatFrequency,
  TimestampTrigger,
  TriggerType,
} from "@notifee/react-native";
import dayjs from "dayjs";
import { ToastAndroid } from "react-native";
import { storage } from "../db";

const CHANNEL_ID = "expenses";
const MORNING_ID = "expense-morning-reminder";
const EVENING_ID = "expense-evening-reminder";

async function scheduleDaily(
  id: string,
  hour: number,
  title: string,
  body: string
) {
  let t = dayjs().hour(hour).minute(0).second(0).millisecond(0);
  if (t.isBefore(dayjs())) t = t.add(1, "day");

  const trigger: TimestampTrigger = {
    type: TriggerType.TIMESTAMP,
    timestamp: t.valueOf(),
    repeatFrequency: RepeatFrequency.DAILY,
  };

  await notifee.createTriggerNotification(
    {
      id,
      title,
      body,
      android: {
        channelId: CHANNEL_ID,
        defaults: [AndroidDefaults.ALL],
        pressAction: { id: "default", launchActivity: "default" },
        timestamp: dayjs().valueOf(),
        showTimestamp: true,
      },
    },
    trigger
  );
}

async function scheduleAllDailyNotifications() {
  await scheduleDaily(
    MORNING_ID,
    9,
    "Janlup mencatat pengeluaranmu hari ini ya",
    "Sekadar reminder pagi 🤙"
  );

  await scheduleDaily(
    EVENING_ID,
    21,
    "Janlup mencatat pengeluaranmu hari ini ya",
    "Sekadar reminder malam 🤙"
  );
}

async function cancelTodayMorningIfNeeded() {
  const now = dayjs();
  const nine = dayjs().hour(9).minute(0).second(0).millisecond(0);

  if (now.isBefore(nine)) {
    // batalkan trigger pagi hari ini saja
    await notifee.cancelTriggerNotification(MORNING_ID);
  }
}

export async function initNotification() {
  const settings = await notifee.requestPermission();
  if (settings.authorizationStatus === AuthorizationStatus.DENIED) {
    ToastAndroid.show(
      "Kamu tidak akan mendapatkan reminder harian",
      ToastAndroid.LONG
    );
  }

  const isChannelCreated = await notifee.isChannelCreated(CHANNEL_ID);
  if (!isChannelCreated) {
    await notifee.createChannel({
      id: CHANNEL_ID,
      name: CHANNEL_ID,
      importance: AndroidImportance.HIGH,
    });
  }

  // hanya setup FIRST TIME in lifetime
  const flag = await storage.getItem("isNotificationScheduled");
  if (!flag) {
    await scheduleAllDailyNotifications();
    await storage.setItem("isNotificationScheduled", "true");
  }

  // cancel pagi hari ini jika user buka app sebelum jam 9
  cancelTodayMorningIfNeeded();
}
