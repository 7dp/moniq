import notifee, {
  AlarmType,
  AndroidDefaults,
  AndroidImportance,
  AuthorizationStatus,
  RepeatFrequency,
  TimestampTrigger,
  TriggerType,
} from "react-native-notify-kit";
import dayjs from "dayjs";
import { Platform } from "react-native";
import { nativeFeedback } from "../feedback";
import { nextReminderTimestamp, reminders } from "./reminder-schedule";

import "dayjs/locale/id";
dayjs.locale("id");

const CHANNEL_ID = "expenses";

function hasNotificationPermission(status: AuthorizationStatus) {
  return (
    status === AuthorizationStatus.AUTHORIZED ||
    status === AuthorizationStatus.PROVISIONAL
  );
}

async function scheduleDaily(
  id: string,
  hour: number,
  title: string,
  body: string,
) {
  const timestamp = nextReminderTimestamp(dayjs(), hour);

  const trigger: TimestampTrigger = {
    type: TriggerType.TIMESTAMP,
    timestamp,
    repeatFrequency: RepeatFrequency.DAILY,
    ...(Platform.OS === "android" && {
      alarmManager: {
        type: AlarmType.SET_EXACT_AND_ALLOW_WHILE_IDLE,
      },
    }),
  };

  await notifee.createTriggerNotification(
    {
      id,
      title,
      body,
      ...(Platform.OS === "android" && {
        android: {
          channelId: CHANNEL_ID,
          defaults: [AndroidDefaults.ALL],
          pressAction: { id: "default", launchActivity: "default" },
          timestamp,
          showTimestamp: true,
        },
      }),
      ...(Platform.OS === "ios" && {
        ios: { sound: "default" },
      }),
    },
    trigger,
  );
}

async function scheduleAllDailyNotifications() {
  const scheduledIds = await notifee.getTriggerNotificationIds();
  const reminderIds = new Set<string>(reminders.map(({ id }) => id));

  await Promise.all(
    scheduledIds
      .filter((id) => reminderIds.has(id))
      .map((id) => notifee.cancelTriggerNotification(id))
  );

  await Promise.all(
    reminders.map(({ id, hour, title, body }) =>
      scheduleDaily(id, hour, title, body),
    ),
  );
}

export async function initNotification() {
  let settings = await notifee.getNotificationSettings();

  if (settings.authorizationStatus === AuthorizationStatus.NOT_DETERMINED) {
    settings = await notifee.requestPermission();
  }

  if (!hasNotificationPermission(settings.authorizationStatus)) {
    nativeFeedback.showError(
      "Aktifkan izin notifikasi agar reminder harian dapat ditampilkan.",
    );
    return;
  }

  if (Platform.OS === "android") {
    await notifee.createChannel({
      id: CHANNEL_ID,
      name: "Pengingat pengeluaran",
      importance: AndroidImportance.HIGH,
    });

    if (await notifee.isChannelBlocked(CHANNEL_ID)) {
      nativeFeedback.showError(
        "Aktifkan channel Pengingat pengeluaran agar reminder dapat ditampilkan.",
      );
      return;
    }
  }

  await scheduleAllDailyNotifications();
}
